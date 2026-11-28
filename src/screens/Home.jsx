import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { PATIENTS, ASHA } from '../lib/store.js';
import { StatusDot, MicButton } from '../components/Voice.jsx';
import { speechSupported, useSpeech, speak } from '../lib/speech.js';

const LEVEL_TEXT = { red: 'आज रेफ़र', amber: '2-3 दिन में जाँच', green: 'ठीक' };

export default function Home({ visits, onOpen, onSummary, aiKeySet }) {
  const done = Object.keys(visits).length;
  const next = PATIENTS.find((p) => !visits[p.id]);
  const sp = useSpeech('hi-IN');
  const [heard, setHeard] = useState('');

  // Voice navigation: "Sunita ki visit shuru karo" opens her visit.
  const onVoice = (text) => {
    setHeard(text);
    const p = PATIENTS.find((x) => new RegExp(`${x.name.split(' ')[0]}|${x.hi}`, 'i').test(text));
    if (p) { sp.stop(); onOpen(p.id); } else speak('नाम साफ़ नहीं आया। महिला का नाम बोलिए।');
  };
  const today = new Date().toLocaleDateString('hi-IN', { weekday: 'long', day: 'numeric', month: 'long' });
  return (
    <section className="screen home">
      <header className="home-head">
        <div className="brand">
          <span className="brand-hi">आशावाणी</span>
          <span className="brand-en">AshaVaani · voice help for home visits</span>
        </div>
        <div className="asha-line">
          <span>नमस्ते, {ASHA.name} जी</span>
          <span className="muted">{today}</span>
        </div>
        <div className="progress" aria-label={`${done} of ${PATIENTS.length} visits done`}>
          <div className="progress-track">
            <motion.div className="progress-fill" initial={false} animate={{ width: `${(done / PATIENTS.length) * 100}%` }} />
          </div>
          <span>{done}/{PATIENTS.length} विज़िट पूरी</span>
        </div>
      </header>

      {!speechSupported && (
        <p className="notice">आवाज़ के लिए इसे Chrome में खोलिए। तब तक "नमूना आवाज़" से पूरा डेमो देख सकते हैं।<br /><span className="muted">Open in Chrome for live Hindi voice. Sample voice works everywhere.</span></p>
      )}

      <h2 className="list-title">आज की विज़िट <span className="muted">Today's antenatal visits</span></h2>
      <ul className="due-list">
        {PATIENTS.map((p) => {
          const v = visits[p.id];
          const isNext = p === next;
          return (
            <li key={p.id}>
              {isNext && <span className="next-tag">अगली विज़िट · Next</span>}
              <button className={`due-card ${v ? `is-${v.level}` : ''} ${isNext ? 'is-next' : ''}`} onClick={() => onOpen(p.id)}>
                <StatusDot level={v?.level} />
                <span className="due-main">
                  <span className="due-name">{p.name}</span>
                  <span className="due-meta">{p.weeks} हफ़्ते · {p.village}</span>
                </span>
                <span className="due-side">
                  {isNext ? (
                    <span className="due-go">शुरू करें ›<small>पिछला BP {p.lastBP}</small></span>
                  ) : v ? (
                    <span className={`due-status st-${v.level}`}>{LEVEL_TEXT[v.level]}</span>
                  ) : (
                    <span className="due-bp">पिछला BP <b>{p.lastBP}</b></span>
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <button className="btn btn-quiet wide" onClick={onSummary}>आज का सारांश देखिए <span className="muted">Today's summary</span></button>
      <p className="ai-badge">{aiKeySet ? 'AI सहायक चालू · AI assist on' : 'AI key not set: built-in Hindi rules in use (no key needed)'}</p>

      {speechSupported && (
        <footer className="dock dock-home">
          <AnimatePresence mode="wait">
            <motion.p key={heard || 'hint'} className="dock-hint" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
              {heard ? `"${heard}"` : `बोलिए: "${next ? next.hi : 'सुनीता'} की विज़िट शुरू करो"`}
            </motion.p>
          </AnimatePresence>
          <MicButton listening={sp.listening} level={sp.level} onClick={() => (sp.listening ? sp.stop() : sp.start(onVoice))} label="नाम बोलकर विज़िट खोलिए" />
        </footer>
      )}
    </section>
  );
}
