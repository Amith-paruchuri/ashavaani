// Voice in and voice out using free browser APIs. No keys, no paid services.
import { useCallback, useEffect, useRef, useState } from 'react';

const Recognition = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
// Sarvam (22 Indian languages) takes over when the server has a key; otherwise the free browser recogniser.
let sarvam = false;
export const setSarvam = (on) => { sarvam = Boolean(on) && typeof MediaRecorder !== 'undefined'; };
export const sarvamOn = () => sarvam;
// Chrome on laptops and Android shows words live as she speaks, so it is used when every chosen language is Hindi
// or Hinglish. iPhones (all browsers there use Safari's engine) and other languages go to Sarvam.
const isIOS = typeof navigator !== 'undefined' && (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
let hindiOnly = true;
export const setLangsForSpeech = (langs) => { hindiOnly = (langs || []).every((l) => l === 'hi' || l === 'hinglish'); };
const useBrowser = () => Boolean(Recognition) && !isIOS && (hindiOnly || !sarvam);

// One AudioContext, created or resumed inside the tap that starts listening: iPhones keep it silent otherwise.
let audioCtx = null;
const wakeAudio = () => {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!audioCtx || audioCtx.state === 'closed') audioCtx = new AC();
  audioCtx.resume?.().catch(() => {});
  return audioCtx;
};
// iPhones only let a page speak after a tap has started speech once; say nothing on the first tap to unlock it.
if (typeof document !== 'undefined' && window.speechSynthesis) {
  const unlock = () => {
    try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; window.speechSynthesis.speak(u); } catch { /* ignore */ }
    try { player().play().catch(() => {}); } catch { /* ignore */ }
    document.removeEventListener('pointerdown', unlock, true);
  };
  document.addEventListener('pointerdown', unlock, true);
}
export const speechSupported = Boolean(Recognition) || typeof MediaRecorder !== 'undefined';

// Which microphone to use. Empty means the computer's default (which on a Mac can be a nearby iPhone).
const MIC_KEY = 'ashavaani.mic';
export const getMic = () => { try { return localStorage.getItem(MIC_KEY) || ''; } catch { return ''; } };
export const setMic = (id) => { try { localStorage.setItem(MIC_KEY, id || ''); } catch { /* private mode */ } };
export async function openMic() {
  const id = getMic();
  if (id) {
    try { return await navigator.mediaDevices.getUserMedia({ audio: { deviceId: { exact: id } } }); }
    catch { /* chosen mic unplugged or gone: fall back to the default */ }
  }
  return navigator.mediaDevices.getUserMedia({ audio: true });
}
export async function listMics() {
  const all = await navigator.mediaDevices.enumerateDevices();
  return all.filter((d) => d.kind === 'audioinput' && d.deviceId !== 'default' && d.deviceId !== 'communications');
}
// Sarvam's live speech-to-text takes at most 30 s per clip. Each phrase is sent when she pauses, so text appears
// a second or two after she stops talking; a piece is cut at 25 s if she never pauses.
const CHUNK_MS = 25_000;
const VOICE = 0.12; // meter level that counts as speech
const QUIET = 0.06; // below this counts as a pause
const PAUSE_MS = 700;
const MIN_PIECE_MS = 1200;
const NO_METER_MS = 5000; // if the level meter cannot run, send every 5 s instead

