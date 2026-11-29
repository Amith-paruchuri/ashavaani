// Serves the built app and two tiny endpoints. Starts with no keys and no .env file.
import express from 'express';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const app = express();
const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), 'dist');
const keySet = Boolean(process.env.LLM_API_KEY);
const sarvamKey = process.env.SARVAM_API_KEY || '';

app.set('trust proxy', true); // Cloud Run sits behind a proxy; req.ip is then the visitor's address
app.use(express.json({ limit: '50kb' }));

// Usage limit for the paid speech route on a public link: per visitor per minute, and a daily total.
// shortcut: counts live in memory (reset on restart, per instance), fine for one small instance; use a shared store if it scales out.
const PER_MIN = Number(process.env.STT_PER_MIN) || 20;
const PER_DAY = Number(process.env.STT_PER_DAY) || 500;
const perIp = new Map();
let day = { date: '', n: 0 };
function allowStt(ip, now = Date.now()) {
  const today = new Date(now).toISOString().slice(0, 10);
  if (day.date !== today) day = { date: today, n: 0 };
  if (day.n >= PER_DAY) return 'daily limit reached';
  const recent = (perIp.get(ip) || []).filter((t) => now - t < 60_000);
  if (recent.length >= PER_MIN) return 'too many requests, wait a minute';
  recent.push(now); perIp.set(ip, recent); day.n++;
  return '';
}
app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.get('/api/config', (_req, res) => res.json({ aiKeySet: keySet, sttKeySet: Boolean(sarvamKey) }));

// Optional Sarvam speech-to-text (22 Indian languages). The key stays on the server, never in the browser.
// Hindi and English come back as spoken; any other language also comes back translated to English for the rules engine.
app.post('/api/stt', express.raw({ type: 'audio/*', limit: '10mb' }), async (req, res) => {
  if (!sarvamKey) return res.status(503).json({ error: 'key not set' });
  if (!req.body?.length) return res.status(400).json({ error: 'no audio' });
  const blocked = allowStt(req.ip);
  if (blocked) return res.status(429).json({ error: blocked });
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
