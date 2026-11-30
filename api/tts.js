// Vercel function: POST /api/tts with { text } → { audio (base64), type }.
import { allowStt, synthesize } from '../lib/sarvam.js';

export async function POST(request) {
  const key = process.env.SARVAM_API_KEY;
  if (!key) return Response.json({ error: 'key not set' }, { status: 503 });
  const body = await request.json().catch(() => null);
  if (!body?.text) return Response.json({ error: 'no text' }, { status: 400 });
  const ip = (request.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';
  const blocked = allowStt(ip);
  if (blocked) return Response.json({ error: blocked }, { status: 429 });
  try { return Response.json(await synthesize(body.text, key)); }
  catch (e) { return Response.json({ error: e.message }, { status: 502 }); }
}
