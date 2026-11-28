// Serves the built app and two tiny endpoints. Starts with no keys and no .env file.
import express from 'express';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const app = express();
const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), 'dist');
const keySet = Boolean(process.env.LLM_API_KEY);

app.use(express.json({ limit: '50kb' }));
app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.get('/api/config', (_req, res) => res.json({ aiKeySet: keySet }));
// shortcut: LLM extraction is not wired yet; the built-in rules engine does all extraction in the browser.
app.post('/api/extract', (_req, res) => res.json({ keySet, message: keySet ? 'LLM extraction not enabled in this prototype' : 'key not set' }));

app.use(express.static(dist));
app.get('*', (_req, res) => res.sendFile(path.join(dist, 'index.html')));

const port = Number(process.env.PORT) || 3000;
app.listen(port, () => console.log(`AshaVaani on http://localhost:${port}`));
