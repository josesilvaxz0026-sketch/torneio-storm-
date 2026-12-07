import {
  MAX_TEAMS, ORGANIZER_WHATSAPP_DISPLAY, ORGANIZER_WHATSAPP_E164,
  getSlotStats, toPublicTeam, assignSlotNumbers, type TeamRegistration,
} from '../src/utils/tournament.ts';

export class SheetError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export async function sheetRequest(acao: 'listar' | 'inscrever', inscricao?: unknown) {
  const url = process.env.STORM_SCRIPT_URL;
  const chave = process.env.STORM_API_KEY;
  if (!url || !chave) throw new SheetError(503, 'Inscrições temporariamente indisponíveis.');
  const parsed = new URL(url);
  if (parsed.protocol !== 'https:' || parsed.hostname !== 'script.google.com' || !parsed.pathname.endsWith('/exec')) {
    throw new SheetError(503, 'Inscrições temporariamente indisponíveis.');
  }
  const response = await fetch(parsed, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ acao, chave, inscricao }),
    redirect: 'follow',
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) throw new SheetError(502, 'Não foi possível acessar a planilha.');
  const result = await response.json();
  if (!result || result.ok !== true) {
    const status = result?.status;
    if (status === 400 || status === 409) {
      throw new SheetError(status, typeof result.error === 'string' ? result.error : 'Inscrição não confirmada.');
    }
    throw new SheetError(503, 'Não foi possível acessar a planilha.');
  }
  if (!Array.isArray(result.times) || result.times.length > MAX_TEAMS) {
    throw new SheetError(502, 'Resposta inválida da planilha.');
  }
  return { times: result.times as TeamRegistration[], registro: result.registro as TeamRegistration | undefined };
}

export function publicPayload(teams: TeamRegistration[]) {
  return {
    maxTeams: MAX_TEAMS,
    organizerWhatsapp: ORGANIZER_WHATSAPP_E164,
    organizerWhatsappDisplay: ORGANIZER_WHATSAPP_DISPLAY,
    teams: assignSlotNumbers(teams).map(toPublicTeam),
    stats: getSlotStats(teams.length, MAX_TEAMS),
  };
}

export function errorResponse(error: unknown) {
  return error instanceof SheetError
    ? { status: error.status, body: { error: error.message } }
    : { status: 502, body: { error: 'Não foi possível confirmar a operação. Consulte a lista de equipes antes de tentar novamente.' } };
}
