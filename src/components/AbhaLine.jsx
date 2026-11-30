import { useEffect, useRef, useState } from 'react';
import { abhaOf, saveAbha, formatAbha, spokenDigits } from '../lib/store.js';
import { useSpeech } from '../lib/speech.js';
import { useT } from '../lib/i18n.js';

const ABHA_IN = /\d{2}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{4}/;

// Reads the QR on her ABHA card with the phone camera. The card's QR carries the 14-digit number (e.g. "hidn").
// BarcodeDetector is built into Chrome on Android; elsewhere the ASHA types or says the number.
function Scanner({ onFound, onClose }) {
  const t = useT();
  const video = useRef(null);
  const [err, setErr] = useState('');
  useEffect(() => {
    let stream; let timer; let stop = false;
    (async () => {
      try {
        const det = new window.BarcodeDetector({ formats: ['qr_code'] });
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        if (stop) return;
        video.current.srcObject = stream;
        await video.current.play();
        const look = async () => {
          if (stop) return;
          const codes = await det.detect(video.current).catch(() => []);
          const m = codes.map((c) => c.rawValue.match(ABHA_IN)).find(Boolean);
          if (m) onFound(formatAbha(m[0])); else timer = setTimeout(look, 300);
        };
        look();
      } catch (e) { setErr(e.name === 'NotAllowedError' ? t('कैमरा की अनुमति नहीं मिली।', 'Camera permission was refused.') : t('कैमरा नहीं खुला।', 'The camera did not open.')); }
    })();
    return () => { stop = true; clearTimeout(timer); stream?.getTracks().forEach((tr) => tr.stop()); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="sheet-backdrop" role="dialog" aria-modal="true" aria-label={t('ABHA कार्ड स्कैन', 'Scan ABHA card')} onClick={onClose}>
      <div className="abha-scan" onClick={(e) => e.stopPropagation()}>
        <b>{t('ABHA कार्ड का QR कोड दिखाइए', 'Point the camera at the QR code on her ABHA card')}</b>
        {err ? <p className="warn">{err}</p> : <video ref={video} muted playsInline />}
        <button className="btn btn-quiet wide" onClick={onClose}>{t('बंद करें', 'Close')}</button>
      </div>
    </div>
  );
}

// Her ABHA number under her name. If none is on file, the ASHA types it, says it, or scans the card.
export default function AbhaLine({ patient }) {
  const t = useT();
  const [num, setNum] = useState(() => abhaOf(patient));
  const [edit, setEdit] = useState(false);
  const [typed, setTyped] = useState('');
  const [scan, setScan] = useState(false);
  const [note, setNote] = useState('');
  const sp = useSpeech('hi-IN');
  const ok = typed.replace(/\D/g, '').length === 14;

  const say = () => {
    if (sp.listening) { sp.stop(); return; }
    // Each spoken piece adds its digits, so she can read the number in groups.
    sp.start((text) => setTyped((prev) => formatAbha(prev.replace(/\D/g, '') + spokenDigits(text))));
  };
  const startScan = () => {
    if ('BarcodeDetector' in window && navigator.mediaDevices?.getUserMedia) { setNote(''); setScan(true); }
    else setNote(t('इस ब्राउज़र में स्कैन नहीं होता (Android पर Chrome में होता है)। नंबर लिखिए या बोलिए।', 'Scanning needs Chrome on Android. Type or say the number instead.'));
  };

  if (num) return <div className="abha-line"><span className="abha-tag">ABHA</span> {num}</div>;
  if (!edit) return (
    <div className="abha-line is-missing">
      <span className="abha-tag">ABHA</span> {t('अभी नहीं जुड़ा', 'Not linked yet')}
      <button type="button" className="abha-add" onClick={() => setEdit(true)}>{t('जोड़िए', 'Add')}</button>
    </div>
  );
  return (
    <form className="abha-form" onSubmit={(e) => { e.preventDefault(); if (!ok) return; sp.stop(); saveAbha(patient.id, typed); setNum(typed); }}>
      <input inputMode="numeric" autoFocus aria-label={t('14 अंकों का ABHA नंबर', '14-digit ABHA number')} placeholder="12-3456-7890-1234"
        value={typed} onChange={(e) => setTyped(formatAbha(e.target.value))} />
      <button type="button" className={`btn btn-quiet small ${sp.listening ? 'is-live' : ''}`} onClick={say} aria-pressed={sp.listening}>
        {sp.listening ? t('● सुन रहा है', '● Listening') : t('🎙 बोलिए', '🎙 Say it')}
      </button>
      <button type="button" className="btn btn-quiet small" onClick={startScan}>{t('▣ स्कैन', '▣ Scan card')}</button>
      <button className="btn btn-go small" disabled={!ok}>{t('सेव', 'Save')}</button>
      <button type="button" className="btn btn-quiet small" onClick={() => { sp.stop(); setEdit(false); }}>{t('बाद में', 'Later')}</button>
      {note && <p className="muted small abha-note">{note}</p>}
      {sp.listening && <p className="muted small abha-note">{t('अंक बोलिए, जैसे "शून्य शून्य एक शून्य…"', 'Say the digits, like "zero zero ek zero…"')}</p>}
      {scan && <Scanner onFound={(n) => { setTyped(n); setScan(false); }} onClose={() => setScan(false)} />}
    </form>
  );
}
