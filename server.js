// Serves the built app and two tiny endpoints. Starts with no keys and no .env file.
import express from 'express';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const app = express();
const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), 'dist');
const keySet = Boolean(process.env.LLM_API_KEY);
const sarvamKey = process.env.SARVAM_API_KEY || '';

app.use(express.json({ limit: '50kb' }));
app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.get('/api/config', (_req, res) => res.json({ aiKeySet: keySet, sttKeySet: Boolean(sarvamKey) }));

// Optional Sarvam speech-to-text (22 Indian languages). The key stays on the server, never in the browser.
// Hindi and English come back as spoken; any other language also comes back translated to English for the rules engine.
app.post('/api/stt', express.raw({ type: 'audio/*', limit: '10mb' }), async (req, res) => {
  if (!sarvamKey) return res.status(503).json({ error: 'key not set' });
  if (!req.body?.length) return res.status(400).json({ error: 'no audio' });
  const call = async (mode) => {
    const form = new FormData();
    form.append('file', new Blob([req.body], { type: req.get('content-type') }), 'speech.webm');
    form.append('model', 'saaras:v3');
    form.append('mode', mode);
    form.append('language_code', 'unknown');
    const r = await fetch('https://api.sarvam.ai/speech-to-text', { method: 'POST', headers: { 'api-subscription-key': sarvamKey }, body: form });
    if (!r.ok) throw new Error(`Sarvam ${r.status}: ${(await r.text()).slice(0, 200)}`);
    return r.json();
  };
  try {
    const heard = await call('transcribe');
    const language = heard.language_code || 'unknown';
    const english = /^(hi|en)-IN$/.test(language) ? null : (await call('translate')).transcript;
    res.json({ transcript: heard.transcript || '', language, english });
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
