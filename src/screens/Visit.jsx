import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MicButton, Transcript, Register } from '../components/Voice.jsx';
import { useSpeech, speak, streamText } from '../lib/speech.js';
import { buildRecord, applyCorrection, presentSymptoms } from '../lib/extract.js';
import { YES, NO, SYMPTOM_BY_KEY } from '../lib/lexicon.js';

const STEPS = [
  { id: 'consent', hi: 'अनुमति', en: 'Consent' },
  { id: 'mahila', hi: 'महिला की बात', en: "Woman's words" },
  { id: 'asha', hi: 'ASHA की जाँच', en: 'Your findings' },
  { id: 'confirm', hi: 'पुष्टि', en: 'Confirm' },
];

const PROMPTS = {
  consent: (p) => `${p.name.split(' ')[0]} जी की विज़िट शुरू। क्या परिवार रिकॉर्डिंग की अनुमति देता है?`,
  mahila: () => 'अब महिला अपनी तकलीफ़ अपनी भाषा में बताएँ।',
  asha: () => 'आपने क्या देखा? बोलिए।',
};

const LOW_CONFIDENCE = 0.3;
const FIELD_HI = { systolic: 'BP', diastolic: 'BP', weight: 'वज़न', weeks: 'हफ़्ते' };

// Spoken read-back of what was recorded, so the ASHA can confirm or correct by voice.
function readBack(r) {
  const parts = [];
  if (r.systolic) parts.push(`BP ${r.systolic} बाय ${r.diastolic}`);
  if (r.weight) parts.push(`वज़न ${r.weight} किलो`);
  presentSymptoms(r).forEach((s) => parts.push(SYMPTOM_BY_KEY[s.key].hi));
  return parts.length ? `${parts.join(', ')}। सही है?` : 'कुछ दर्ज नहीं हुआ। दोबारा बोलिए।';
}

