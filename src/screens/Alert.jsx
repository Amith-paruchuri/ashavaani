import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { evaluate, answerFollowup, ACTION } from '../lib/rules.js';
import { useSpeech, speak } from '../lib/speech.js';
import { YES, NO, SYMPTOM_BY_KEY } from '../lib/lexicon.js';
import { presentSymptoms } from '../lib/extract.js';
import { MicButton } from '../components/Voice.jsx';
import { ASHA } from '../lib/store.js';

const LEVEL_WORD = { red: 'खतरे का संकेत', amber: 'ध्यान दीजिए', green: 'सब ठीक लग रहा है' };
const LEVEL_EN = { red: 'Danger sign', amber: 'Needs a recheck', green: 'No danger sign found' };

export default function Alert({ patient, record: initial, onSave, onBack }) {
  const [record, setRecord] = useState(initial);
  const [showReferral, setShowReferral] = useState(false);
  const ev = useMemo(() => evaluate(record), [record]);
  const q = ev.followups[0];
  const sp = useSpeech('hi-IN');
  const qRef = useRef(q);
  qRef.current = q;
  const lastSpoken = useRef('');

  // Speak the alert, then the next follow-up question, whenever they change.
  useEffect(() => {
    const opener = lastSpoken.current ? '' : `${LEVEL_WORD[ev.level]}। ${ev.level !== 'green' ? `${ev.title.hi}। ` : ''}`;
    const line = q ? `${opener}इनसे पूछिए: ${q.hi}` : `${opener}${ACTION[ev.level].hi}`;
    if (line !== lastSpoken.current) { lastSpoken.current = line; speak(line); }
  }, [ev.level, ev.title.hi, q]);

  const answer = (yes) => {
    const cur = qRef.current;
    if (!cur) return;
    setRecord((r) => answerFollowup(r, cur.key, yes));
  };

  const onVoice = (text) => {
    if (NO.test(text)) answer(false);
    else if (YES.test(text)) answer(true);
  };

  const toggleMic = () => (sp.listening ? sp.stop() : sp.start(onVoice));
  const save = () => { sp.stop(); onSave(record, ev); };

  return (
    <section className={`screen alert lvl-${ev.level}`}>
      <motion.div className="alert-hero" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.4 }}>
        {ev.level === 'red' && <span className="pulse" aria-hidden />}
        <div className="alert-kicker">{LEVEL_WORD[ev.level]} <span>{LEVEL_EN[ev.level]}</span></div>
        <h1 className="alert-title">{ev.title.hi}</h1>
        <div className="alert-sub">{ev.title.en} · {patient.name}, {patient.weeks} हफ़्ते</div>
      </motion.div>

      {ev.reasons.length > 0 && (
        <div className="why">
          <h3>क्यों? <span className="muted">What triggered this</span></h3>
          <ul>
            {ev.reasons.map((r) => (
              <motion.li key={r.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}>
                <span className={`dot dot-${r.level}`} />
                <span><b>{r.hi}</b><br /><span className="muted">{r.en}</span></span>
              </motion.li>
            ))}
          </ul>
        </div>
      )}

      <AnimatePresence mode="wait">
        {q ? (
          <motion.div key={q.key} className="followup" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }}>
            <div className="followup-label">इनसे पूछिए · Ask her</div>
            <p className="followup-q">{q.hi}</p>
            <div className="row">
              <button className="btn btn-yes" onClick={() => answer(true)}>हाँ</button>
              <button className="btn btn-no" onClick={() => answer(false)}>नहीं</button>
              <MicButton listening={sp.listening} level={sp.level} onClick={toggleMic} label='"हाँ" या "नहीं"' />
            </div>
          </motion.div>
        ) : (
          <motion.div key="action" className="action" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
            <p className="action-line">{ACTION[ev.level].hi}</p>
            <p className="muted">{ACTION[ev.level].en}</p>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="alert-actions">
        {ev.level === 'red' && <a className="btn btn-danger" href="tel:108">108 पर कॉल करें</a>}
        {ev.level !== 'green' && <button className="btn btn-light" onClick={() => setShowReferral(true)}>रेफ़रल पर्ची बनाएँ</button>}
        <button className="btn btn-go" onClick={save}>विज़िट सेव करें</button>
        <button className="btn btn-quiet small" onClick={() => { sp.stop(); onBack(); }}>वापस जाँच पर</button>
      </div>
      <p className="disclaimer">यह सहायता है, निदान नहीं। Decision support only: always refer, never treat on this alone.</p>

      <AnimatePresence>
        {showReferral && <Referral patient={patient} record={record} ev={ev} onClose={() => setShowReferral(false)} />}
      </AnimatePresence>
    </section>
  );
}

// One-page bilingual referral slip, printable or saved as PDF from the browser.
export function Referral({ patient, record, ev, onClose }) {
  const now = new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
  return (
    <motion.div className="sheet-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.article className="referral" initial={{ y: 60 }} animate={{ y: 0 }} exit={{ y: 60 }} onClick={(e) => e.stopPropagation()}>
        <header>
          <div>
            <h2>रेफ़रल पर्ची · Referral note</h2>
            <p className="muted">AshaVaani · {now}</p>
          </div>
          <span className={`ref-level lvl-${ev.level}`}>{ev.level === 'red' ? 'Urgent: today' : 'Recheck'}</span>
        </header>
        <dl>
          <dt>Patient</dt><dd>{patient.name}, {patient.age} y, w/o {patient.husband}, {patient.village}</dd>
          <dt>Pregnancy</dt><dd>{patient.weeks} weeks</dd>
          <dt>BP / Weight</dt><dd>{record.systolic ? `${record.systolic}/${record.diastolic} mmHg` : 'not recorded'}{record.weight ? ` · ${record.weight} kg` : ''}</dd>
          <dt>Findings</dt>
          <dd>{presentSymptoms(record).map((s) => `${SYMPTOM_BY_KEY[s.key].en} (${SYMPTOM_BY_KEY[s.key].hi})`).join(', ') || 'None reported'}</dd>
          <dt>Alert</dt><dd><b>{ev.title.en}</b> · {ev.title.hi}</dd>
          <dt>Reason</dt><dd>{ev.reasons.map((r) => r.en).join('; ')}</dd>
          <dt>Action</dt><dd>{ACTION[ev.level].en} {ACTION[ev.level].hi}</dd>
          <dt>Her words</dt><dd className="quote">{record.womanText || '(not recorded)'}</dd>
          <dt>Referred by</dt><dd>ASHA {ASHA.name}, {ASHA.village}, {ASHA.phc}</dd>
        </dl>
        <p className="muted small">Generated by AshaVaani decision support. Findings are as reported at a home visit and need clinical confirmation.</p>
        <div className="row no-print">
          <button className="btn btn-go" onClick={() => window.print()}>प्रिंट / PDF</button>
          <button className="btn btn-quiet" onClick={onClose}>बंद करें</button>
        </div>
      </motion.article>
    </motion.div>
  );
}
