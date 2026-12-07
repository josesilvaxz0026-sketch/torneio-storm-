import { sheetRequest, publicPayload, errorResponse } from '../server/storm-sheet.ts';
import { validateRegistrationInput, sanitizeRegistrationInput, buildOrganizerWhatsAppMessage, buildOrganizerWhatsAppUrl } from '../src/utils/tournament.ts';
export default async function handler(req: any, res: any) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método não permitido.' });
  let input;
  try {
    input = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    if (!input || typeof input !== 'object' || input.clanConfirmed !== true ||
      ![input.teamName, input.clanTag, input.captain?.nick, input.captain?.gameId, input.captain?.whatsapp, input.player2?.nick, input.player2?.gameId, input.player3?.nick, input.player3?.gameId].every(v => typeof v === 'string' && v.length <= 100)) {
      return res.status(400).json({ error: 'Verifique os dados da inscrição.' });
    }
    const validation = validateRegistrationInput(input, []);
    if (!validation.valid) return res.status(400).json({ error: validation.formError || 'Verifique os campos destacados.', errors: validation.errors });
    input = sanitizeRegistrationInput(input);
  } catch {
    return res.status(400).json({ error: 'Dados inválidos.' });
  }
  try {
    const { times, registro } = await sheetRequest('inscrever', input);
    if (!registro || !times.some(t => t.id === registro.id)) throw new Error('Invalid confirmation');
    const tournament = publicPayload(times);
    return res.status(201).json({
      registration: registro, stats: tournament.stats, tournament,
      whatsappMessage: buildOrganizerWhatsAppMessage(registro, tournament.stats),
      whatsappUrl: buildOrganizerWhatsAppUrl(registro, tournament.stats),
    });
  } catch (error) {
    const result = errorResponse(error);
    return res.status(result.status).json(result.body);
  }
}
