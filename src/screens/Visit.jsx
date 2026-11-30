import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MicButton, Transcript, Register } from '../components/Voice.jsx';
import { useSpeech, speak, streamText } from '../lib/speech.js';
import { buildRecord, applyCorrection, presentSymptoms } from '../lib/extract.js';
import { YES, NO, SYMPTOM_BY_KEY, SYMPTOMS } from '../lib/lexicon.js';
import { useT } from '../lib/i18n.js';
import AbhaLine from '../components/AbhaLine.jsx';
import { Covered, Coach } from '../components/Coach.jsx';
import { checklist, looksOffTopic, useUnderstand, mergeAncAi } from '../lib/coach.js';

const KNOWN = [...SYMPTOMS.map((s) => ({ key: s.key, en: s.en })), { key: 'fetalMovementNormal', en: 'Baby moving normally' }];

const STEPS = [
  { id: 'consent', hi: 'अनुमति', en: 'Consent' },
  { id: 'speak', hi: 'बोलिए', en: 'Speak' },
  { id: 'confirm', hi: 'जाँचिए', en: 'Check' },
];

const PROMPTS = {
  consent: (p) => `${p.name.split(' ')[0]} जी की विज़िट शुरू। क्या परिवार रिकॉर्डिंग की अनुमति देता है?`,
  speak: (p, c) => (c ? 'पहले महिला अपनी तकलीफ़ बताएँ, फिर आप अपनी जाँच बोलिए।' : 'आपने क्या देखा? बोलिए।'),
};

const PROMPTS_EN = {
  consent: (p) => `Starting ${p.name.split(' ')[0]}'s visit. Does the family consent to recording?`,
  speak: (p, c) => (c ? 'Let her describe her problems, then speak your findings.' : 'What did you find? Speak.'),
};

const LOW_CONFIDENCE = 0.3;
const FIELD_HI = { systolic: 'BP', diastolic: 'BP', weight: 'वज़न', weeks: 'हफ़्ते' };
const FIELD_EN = { systolic: 'BP', diastolic: 'BP', weight: 'Weight', weeks: 'Weeks' };

// On-screen read-back for the English interface (the spoken one stays Hindi).
function readBackEn(r) {
  const parts = [];
  if (r.systolic) parts.push(`BP ${r.systolic}/${r.diastolic}`);
  if (r.weight) parts.push(`weight ${r.weight} kg`);
  presentSymptoms(r).forEach((s) => parts.push(SYMPTOM_BY_KEY[s.key].en.toLowerCase()));
  (r.other || []).forEach((c) => parts.push(c.en.toLowerCase()));
  return parts.length ? `${parts.join(', ')}. Is this correct?` : 'Nothing recorded. Speak again.';
}

// Spoken read-back of what was recorded, so the ASHA can confirm or correct by voice.
function readBack(r) {
  const parts = [];
  if (r.systolic) parts.push(`BP ${r.systolic} बाय ${r.diastolic}`);
  if (r.weight) parts.push(`वज़न ${r.weight} किलो`);
  presentSymptoms(r).forEach((s) => parts.push(SYMPTOM_BY_KEY[s.key].hi));
  (r.other || []).forEach((c) => parts.push(c.hi));
  return parts.length ? `${parts.join(', ')}। सही है?` : 'कुछ दर्ज नहीं हुआ। दोबारा बोलिए।';
}