export default function Visit({ patient, onBack, onDone }) {
  const [step, setStep] = useState('consent');
  const [womanText, setWomanText] = useState('');
  const [ashaText, setAshaText] = useState('');
  const [record, setRecord] = useState(null);
  const [typed, setTyped] = useState('');
  const [playing, setPlaying] = useState(false);
  const [showType, setShowType] = useState(false);
  const [toast, setToast] = useState('');
  const sp = useSpeech('hi-IN');
  const spoken = useRef({});

  // Live record while she speaks, so the register fills in real time.
  const live = useMemo(() => record || buildRecord({ womanText, ashaText }), [record, womanText, ashaText]);
  const stepIndex = STEPS.findIndex((s) => s.id === step);

  const flash = (t) => { setToast(t); setTimeout(() => setToast(''), 2600); };

  // Speak each step's prompt once when the step opens.
  useEffect(() => {
    if (PROMPTS[step] && !spoken.current[step]) { spoken.current[step] = true; speak(PROMPTS[step](patient)); }
    if (step === 'confirm' && record) {
      if (record.issues.length) {
        const i = record.issues[0];
        speak(`${FIELD_HI[i.field]} ${i.value} सही नहीं लगता। फिर से बोलिए।`);
      } else speak(readBack(record));
    }
  }, [step, record, patient]);

  const appendTo = (setter) => (text, conf) => {
    if (conf < LOW_CONFIDENCE || !text) { speak('आवाज़ साफ़ नहीं आई, दोबारा बोलिए।'); flash('आवाज़ साफ़ नहीं आई · Unclear audio, please repeat'); return; }
    setter((prev) => (prev ? `${prev}, ${text}` : text));
  };

  const goConfirm = () => {
    sp.stop();
    setRecord(buildRecord({ womanText, ashaText, base: { weeks: patient.weeks } }));
    setStep('confirm');
  };

  const handleConfirmSpeech = (text) => {
    if (YES.test(text) && !/\d/.test(text) && !NO.test(text)) { sp.stop(); finish(); return; }
    setRecord((r) => applyCorrection(r, text));
    flash(`बदला गया · Updated: "${text}"`);
  };

  // Read the latest record through a ref: speech callbacks are created once and would see stale state.
  const recordRef = useRef(record);
  recordRef.current = record;
  const finish = () => {
    const r = recordRef.current;
    if (!r) return;
    if (r.issues.length) { speak('पहले गलत संख्या ठीक कीजिए।'); return; }
    onDone(r);
  };

  const handleConsent = (text) => {
    sp.stop();
    if (NO.test(text)) { setStep('asha'); flash('रिकॉर्डिंग नहीं · Skipping patient recording'); }
    else if (YES.test(text)) setStep('mahila');
  };

  const toggleMic = () => {
    if (sp.listening) { sp.stop(); return; }
    if (step === 'consent') sp.start(handleConsent);
    if (step === 'mahila') sp.start(appendTo(setWomanText));
    if (step === 'asha') sp.start(appendTo(setAshaText));
    if (step === 'confirm') sp.start(handleConfirmSpeech);
  };

  // Scripted narration for demos and for anyone without a microphone or Hindi.
  const playSample = async () => {
    setPlaying(true);
    if (step === 'mahila') await streamText(patient.sample.woman, setWomanText);
    if (step === 'asha') await streamText(patient.sample.asha, setAshaText);
    setPlaying(false);
  };

  const submitTyped = (e) => {
    e.preventDefault();
    if (!typed.trim()) return;
    if (step === 'mahila') appendTo(setWomanText)(typed.trim(), 1);
    if (step === 'asha') appendTo(setAshaText)(typed.trim(), 1);
    if (step === 'confirm') handleConfirmSpeech(typed.trim());
    setTyped('');
  };

  return (
    <section className="screen visit">
      <header className="visit-head">
        <button className="back" onClick={() => { sp.stop(); onBack(); }} aria-label="वापस">‹</button>
        <div>
          <div className="visit-name">{patient.name}</div>
          <div className="muted">{patient.weeks} हफ़्ते · {patient.age} वर्ष · पिछला BP {patient.lastBP}</div>
        </div>
      </header>

      <ol className="stepper" aria-label="Visit steps">
        {STEPS.map((s, i) => (
          <li key={s.id} className={i < stepIndex ? 'is-done' : i === stepIndex ? 'is-now' : ''}>
            <span className="step-n">{i < stepIndex ? '✓' : i + 1}</span>
            <span className="step-t">{s.hi}</span>
          </li>
        ))}
      </ol>

      <AnimatePresence mode="wait">
        <motion.div key={step} className="step-body" initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.25 }}>
          {step === 'consent' && (
            <div className="consent">
              <p className="big-q">{PROMPTS.consent(patient)}</p>
              <p className="muted">Does the family consent to recording the woman's words?</p>
              <div className="row">
                <button className="btn btn-go" onClick={() => setStep('mahila')}>हाँ, अनुमति है</button>
                <button className="btn btn-quiet" onClick={() => setStep('asha')}>नहीं</button>
              </div>
            </div>
          )}

          {(step === 'mahila' || step === 'asha') && (
            <>
              <p className="big-q">{PROMPTS[step]()}</p>
              {step === 'mahila' ? (
                <Transcript live={sp.listening || playing} who="महिला की बात · in her words" text={womanText} interim={sp.interim} placeholder="माइक दबाइए और महिला को बोलने दीजिए" />
              ) : (
                <Transcript live={sp.listening || playing} who="ASHA की जाँच · your findings" text={ashaText} interim={sp.interim} placeholder='जैसे: "बीपी 150 बाय 100, पैरों में सूजन"' />
              )}
              <Register record={live} compact />
            </>
          )}

          {step === 'confirm' && record && (
            <>
              <p className="big-q">{readBack(record)}</p>
              {record.issues.length > 0 && (
                <p className="warn">{FIELD_HI[record.issues[0].field]} {record.issues[0].value} सही नहीं लगता। फिर से बोलिए, जैसे "नहीं, BP 140 बाय 100"।<br /><span className="muted">That value looks impossible. Say the correct one.</span></p>
              )}
              <Register record={record} />
              <p className="muted center">"हाँ" बोलिए, या गलती बोलकर ठीक कीजिए: "नहीं, BP 140 बाय 100"</p>
            </>
          )}
        </motion.div>
      </AnimatePresence>

      <AnimatePresence>{toast && <motion.div className="toast" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }}>{toast}</motion.div>}</AnimatePresence>

      <footer className="dock">
        {showType && step !== 'consent' && (
          <form className="typed" onSubmit={submitTyped}>
            <input autoFocus value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="यहाँ लिखिए · type instead" aria-label="Type instead of speaking" />
          </form>
        )}
        <div className="dock-row">
          <div className="dock-side">
            {(step === 'mahila' || step === 'asha') && (
              <button className="chip-btn is-sample" onClick={playSample} disabled={playing || sp.listening}>{playing ? 'चल रहा है…' : '▶ नमूना · Sample'}</button>
            )}
            {step !== 'consent' && (
              <button className={`chip-btn ${showType ? 'is-on' : ''}`} onClick={() => setShowType((v) => !v)} aria-pressed={showType}>⌨ लिखें</button>
            )}
          </div>
          <MicButton listening={sp.listening} level={sp.level} onClick={toggleMic} label={step === 'confirm' ? '"हाँ" या सुधार बोलिए' : step === 'consent' ? '"हाँ" या "नहीं" बोलिए' : 'बोलने के लिए दबाइए'} />
          <div className="dock-side is-end">
            {step === 'mahila' && <button className="btn btn-go small" onClick={() => { sp.stop(); setStep('asha'); }}>आगे ›</button>}
            {step === 'asha' && <button className="btn btn-go small" onClick={goConfirm} disabled={!ashaText && !womanText}>जाँचिए ›</button>}
            {step === 'confirm' && <button className="btn btn-go small" onClick={finish}>हाँ, सही है</button>}
          </div>
        </div>
        {sp.error && sp.error !== 'unsupported' && <p className="warn small">माइक की समस्या: {sp.error}. Allow microphone access in Chrome.</p>}
      </footer>
    </section>
  );
}
