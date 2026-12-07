import { sheetRequest, publicPayload, errorResponse } from '../server/storm-sheet.ts';
export default async function handler(req: any, res: any) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') return res.status(405).json({ error: 'Método não permitido.' });
  try {
    const { times } = await sheetRequest('listar');
    return res.status(200).json(publicPayload(times));
  } catch (error) {
    const result = errorResponse(error);
    return res.status(result.status).json(result.body);
  }
}
