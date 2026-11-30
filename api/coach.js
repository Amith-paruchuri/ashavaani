// Vercel function: POST /api/coach with { kind, said, missing } → { offTopic, questions }.
import { allowStt } from '../lib/sarvam.js';
import { visitCoach } from '../lib/ai.js';

export async function POST(request) {
  const key = process.env.SARVAM_API_KEY;
  if (!key) return Response.json({ error: 'key not set' }, { status: 503 });
  const body = await request.json().catch(() => null);
  if (!body?.said) return Response.json({ error: 'nothing said' }, { status: 400 });
  const ip = (request.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';
  const blocked = allowStt(ip); // shortcut: shares the speech budget, like api/ai.js
  if (blocked) return Response.json({ error: blocked }, { status: 429 });
  try { return Response.json(await visitCoach(body, key)); }
  catch (e) { return Response.json({ error: e.message }, { status: 502 }); }
}
