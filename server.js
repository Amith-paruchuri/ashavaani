// Serves the built app and two tiny endpoints. Starts with no keys and no .env file.
import express from 'express';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { allowStt, transcribe } from './lib/sarvam.js';

const app = express();
const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), 'dist');
const keySet = Boolean(process.env.LLM_API_KEY);
const sarvamKey = process.env.SARVAM_API_KEY || '';

app.set('trust proxy', true); // Cloud Run sits behind a proxy; req.ip is then the visitor's address
app.use(express.json({ limit: '50kb' }));

app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.get('/api/config', (_req, res) => res.json({ aiKeySet: keySet, sttKeySet: Boolean(sarvamKey) }));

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
// shortcut: LLM extraction is not wired yet; the built-in rules engine does all extraction in the browser.
app.post('/api/extract', (_req, res) => res.json({ keySet, message: keySet ? 'LLM extraction not enabled in this prototype' : 'key not set' }));

app.use(express.static(dist));
app.get('*', (_req, res) => res.sendFile(path.join(dist, 'index.html')));

const port = Number(process.env.PORT) || 3000;
app.listen(port, () => console.log(`AshaVaani on http://localhost:${port}`));
