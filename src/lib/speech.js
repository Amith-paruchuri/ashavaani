// Voice in and voice out using free browser APIs. No keys, no paid services.
import { useCallback, useEffect, useRef, useState } from 'react';

const Recognition = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
// Sarvam (22 Indian languages) takes over when the server has a key; otherwise the free browser recogniser.
let sarvam = false;
export const setSarvam = (on) => { sarvam = Boolean(on) && typeof MediaRecorder !== 'undefined'; };
export const sarvamOn = () => sarvam;
export const speechSupported = Boolean(Recognition) || typeof MediaRecorder !== 'undefined';

// Live speech recognition with interim text, plus a mic level for the waveform.
export function useSpeech(lang = 'hi-IN') {
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState('');
  const [error, setError] = useState('');
  const [level, setLevel] = useState(0);
  const recRef = useRef(null);
  const onFinalRef = useRef(() => {});
  const audioRef = useRef(null);

  const stopMeter = () => {
    const a = audioRef.current;
    if (!a) return;
    cancelAnimationFrame(a.raf);
    a.stream.getTracks().forEach((t) => t.stop());
    a.ctx.close().catch(() => {});
    audioRef.current = null;
    setLevel(0);
  };

  const startMeter = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const ctx = new AudioContext();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      ctx.createMediaStreamSource(stream).connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        analyser.getByteFrequencyData(data);
        const avg = data.reduce((a, b) => a + b, 0) / data.length;
        setLevel(Math.min(1, avg / 70));
        audioRef.current.raf = requestAnimationFrame(tick);
      };
      audioRef.current = { stream, ctx, raf: 0 };
      tick();
    } catch { /* meter is decorative; recognition still works */ }
  };

  const stop = useCallback(() => {
    recRef.current?.stop();
    stopMeter();
  }, []);

  // Sarvam path: record a clip, send it to our server, hand back the text (with an English line for other languages).
  const startSarvam = async () => {
    setError(''); setListening(true);
    await startMeter();
    const stream = audioRef.current?.stream;
    if (!stream) { setListening(false); setError('microphone blocked'); return; }
    const rec = new MediaRecorder(stream);
    const chunks = [];
    rec.ondataavailable = (e) => chunks.push(e.data);
    rec.onstop = async () => {
      stopMeter();
      setInterim('…');
      try {
        const type = (rec.mimeType || 'audio/webm').split(';')[0];
        const r = await fetch(`${import.meta.env.BASE_URL}api/stt`, { method: 'POST', headers: { 'Content-Type': type }, body: new Blob(chunks, { type }) });
        const j = await r.json();
        if (!r.ok) throw new Error(j.error || r.status);
        const text = (j.english ? `${j.transcript} (${j.english})` : j.transcript).trim();
        onFinalRef.current(text, text ? 1 : 0);
      } catch (e) { setError(String(e.message || e)); }
      setInterim('');
      setListening(false);
    };
    recRef.current = rec;
    rec.start();
  };

  const start = useCallback((onFinal) => {
    onFinalRef.current = onFinal || (() => {});
    if (sarvam) { startSarvam(); return; }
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
    startMeter();
  }, [lang]);

  useEffect(() => () => { recRef.current?.abort?.(); stopMeter(); }, []);

  return { supported: speechSupported, listening, interim, error, level, start, stop };
}

// Speak Hindi aloud. Resolves when finished so flows can wait for the question to end.
export function speak(text, lang = 'hi-IN') {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return resolve();
    const synth = window.speechSynthesis;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    u.rate = 0.95;
    const voice = synth.getVoices().find((v) => v.lang === lang) || synth.getVoices().find((v) => v.lang.startsWith('hi'));
    if (voice) u.voice = voice;
    u.onend = resolve;
    u.onerror = resolve;
    synth.speak(u);
    setTimeout(resolve, 9000);
  });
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