// Live speech recognition with interim text, plus a mic level for the waveform.
export function useSpeech(lang = 'hi-IN') {
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState('');
  const [error, setError] = useState('');
  const [level, setLevel] = useState(0);
  const [busy, setBusy] = useState(false); // phrases sent to Sarvam that have not come back yet
  const recRef = useRef(null);
  const onFinalRef = useRef(() => {});
  const audioRef = useRef(null);

  const stopMeter = () => {
    const a = audioRef.current;
    if (!a) return;
    cancelAnimationFrame(a.raf);
    a.stream.getTracks().forEach((t) => t.stop());
    a.src?.disconnect();
    audioRef.current = null;
    levelRef.current = -1;
    setLevel(0);
  };

  const levelRef = useRef(-1);
  const startMeter = async (ctx0) => {
    try {
      const stream = await openMic();
      const ctx = ctx0 || wakeAudio();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      const src = ctx.createMediaStreamSource(stream);
      src.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        analyser.getByteFrequencyData(data);
        const avg = data.reduce((a, b) => a + b, 0) / data.length;
        const lv = Math.min(1, avg / 70);
        levelRef.current = ctx.state === 'running' ? lv : -1;
        setLevel(lv);
        audioRef.current.raf = requestAnimationFrame(tick);
      };
      audioRef.current = { stream, ctx, src, raf: 0 };
      tick();
    } catch { /* meter is decorative; recognition still works */ }
  };

  // The button turns off at once; any phrase still being written down arrives a moment later (busy).
  const stop = useCallback(() => {
    recRef.current?.stop();
    stopMeter();
    setListening(false);
  }, []);

  // Sarvam path: record in pieces under 30 s, send each to our server, add the text as it comes back
  // (with an English line for languages other than Hindi and English).
  const startSarvam = async (ctx) => {
    setError(''); setListening(true); setInterim('');
    await startMeter(ctx);
    const stream = audioRef.current?.stream;
    if (!stream) { setListening(false); setError('microphone blocked'); return; }
    let stopped = false;
    let pending = 0;
    const finish = () => { if (pending === 0) { setBusy(false); if (stopped) { setInterim(''); setListening(false); } } };
    const send = async (chunks, type) => {
      pending++; setBusy(true);
      try {
        const r = await fetch(`${import.meta.env.BASE_URL}api/stt`, { method: 'POST', headers: { 'Content-Type': type }, body: new Blob(chunks, { type }) });
        const j = await r.json();
        if (!r.ok) throw new Error(j.error || r.status);
        const text = (j.english ? `${j.transcript} (${j.english})` : j.transcript).trim();
        if (text) onFinalRef.current(text, 1);
      } catch (e) { setError(String(e.message || e)); }
      pending--; finish();
    };
    const piece = () => {
      const rec = new MediaRecorder(stream);
      const chunks = [];
      const t0 = Date.now();
      let voiced = false; let quietAt = 0;
      rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      rec.onstop = () => {
        clearTimeout(rec.timer); clearInterval(rec.watch);
        // Pieces with no speech in them are dropped: nothing to transcribe, and it saves paid calls.
        const meterOk = levelRef.current >= 0;
        if (chunks.length && (voiced || !meterOk)) send(chunks, (rec.mimeType || 'audio/webm').split(';')[0]);
        if (!stopped) piece(); else { stopMeter(); finish(); }
      };
      const cut = () => rec.state === 'recording' && rec.stop();
      rec.timer = setTimeout(cut, CHUNK_MS);
      // Watch the level: after speech, a short pause ends the phrase and sends it.
      rec.watch = setInterval(() => {
        const lv = levelRef.current;
        const age = Date.now() - t0;
        if (lv < 0) { if (age > NO_METER_MS) cut(); return; }
        if (lv > VOICE) { voiced = true; quietAt = 0; }
        else if (voiced && lv < QUIET) { quietAt = quietAt || Date.now(); if (Date.now() - quietAt > PAUSE_MS && age > MIN_PIECE_MS) cut(); }
      }, 100);
      // busy goes on at once so the screen waits for this last phrase; finish() clears it if nothing is sent.
      recRef.current = { stop: () => { stopped = true; setBusy(true); if (rec.state === 'recording') rec.stop(); else finish(); }, abort: () => { stopped = true; if (rec.state === 'recording') rec.stop(); } };
      rec.start();
    };
    // A Bluetooth or iPhone mic that drops mid-sentence ends the track: keep what was said and tell her.
    stream.getAudioTracks().forEach((tr) => { tr.onended = () => { setError('microphone disconnected'); recRef.current?.stop(); }; });
    piece();
  };

  const start = useCallback((onFinal) => {
    onFinalRef.current = onFinal || (() => {});
    // Wake audio now, inside the tap, before anything awaits.
    const ctx = typeof window !== 'undefined' ? wakeAudio() : null;
    if (!useBrowser()) {
      if (sarvam) { startSarvam(ctx); return; }
      if (!Recognition) { setError(isIOS ? 'voice needs the Sarvam key on iPhone: use Type' : 'unsupported'); return; }
    }
    if (!Recognition) { setError('unsupported'); return; }
    const rec = new Recognition();
    rec.lang = lang;
    rec.interimResults = true;
    rec.continuous = true;
    rec.maxAlternatives = 1;
    rec.onresult = (e) => {
      let live = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        const text = r[0].transcript.trim();
        if (r.isFinal) {
          // Very low confidence usually means noise; tell the caller so it can ask again.
          const conf = r[0].confidence;
          onFinalRef.current(text, conf === 0 ? 1 : conf);
        } else live += text + ' ';
      }
      setInterim(live.trim());
    };
    rec.onerror = (e) => { if (e.error !== 'no-speech' && e.error !== 'aborted') setError(e.error); };
    rec.onend = () => { setListening(false); setInterim(''); stopMeter(); };
    recRef.current = rec;
    setError('');
    rec.start();
    setListening(true);
    startMeter(ctx);
  }, [lang]);

  useEffect(() => () => { recRef.current?.abort?.(); stopMeter(); }, []);

  return { supported: speechSupported, listening, interim, error, level, busy, start, stop };
}

