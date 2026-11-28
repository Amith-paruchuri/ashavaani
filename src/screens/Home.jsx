import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { PATIENTS, ASHA, HOUSES } from '../lib/store.js';
import { StatusDot, MicButton } from '../components/Voice.jsx';
import { Logo, Icon, CareBadge, CARE } from '../components/Icons.jsx';
import { LangPicker } from './Login.jsx';
import VillageMap from './VillageMap.jsx';
import { LANGS } from '../lib/store.js';
import { speechSupported, useSpeech, speak } from '../lib/speech.js';

const LEVEL_TEXT = { red: 'आज रेफ़र', amber: '2-3 दिन में जाँच', green: 'ठीक' };

export default function Home({ visits, onOpen, onSummary, onPortals, onLogout, aiKeySet, view, onView, langs, onLangs }) {
  const [langOpen, setLangOpen] = useState(false);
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
        <div className="topbar">
          <div className="brand">
            <Logo size={44} />
            <span>
              <span className="brand-hi">आशावाणी</span>
              <span className="brand-en">AshaVaani</span>
            </span>
          </div>
          <div className="top-icons">
            <button className="icon-btn" onClick={() => setLangOpen(true)} aria-label="भाषा · Languages"><Icon name="globe" color="#0277BD" /></button>
            <button className="icon-btn" onClick={onPortals} aria-label="पोर्टल प्लगइन · Portal plugins"><Icon name="plug" color="#2E7D4F" /></button>
            <button className="icon-btn" onClick={onLogout} aria-label="लॉगआउट · Sign out"><Icon name="logout" color="#5b6487" /></button>
          </div>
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

      <div className="care-strip">
        {Object.entries(CARE).map(([type, c]) => (
          <span key={type} className="care-count"><CareBadge type={type} size={26} /><span><b>{type === 'anc' ? PATIENTS.length : HOUSES.filter((h) => h.care.some((x) => x.type === type)).length}</b> {c.hi}</span></span>
        ))}
      </div>

      <div className="seg" role="tablist" aria-label="View">
        <button role="tab" aria-selected={view === 'list'} className={view === 'list' ? 'is-on' : ''} onClick={() => onView('list')}><Icon name="list" size={18} /> सूची</button>
        <button role="tab" aria-selected={view === 'map'} className={view === 'map' ? 'is-on' : ''} onClick={() => onView('map')}><Icon name="map" size={18} /> नक्शा</button>
      </div>

      {view === 'map' ? <VillageMap visits={visits} onOpen={onOpen} /> : (<>
      <h2 className="list-title">आज की विज़िट <span className="muted">Today's antenatal visits</span></h2>
      <ul className="due-list">
        {PATIENTS.map((p) => {
          const v = visits[p.id];
          const isNext = p === next;
          return (
            <li key={p.id}>
              {isNext && <span className="next-tag">अगली विज़िट · Next</span>}
              <button className={`due-card ${v ? `is-${v.level}` : ''} ${isNext ? 'is-next' : ''}`} onClick={() => onOpen(p.id)}>
                <span className="card-icon"><CareBadge type="anc" size={34} /><StatusDot level={v?.level} /></span>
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
      </>)}

      <button className="btn btn-quiet wide" onClick={onSummary}><Icon name="chart" size={18} color="#23317A" /> आज का सारांश देखिए <span className="muted">Today's summary</span></button>
      <p className="ai-badge">{aiKeySet ? 'AI सहायक चालू · AI assist on' : 'AI key not set: built-in Hindi rules in use (no key needed)'}</p>

      <p className="lang-line muted small">भाषाएँ: {LANGS.filter((l) => l.id === 'hi' || langs.includes(l.id)).map((l) => l.name).join(', ')}</p>

      <AnimatePresence>
        {langOpen && (
          <motion.div className="sheet-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setLangOpen(false)}>
            <motion.div className="referral" initial={{ y: 60 }} animate={{ y: 0 }} exit={{ y: 60 }} onClick={(e) => e.stopPropagation()}>
              <h2 className="list-title">भाषाएँ चुनिए <span className="muted">Languages on your round (choose any)</span></h2>
              <LangPicker langs={langs} onChange={onLangs} />
              <p className="muted small">Hindi and Hinglish work end to end now. Others are recognised by Chrome; their danger-word lists are being built.</p>
              <button className="btn btn-go wide" onClick={() => setLangOpen(false)}>ठीक है</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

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
