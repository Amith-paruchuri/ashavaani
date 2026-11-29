// Vercel function: POST /api/stt with the recorded audio as the body.
import { allowStt, transcribe } from '../lib/sarvam.js';

export async function POST(request) {
  const key = process.env.SARVAM_API_KEY;
  if (!key) return Response.json({ error: 'key not set' }, { status: 503 });
  const audio = await request.arrayBuffer();
  if (!audio.byteLength) return Response.json({ error: 'no audio' }, { status: 400 });
  const ip = (request.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';
  const blocked = allowStt(ip);
  if (blocked) return Response.json({ error: blocked }, { status: 429 });
  try {
    return Response.json(await transcribe(audio, request.headers.get('content-type') || 'audio/webm', key));
  } catch (e) {
    return Response.json({ error: e.message }, { status: 502 });
  }
}
