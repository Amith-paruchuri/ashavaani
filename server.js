// Serves the built app and two tiny endpoints. Starts with no keys and no .env file.
import express from 'express';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { allowStt, transcribe, synthesize } from './lib/sarvam.js';
import { secondOpinion, visitCoach } from './lib/ai.js';

const app = express();
const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), 'dist');
const sarvamKey = process.env.SARVAM_API_KEY || '';

app.set('trust proxy', true); // Cloud Run sits behind a proxy; req.ip is then the visitor's address
app.use(express.json({ limit: '50kb' }));

app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.get('/api/config', (_req, res) => res.json({ aiKeySet: Boolean(sarvamKey), sttKeySet: Boolean(sarvamKey) }));

// Optional Sarvam speech-to-text (22 Indian languages); same code as the Vercel function in api/stt.js.
app.post('/api/stt', express.raw({ type: 'audio/*', limit: '10mb' }), async (req, res) => {
  if (!sarvamKey) return res.status(503).json({ error: 'key not set' });
  if (!req.body?.length) return res.status(400).json({ error: 'no audio' });
  const blocked = allowStt(req.ip);
  if (blocked) return res.status(429).json({ error: blocked });
  try {
    res.json(await transcribe(req.body, req.get('content-type'), sarvamKey));
  } catch (e) {
    res.status(502).json({ error: e.message });
  }
});
// Optional AI second opinion (Sarvam chat, same key); same code as api/ai.js.
app.post('/api/ai', async (req, res) => {
  if (!sarvamKey) return res.status(503).json({ error: 'key not set' });
  if (!req.body?.notes) return res.status(400).json({ error: 'no notes' });
  const blocked = allowStt(req.ip); // shortcut: shares the speech budget
  if (blocked) return res.status(429).json({ error: blocked });
  try { res.json(await secondOpinion(req.body, sarvamKey)); } catch (e) { res.status(502).json({ error: e.message }); }
});

// Spoken prompts in Sarvam's voice; same code as api/tts.js.
app.post('/api/tts', async (req, res) => {
  if (!sarvamKey) return res.status(503).json({ error: 'key not set' });
  if (!req.body?.text) return res.status(400).json({ error: 'no text' });
  const blocked = allowStt(req.ip);
  if (blocked) return res.status(429).json({ error: blocked });
  try { res.json(await synthesize(req.body.text, sarvamKey)); } catch (e) { res.status(502).json({ error: e.message }); }
});

// Visit coach (Sarvam chat, same key); same code as api/coach.js.
app.post('/api/coach', async (req, res) => {
  if (!sarvamKey) return res.status(503).json({ error: 'key not set' });
  if (!req.body?.said) return res.status(400).json({ error: 'nothing said' });
  const blocked = allowStt(req.ip);
  if (blocked) return res.status(429).json({ error: blocked });
  try { res.json(await visitCoach(req.body, sarvamKey)); } catch (e) { res.status(502).json({ error: e.message }); }
});

app.use(express.static(dist));
app.get('*', (_req, res) => res.sendFile(path.join(dist, 'index.html')));

const port = Number(process.env.PORT) || 3000;
app.listen(port, () => console.log(`AshaVaani on http://localhost:${port}`));
