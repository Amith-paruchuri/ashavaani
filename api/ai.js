// Vercel function: POST /api/ai with { kind, notes, found } → { concerns }.
import { allowStt } from '../lib/sarvam.js';
import { secondOpinion } from '../lib/ai.js';

export async function POST(request) {
  const key = process.env.SARVAM_API_KEY;
  if (!key) return Response.json({ error: 'key not set' }, { status: 503 });
  const body = await request.json().catch(() => null);
  if (!body?.notes) return Response.json({ error: 'no notes' }, { status: 400 });
  const ip = (request.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';
  const blocked = allowStt(ip); // shortcut: shares the speech budget; give AI its own limit if usage grows
  if (blocked) return Response.json({ error: blocked }, { status: 429 });
  try { return Response.json(await secondOpinion(body, key)); }
  catch (e) { return Response.json({ error: e.message }, { status: 502 }); }
}