// One audio element, primed on the first tap: iPhones then let it play later without another tap.
let audioEl = null;
const SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
function player() {
  if (!audioEl) { audioEl = new Audio(SILENT); audioEl.preload = 'auto'; }
  return audioEl;
}
const ttsCache = new Map(); // text -> object URL, so repeated prompts play instantly
let speakSeq = 0;

export function stopSpeaking() {
  speakSeq++;
  window.speechSynthesis?.cancel();
  if (audioEl) { audioEl.pause(); audioEl.onended = null; }
}

function speakBrowser(text, lang) {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return resolve();
    const synth = window.speechSynthesis;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    u.rate = 0.95;
    const voices = synth.getVoices();
    const voice = voices.find((v) => v.lang.replace('_', '-') === lang) || voices.find((v) => v.lang.startsWith('hi'));
    if (voice) u.voice = voice;
    u.onend = resolve;
    u.onerror = resolve;
    synth.speak(u);
    setTimeout(resolve, 9000);
  });
}

// Speak Hindi aloud: Sarvam's voice when the server has the key (works on every phone), else the browser's voice.
// Resolves when finished so flows can wait for the question to end.
export async function speak(text, lang = 'hi-IN') {
  if (typeof window === 'undefined' || !text) return;
  stopSpeaking();
  const my = speakSeq;
  if (sarvam) {
    try {
      let url = ttsCache.get(text);
      if (!url) {
        const r = await fetch(`${import.meta.env.BASE_URL}api/tts`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text }) });
        if (!r.ok) throw new Error(String(r.status));
        const j = await r.json();
        const bin = Uint8Array.from(atob(j.audio), (c) => c.charCodeAt(0));
        url = URL.createObjectURL(new Blob([bin], { type: j.type || 'audio/wav' }));
        ttsCache.set(text, url);
      }
      if (my !== speakSeq) return; // something newer was asked to speak meanwhile
      const a = player();
      await new Promise((resolve) => {
        a.onended = resolve; a.onerror = resolve;
        a.src = url;
        a.play().catch(resolve);
        setTimeout(resolve, 15000);
      });
      return;
    } catch { if (my !== speakSeq) return; /* fall back to the browser voice */ }
  }
  await speakBrowser(text, lang);
}

// Plays a scripted narration word by word, for demos and for judges without a microphone.
export function streamText(text, onUpdate, msPerWord = 170) {
  const words = text.split(' ');
  let i = 0;
  return new Promise((resolve) => {
    const id = setInterval(() => {
      i++;
      onUpdate(words.slice(0, i).join(' '));
      if (i >= words.length) { clearInterval(id); resolve(); }
    }, msPerWord);
  });
}