// One listening step: she talks, then the ASHA talks. It moves to Check by itself when the talking stops.
export default function Visit({ patient, onBack, onDone, auto, ai }) {
  const t = useT();
  const [step, setStep] = useState('consent');
  const [consented, setConsented] = useState(true);
  const [womanText, setWomanText] = useState('');
  const [ashaText, setAshaText] = useState('');
  const [corrections, setCorrections] = useState([]);
  const [typed, setTyped] = useState('');
  const [playing, setPlaying] = useState(false);
  const [showType, setShowType] = useState(false);
  const [toast, setToast] = useState('');
  const sp = useSpeech('hi-IN');
  const spoken = useRef({});

  const stepIndex = STEPS.findIndex((s) => s.id === step);
  const said = [womanText, ashaText].filter(Boolean).join(', ');
  // The record is rebuilt from everything said: word lists first, then the AI fills gaps and catches every
  // other complaint, then any spoken corrections ("nahi, BP 140 by 100") are applied on top.
  const rulesRec = useMemo(() => buildRecord({ womanText, ashaText, base: { weeks: patient.weeks } }), [womanText, ashaText, patient.weeks]);
  const pre = useMemo(() => checklist('anc', rulesRec, said, patient), [rulesRec, said, patient]);
  const und = useUnderstand({ on: ai, kind: 'pregnancy home visit', said, missing: pre.filter((i) => !i.done).map((i) => i.en), known: KNOWN });
  const live = useMemo(() => corrections.reduce(applyCorrection, mergeAncAi(rulesRec, und.res)), [rulesRec, und.res, corrections]);
  const record = step === 'confirm' ? live : null;
  const items = useMemo(() => checklist('anc', live, said, patient), [live, said, patient]);
  const off = !ai && !sp.listening && !playing && looksOffTopic(said, items, live.other);

  const flash = (t) => { setToast(t); setTimeout(() => setToast(''), 2600); };

  // Speak each step's prompt once when the step opens.
  useEffect(() => {
    if (PROMPTS[step] && !spoken.current[step]) { spoken.current[step] = true; speak(PROMPTS[step](patient, consented)); }
  }, [step, patient, consented]);

  // Read back once on Check, after the AI has finished, and again after each correction or new finding.
  const readKey = useRef('');
  useEffect(() => {
    if (step !== 'confirm' || und.busy || sp.busy) return;
    const key = `${corrections.length}:${said.length}`;
    if (readKey.current === key) return;
    readKey.current = key;
    if (live.issues.length) {
      const i = live.issues[0];
      speak(`${FIELD_HI[i.field]} ${i.value} सही नहीं लगता। फिर से बोलिए।`);
    } else speak(readBack(live));
  }, [step, und.busy, sp.busy, corrections.length, said]); // eslint-disable-line react-hooks/exhaustive-deps

  const appendTo = (setter) => (text, conf) => {
    if (conf < LOW_CONFIDENCE || !text) { speak('आवाज़ साफ़ नहीं आई, दोबारा बोलिए।'); flash(t('आवाज़ साफ़ नहीं आई, दोबारा बोलिए', 'Unclear audio, please repeat')); return; }
    setter((prev) => (prev ? `${prev}, ${text}` : text));
  };

  const goConfirm = () => {
    sp.stop();
    setStep('confirm');
  };

  // On Check, "haan" saves. Anything else is kept: a correction updates numbers, and any new complaint
  // ("neend nahi aa rahi") is added to what was said, so the AI and the rules read it too.
  const handleConfirmSpeech = (text) => {
    if (YES.test(text) && !/\d/.test(text) && !NO.test(text) && text.split(/\s+/).length <= 4) { sp.stop(); finish(); return; }
    setCorrections((c) => [...c, text]);
    (consented && !/\d/.test(text) ? setWomanText : setAshaText)((prev) => (prev ? `${prev}, ${text}` : text));
    flash(`${t('जोड़ा गया', 'Added')}: "${text}"`);
  };

  // Read the latest record through a ref: speech callbacks are created once and would see stale state.
  const recordRef = useRef(live);
  recordRef.current = live;
  const busyRef = useRef(false);
  busyRef.current = und.busy || sp.busy;
  const finish = () => {
    const r = recordRef.current;
    if (!r) return;
    if (busyRef.current) { flash(t('एक पल, अभी समझ रहे हैं…', 'One moment, still understanding what was said…')); return; }
    if (r.issues.length) { speak('पहले गलत संख्या ठीक कीजिए।'); return; }
    // Off-topic talk alone must not become a "no danger sign" visit.
    if (!r.systolic && !r.weight && !Object.keys(r.symptoms || {}).length && !(r.other || []).length) {
      speak('अभी सेहत की कोई बात दर्ज नहीं हुई। नीचे के सवाल पूछिए।');
      flash(t('अभी सेहत की कोई बात दर्ज नहीं हुई। नीचे के सवाल पूछिए।', 'Nothing about her health was recorded yet. Ask the questions below.'));
      return;
    }
    onDone(r);
  };

  const handleConsent = (text) => {
    sp.stop();
    if (NO.test(text)) consent(false);
    else if (YES.test(text)) consent(true);
  };
  const consent = (yes) => {
    setConsented(yes);
    if (!yes) flash(t('रिकॉर्डिंग नहीं होगी', 'Skipping patient recording'));
    setStep('speak');
  };
  // Without consent nothing she says is kept; everything goes in as the ASHA's findings.
  const setText = consented ? setWomanText : setAshaText;

  const toggleMic = () => {
    if (sp.listening) { sp.stop(); return; }
    if (step === 'consent') sp.start(handleConsent);
    if (step === 'speak') sp.start(appendTo(setText));
    if (step === 'confirm') sp.start(handleConfirmSpeech);
  };

  // Scripted narration for demos and for anyone without a microphone or Hindi.
  const playSample = async () => {
    setPlaying(true);
    if (consented) await streamText(patient.sample.woman, setWomanText);
    await streamText(patient.sample.asha, setAshaText);
    setPlaying(false);
    sampleDone.current = true;
  };

  // Auto-advance: when the mic stops or the sample ends and something was said, go to Check.
  // With Sarvam the last phrase may still be on its way (sp.busy), so wait for it before moving on.
  const sampleDone = useRef(false);
  const wasListening = useRef(false);
  const awaiting = useRef(false);
  useEffect(() => {
    if (wasListening.current && !sp.listening) awaiting.current = true;
    if (sampleDone.current && !playing) awaiting.current = true;
    wasListening.current = sp.listening;
    // Stopped with nothing said: forget it, so typing later does not jump to the next screen.
    if (awaiting.current && !sp.busy && !sp.listening && !playing && !(womanText || ashaText)) awaiting.current = false;
    if (step === 'speak' && awaiting.current && !sp.busy && !sp.listening && !playing && (womanText || ashaText)) {
      awaiting.current = false; sampleDone.current = false; goConfirm();
    }
  }, [sp.listening, sp.busy, playing, womanText, ashaText]); // eslint-disable-line react-hooks/exhaustive-deps

  // "Watch the demo": consent, sample, confirm, all on their own.
  useEffect(() => {
    if (!auto) return;
    const ids = [];
    if (step === 'consent') ids.push(setTimeout(() => consent(true), 2500));
    if (step === 'speak' && !womanText && !ashaText) ids.push(setTimeout(playSample, 1800));
    if (step === 'confirm' && record && !record.issues.length) ids.push(setTimeout(finish, 4500));
    return () => ids.forEach(clearTimeout);
  }, [auto, step, record]); // eslint-disable-line react-hooks/exhaustive-deps

  const submitTyped = (e) => {
    e.preventDefault();
    if (!typed.trim()) return;
    if (step === 'speak') appendTo(setText)(typed.trim(), 1);
    if (step === 'confirm') handleConfirmSpeech(typed.trim());
    setTyped('');
  };

  return (
    <section className="screen visit">
      <header className="visit-head">
        <button className="back" onClick={() => { sp.stop(); onBack(); }} aria-label={t('वापस', 'Back')}>‹</button>
        <div>
          <div className="visit-name">{patient.name}</div>
          <div className="muted">{t(`${patient.weeks} हफ़्ते · ${patient.age} वर्ष · पिछला BP ${patient.lastBP}`, `${patient.weeks} weeks · ${patient.age} y · last BP ${patient.lastBP}`)}</div>
          <AbhaLine patient={patient} />
        </div>
      </header>

      <ol className="stepper" aria-label="Visit steps">
        {STEPS.map((s, i) => (
          <li key={s.id} className={i < stepIndex ? 'is-done' : i === stepIndex ? 'is-now' : ''}>
            <span className="step-n">{i < stepIndex ? '✓' : i + 1}</span>
            <span className="step-t">{t(s.hi, s.en)}</span>
          </li>
        ))}
      </ol>

      <AnimatePresence mode="wait">
        <motion.div key={step} className="step-body" initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.25 }}>
          {step === 'consent' && (
            <div className="consent">
              <p className="big-q">{t(PROMPTS.consent(patient), PROMPTS_EN.consent(patient))}</p>
              {t(<p className="muted">Does the family consent to recording the woman's words?</p>, null)}
              <div className="row">
                <button className="btn btn-go" onClick={() => consent(true)}>{t('हाँ, अनुमति है', 'Yes, consent given')}</button>
                <button className="btn btn-quiet" onClick={() => consent(false)}>{t('नहीं', 'No')}</button>
              </div>
            </div>
          )}

          {step === 'speak' && (
            <>
              <p className="big-q">{t(PROMPTS.speak(patient, consented), PROMPTS_EN.speak(patient, consented))}</p>
              <Transcript busy={sp.busy} live={sp.listening || playing} who={t('जो बोला गया', 'What was said')} text={[womanText, ashaText].filter(Boolean).join(', ')} interim={sp.interim} placeholder={t('माइक दबाइए और बोलिए, जैसे: "सिर में दर्द है... बीपी 150 बाय 100"', 'Press the mic and talk, like: "sar mein dard hai... BP 150 by 100"')} />
              {off && <p className="coach-off small">⚑ {t('यह विज़िट की बात नहीं लगती। पूछिए:', 'This does not sound like the visit. Ask:')} {t(items.find((i) => !i.done)?.ask[0], items.find((i) => !i.done)?.ask[1])}</p>}
              {ai && und.res?.offTopic?.length > 0 && <p className="coach-off small">⚑ {t('यह सेहत की बात नहीं लगती', 'Not about her health')}: “{und.res.offTopic[0].quote}”</p>}
              <Covered items={items} />
              <Register record={live} compact />
              <p className="muted small">{t('सिर्फ़ लिखा हुआ टेक्स्ट रखा जाता है। आवाज़ टेक्स्ट बनते ही मिटा दी जाती है।', 'Only the text is kept. The audio is deleted as soon as it becomes text.')}</p>
            </>
          )}

          {step === 'confirm' && record && (
            <>
              <p className="big-q">{und.busy || sp.busy ? t('समझ रहे हैं…', 'Understanding what was said…') : t(readBack(record), readBackEn(record))}</p>
              {record.issues.length > 0 && (
                <p className="warn">{t(<>{FIELD_HI[record.issues[0].field]} {record.issues[0].value} सही नहीं लगता। फिर से बोलिए, जैसे "नहीं, BP 140 बाय 100"।</>, `${FIELD_EN[record.issues[0].field]} ${record.issues[0].value} looks impossible. Say the correct value, like "Nahi, BP 140 by 100".`)}</p>
              )}
              <Register record={record} />
              <Coach res={und.res} busy={und.busy} ai={ai} items={items} offLocal={looksOffTopic(said, items, live.other)} onAddMore={() => setStep('speak')} />
              <p className="muted center">{t('"हाँ" बोलिए, या गलती बोलकर ठीक कीजिए: "नहीं, BP 140 बाय 100"', 'Say "haan", or correct by voice: "Nahi, BP 140 by 100"')}</p>
              <button className="btn btn-quiet small center-btn" onClick={() => setStep('speak')}>＋ {t('और बोलिए', 'Add more')}</button>
            </>
          )}
        </motion.div>
      </AnimatePresence>

      <AnimatePresence>{toast && <motion.div className="toast" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }}>{toast}</motion.div>}</AnimatePresence>

      <footer className="dock">
        {showType && step !== 'consent' && (
          <form className="typed" onSubmit={submitTyped}>
            <input autoFocus value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={t('यहाँ लिखिए', 'Type here')} aria-label="Type instead of speaking" />
          </form>
        )}
        <div className="dock-row">
          <div className="dock-side">
            {step === 'speak' && (
              <button className="chip-btn is-sample" onClick={playSample} disabled={playing || sp.listening}>{playing ? t('चल रहा है…', 'Playing…') : t('▶ नमूना', '▶ Sample')}</button>
            )}
            {step !== 'consent' && (
              <button className={`chip-btn ${showType ? 'is-on' : ''}`} onClick={() => setShowType((v) => !v)} aria-pressed={showType}>⌨ {t('लिखें', 'Type')}</button>
            )}
          </div>
          <MicButton listening={sp.listening} level={sp.level} onClick={toggleMic} label={step === 'confirm' ? t('"हाँ" या सुधार बोलिए', 'Say "haan" or a correction') : step === 'consent' ? t('"हाँ" या "नहीं" बोलिए', 'Say "haan" or "nahi"') : t('बोलने के लिए दबाइए', 'Press to speak')} />
          <div className="dock-side is-end">
            {step === 'speak' && <button className="btn btn-go small" onClick={goConfirm} disabled={!ashaText && !womanText}>{t('जाँचिए', 'Check')} ›</button>}
            {step === 'confirm' && <button className="btn btn-go small" onClick={finish}>{t('हाँ, सही है', 'Yes, correct')}</button>}
          </div>
        </div>
        {sp.error && sp.error !== 'unsupported' && <p className="warn small">{t('माइक की समस्या', 'Microphone problem')}: {sp.error}.{/not-allowed|blocked/.test(sp.error) && <> {t('ब्राउज़र में माइक की अनुमति दीजिए।', 'Allow microphone access in the browser.')}</>}</p>}
      </footer>
    </section>
  );
}
