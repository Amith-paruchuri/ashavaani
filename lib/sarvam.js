// Sarvam speech-to-text, shared by the Express server (Docker) and the Vercel functions.
// The key stays on the server, never in the browser.

// Usage limit for the paid route on a public link: per visitor per minute, and a daily total.
// shortcut: counts live in memory per server instance (reset on restart); use a shared store if traffic grows.
const PER_MIN = Number(process.env.STT_PER_MIN) || 60;
const PER_DAY = Number(process.env.STT_PER_DAY) || 3000;
const perIp = new Map();
let day = { date: '', n: 0 };
export function allowStt(ip, now = Date.now()) {
  const today = new Date(now).toISOString().slice(0, 10);
  if (day.date !== today) day = { date: today, n: 0 };
  if (day.n >= PER_DAY) return 'daily limit reached';
  const recent = (perIp.get(ip) || []).filter((t) => now - t < 60_000);
  if (recent.length >= PER_MIN) return 'too many requests, wait a minute';
  recent.push(now); perIp.set(ip, recent); day.n++;
  return '';
}

// Hindi and English come back as spoken; any other of the 22 languages also comes back translated to English,
// so the danger rules can read it.
export async function transcribe(audio, type, key) {
  const call = async (mode) => {
    const form = new FormData();
    form.append('file', new Blob([audio], { type }), 'speech.webm');
    form.append('model', 'saaras:v3');
    form.append('mode', mode);
    form.append('language_code', 'unknown');
    const r = await fetch('https://api.sarvam.ai/speech-to-text', { method: 'POST', headers: { 'api-subscription-key': key }, body: form });
    if (!r.ok) throw new Error(`Sarvam ${r.status}: ${(await r.text()).slice(0, 200)}`);
    return r.json();
  };
  const heard = await call('transcribe');
  const language = heard.language_code || 'unknown';
  const english = /^(hi|en)-IN$/.test(language) ? null : (await call('translate')).transcript;
  return { transcript: heard.transcript || '', language, english };
}
