import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import {
  MAX_TEAMS,
  ORGANIZER_WHATSAPP_DISPLAY,
  ORGANIZER_WHATSAPP_E164,
  assignSlotNumbers,
  buildOrganizerWhatsAppMessage,
  buildOrganizerWhatsAppUrl,
  getSlotStats,
  sanitizeRegistrationInput,
  toPublicTeam,
  validateRegistrationInput,
  type RegistrationInput,
  type TeamRegistration,
} from './src/utils/tournament.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'storm-registrations.json');
const PORT = Number(process.env.PORT) || 3000;
const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours

interface AdminAuthRecord {
  salt: string;
  hash: string;
  createdAt: string;
}

interface StoreData {
  sequence: number;
  teams: TeamRegistration[];
  adminAuth?: AdminAuthRecord;
}

// Simple async mutex to prevent race conditions on the 8-slot limit and auth setup
let writeChain: Promise<unknown> = Promise.resolve();
function withLock<T>(task: () => Promise<T>): Promise<T> {
  const next = writeChain.then(task, task);
  writeChain = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

// In-memory admin sessions & login rate limiter
const adminSessions = new Map<string, { expiresAt: number }>();
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

function getEnvPasscode(): string {
  return (process.env.ADMIN_PASSCODE || '').trim();
}

function isEnvPasscodeConfigured(): boolean {
  return getEnvPasscode().length > 0;
}

function safeCompareStrings(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function hashPasswordScrypt(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function verifyScryptPassword(password: string, record: AdminAuthRecord): boolean {
  const derived = crypto.scryptSync(password, record.salt, 64);
  const stored = Buffer.from(record.hash, 'hex');
  if (derived.length !== stored.length) return false;
  return crypto.timingSafeEqual(derived, stored);
}

function createAdminSession(): string {
  const now = Date.now();
  for (const [token, session] of adminSessions.entries()) {
    if (session.expiresAt <= now) {
      adminSessions.delete(token);
    }
  }
  const token = crypto.randomBytes(32).toString('hex');
  adminSessions.set(token, { expiresAt: now + SESSION_TTL_MS });
  return token;
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token.length > 0 ? token : null;
}

function isTokenValid(token: string | null): boolean {
  if (!token) return false;
  const session = adminSessions.get(token);
  if (!session) return false;
  if (Date.now() >= session.expiresAt) {
    adminSessions.delete(token);
    return false;
  }
  return true;
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!isTokenValid(token)) {
    res.status(401).json({ error: 'Acesso administrativo necessário.' });
    return;
  }
  next();
}

function checkLoginRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || now >= entry.resetAt) {
    loginAttempts.set(ip, { count: 1, resetAt: now + 5 * 60 * 1000 });
    return true;
  }
  if (entry.count >= 12) {
    return false;
  }
  entry.count += 1;
  return true;
}

async function readStore(): Promise<StoreData> {
  try {
    const raw = await fs.readFile(DATA_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<StoreData>;
    const teams = Array.isArray(parsed.teams) ? parsed.teams : [];
    const sequence = typeof parsed.sequence === 'number' ? parsed.sequence : teams.length;
    return {
      sequence,
      teams: assignSlotNumbers(teams),
      adminAuth: parsed.adminAuth,
    };
  } catch (err) {
    const nodeErr = err as NodeJS.ErrnoException;
    if (nodeErr.code === 'ENOENT') {
      return { sequence: 0, teams: [] };
    }
    throw err;
  }
}

async function writeStore(store: StoreData): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tempFile = `${DATA_FILE}.tmp`;
  await fs.writeFile(tempFile, JSON.stringify(store, null, 2), 'utf-8');
  await fs.rename(tempFile, DATA_FILE);
}

function buildPublicPayload(teams: TeamRegistration[]) {
  const stats = getSlotStats(teams.length, MAX_TEAMS);
  return {
    maxTeams: MAX_TEAMS,
    organizerWhatsapp: ORGANIZER_WHATSAPP_E164,
    organizerWhatsappDisplay: ORGANIZER_WHATSAPP_DISPLAY,
    teams: teams.map(toPublicTeam),
    stats,
  };
}

const sseClients = new Set<Response>();

function broadcastUpdate(teams: TeamRegistration[]): void {
  const payload = JSON.stringify({
    type: 'update',
    data: buildPublicPayload(teams),
  });
  for (const res of sseClients) {
    try {
      res.write(`data: ${payload}\n\n`);
    } catch {
      sseClients.delete(res);
    }
  }
}

async function createApp() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.get('/api/admin/status', async (req: Request, res: Response) => {
    try {
      const store = await readStore();
      const configured = isEnvPasscodeConfigured() || Boolean(store.adminAuth);
      const token = extractBearerToken(req);
      res.json({
        configured,
        authenticated: isTokenValid(token),
      });
    } catch (error) {
      console.error('Error reading admin status:', error);
      res.status(500).json({ error: 'Erro ao verificar status do painel admin.' });
    }
  });

  app.post('/api/admin/bootstrap', async (req: Request, res: Response) => {
    try {
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      const confirmPassword =
        typeof req.body?.confirmPassword === 'string' ? req.body.confirmPassword : '';

      if (password.length < 4 || password.length > 64) {
        res.status(400).json({
          error: 'A senha deve ter entre 4 e 64 caracteres.',
        });
        return;
      }

      if (password !== confirmPassword) {
        res.status(400).json({
          error: 'As senhas digitadas não conferem.',
        });
        return;
      }

      const result = await withLock(async () => {
        const store = await readStore();
        if (isEnvPasscodeConfigured() || store.adminAuth) {
          return {
            status: 409,
            body: { error: 'A senha administrativa já foi configurada.' },
          };
        }

        const salt = crypto.randomBytes(16).toString('hex');
        const hash = hashPasswordScrypt(password, salt);
        await writeStore({
          ...store,
          adminAuth: {
            salt,
            hash,
            createdAt: new Date().toISOString(),
          },
        });

        const token = createAdminSession();
        return {
          status: 201,
          body: { token },
        };
      });

      res.status(result.status).json(result.body);
    } catch (error) {
      console.error('Error setting up admin password:', error);
      res.status(500).json({ error: 'Erro ao definir a senha administrativa.' });
    }
  });

  app.post('/api/admin/login', async (req: Request, res: Response) => {
    try {
      const clientIp = req.ip || 'unknown';
      if (!checkLoginRateLimit(clientIp)) {
        res.status(429).json({
          error: 'Muitas tentativas incorretas. Aguarde alguns minutos e tente novamente.',
        });
        return;
      }

      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      if (!password) {
        res.status(400).json({ error: 'Informe a senha de administrador.' });
        return;
      }

      const store = await readStore();
      const envPasscode = getEnvPasscode();

      let valid = false;
      if (envPasscode.length > 0) {
        valid = safeCompareStrings(password, envPasscode);
      } else if (store.adminAuth) {
        valid = verifyScryptPassword(password, store.adminAuth);
      } else {
        res.status(409).json({
          error: 'Nenhuma senha configurada ainda. Defina a senha inicial primeiro.',
        });
        return;
      }

      if (!valid) {
        res.status(401).json({ error: 'Senha incorreta.' });
        return;
      }

      loginAttempts.delete(clientIp);
      const token = createAdminSession();
      res.json({ token });
    } catch (error) {
      console.error('Error during admin login:', error);
      res.status(500).json({ error: 'Erro ao validar senha.' });
    }
  });

  app.post('/api/admin/logout', (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    if (token) {
      adminSessions.delete(token);
    }
    res.json({ ok: true });
  });

  app.get('/api/tournament', async (_req: Request, res: Response) => {
    try {
      const store = await readStore();
      res.json(buildPublicPayload(store.teams));
    } catch (error) {
      console.error('Failed to load tournament state:', error);
      res.status(500).json({ error: 'Não foi possível carregar as vagas do torneio.' });
    }
  });

  app.get('/api/events', async (req: Request, res: Response) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    sseClients.add(res);
    try {
      const store = await readStore();
      res.write(
        `data: ${JSON.stringify({ type: 'snapshot', data: buildPublicPayload(store.teams) })}\n\n`,
      );
    } catch {
      // ignore initial snapshot failure
    }

    const heartbeat = setInterval(() => {
      try {
        res.write(': keepalive\n\n');
      } catch {
        clearInterval(heartbeat);
        sseClients.delete(res);
      }
    }, 25000);

    req.on('close', () => {
      clearInterval(heartbeat);
      sseClients.delete(res);
    });
  });

  app.post('/api/registrations', async (req: Request, res: Response) => {
    try {
      const rawInput = (req.body ?? {}) as RegistrationInput;

      const result = await withLock(async () => {
        const store = await readStore();
        const validation = validateRegistrationInput(rawInput, store.teams, MAX_TEAMS);

        if (!validation.valid) {
          return {
            status: store.teams.length >= MAX_TEAMS ? 409 : 400,
            body: {
              error:
                validation.formError ||
                'Verifique os campos destacados antes de confirmar a inscrição.',
              errors: validation.errors,
              stats: getSlotStats(store.teams.length, MAX_TEAMS),
            },
          };
        }

        const clean = sanitizeRegistrationInput(rawInput);
        const nextSequence = store.sequence + 1;
        const slotNumber = store.teams.length + 1;
        const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
        const code = `STM-${String(nextSequence).padStart(2, '0')}${suffix}`;

        const registration: TeamRegistration = {
          id: crypto.randomUUID(),
          slotNumber,
          code,
          teamName: clean.teamName,
          clanTag: clean.clanTag,
          captain: clean.captain,
          player2: clean.player2,
          player3: clean.player3,
          clanConfirmed: true,
          createdAt: new Date().toISOString(),
        };

        const updatedTeams = assignSlotNumbers([...store.teams, registration]);
        await writeStore({
          ...store,
          sequence: nextSequence,
          teams: updatedTeams,
        });
        broadcastUpdate(updatedTeams);

        const stats = getSlotStats(updatedTeams.length, MAX_TEAMS);
        const whatsappMessage = buildOrganizerWhatsAppMessage(registration, stats);
        const whatsappUrl = buildOrganizerWhatsAppUrl(registration, stats);

        return {
          status: 201,
          body: {
            registration,
            stats,
            whatsappMessage,
            whatsappUrl,
            tournament: buildPublicPayload(updatedTeams),
          },
        };
      });

      res.status(result.status).json(result.body);
    } catch (error) {
      console.error('Error registering team:', error);
      res.status(500).json({ error: 'Erro interno ao registrar o trio.' });
    }
  });

  app.get(
    '/api/organizer/registrations',
    requireAdmin,
    async (_req: Request, res: Response) => {
      try {
        const store = await readStore();
        res.json({
          teams: store.teams,
          stats: getSlotStats(store.teams.length, MAX_TEAMS),
          organizerWhatsappDisplay: ORGANIZER_WHATSAPP_DISPLAY,
        });
      } catch (error) {
        console.error('Error loading organizer registrations:', error);
        res.status(500).json({ error: 'Erro ao carregar inscrições.' });
      }
    },
  );

  app.patch(
    '/api/registrations/:id',
    requireAdmin,
    async (req: Request, res: Response) => {
      try {
        const targetId = String(req.params.id || '');
        const body = req.body ?? {};

        const result = await withLock(async () => {
          const store = await readStore();
          const currentIndex = store.teams.findIndex((t) => t.id === targetId);
          if (currentIndex === -1) {
            return {
              status: 404,
              body: { error: 'Inscrição não encontrada.' },
            };
          }

          const existingTeam = store.teams[currentIndex];
          const candidateInput: RegistrationInput = {
            teamName:
              typeof body.teamName === 'string' ? body.teamName : existingTeam.teamName,
            clanTag:
              typeof body.clanTag === 'string' ? body.clanTag : existingTeam.clanTag,
            captain: {
              nick:
                typeof body.captain?.nick === 'string'
                  ? body.captain.nick
                  : existingTeam.captain.nick,
              gameId:
                typeof body.captain?.gameId === 'string'
                  ? body.captain.gameId
                  : existingTeam.captain.gameId,
              whatsapp:
                typeof body.captain?.whatsapp === 'string'
                  ? body.captain.whatsapp
                  : existingTeam.captain.whatsapp,
            },
            player2: {
              nick:
                typeof body.player2?.nick === 'string'
                  ? body.player2.nick
                  : existingTeam.player2.nick,
              gameId:
                typeof body.player2?.gameId === 'string'
                  ? body.player2.gameId
                  : existingTeam.player2.gameId,
            },
            player3: {
              nick:
                typeof body.player3?.nick === 'string'
                  ? body.player3.nick
                  : existingTeam.player3.nick,
              gameId:
                typeof body.player3?.gameId === 'string'
                  ? body.player3.gameId
                  : existingTeam.player3.gameId,
            },
            clanConfirmed: true,
          };

          const otherTeams = store.teams.filter((t) => t.id !== targetId);
          const validation = validateRegistrationInput(
            candidateInput,
            otherTeams,
            MAX_TEAMS,
          );

          if (!validation.valid) {
            return {
              status: 400,
              body: {
                error:
                  validation.formError ||
                  'Verifique os campos antes de salvar as alterações.',
                errors: validation.errors,
              },
            };
          }

          const clean = sanitizeRegistrationInput(candidateInput);
          const updatedTeam: TeamRegistration = {
            ...existingTeam,
            teamName: clean.teamName,
            clanTag: clean.clanTag,
            captain: clean.captain,
            player2: clean.player2,
            player3: clean.player3,
          };

          const updatedTeams = assignSlotNumbers(
            store.teams.map((t) => (t.id === targetId ? updatedTeam : t)),
          );
          await writeStore({
            ...store,
            teams: updatedTeams,
          });
          broadcastUpdate(updatedTeams);

          return {
            status: 200,
            body: {
              team: updatedTeam,
              teams: updatedTeams,
              tournament: buildPublicPayload(updatedTeams),
            },
          };
        });

        res.status(result.status).json(result.body);
      } catch (error) {
        console.error('Error updating registration:', error);
        res.status(500).json({ error: 'Erro ao atualizar dados da inscrição.' });
      }
    },
  );

  app.delete(
    '/api/registrations/:id',
    requireAdmin,
    async (req: Request, res: Response) => {
      try {
        const targetId = String(req.params.id || '');
        const result = await withLock(async () => {
          const store = await readStore();
          const exists = store.teams.some((t) => t.id === targetId);
          if (!exists) {
            return {
              status: 404,
              body: { error: 'Inscrição não encontrada.' },
            };
          }

          const remaining = assignSlotNumbers(
            store.teams.filter((t) => t.id !== targetId),
          );
          await writeStore({
            ...store,
            teams: remaining,
          });
          broadcastUpdate(remaining);

          return {
            status: 200,
            body: {
              teams: remaining,
              tournament: buildPublicPayload(remaining),
            },
          };
        });

        res.status(result.status).json(result.body);
      } catch (error) {
        console.error('Error deleting registration:', error);
        res.status(500).json({ error: 'Erro ao remover inscrição.' });
      }
    },
  );

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Torneio Storm server running on http://0.0.0.0:${PORT}`);
  });
}

createApp().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
