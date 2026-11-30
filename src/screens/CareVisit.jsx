import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MicButton, Transcript } from '../components/Voice.jsx';
import { CareBadge, CARE } from '../components/Icons.jsx';
import { useSpeech, speak, streamText } from '../lib/speech.js';
import { buildCareRecord, evaluateCare, CARE_SIGNS } from '../lib/care.js';
import AiOpinion from '../components/AiOpinion.jsx';
import { Covered, Coach } from '../components/Coach.jsx';
import { checklist, useUnderstand, mergeCareAi } from '../lib/coach.js';

const CARE_KEYS = { imm: ['notFeeding', 'vomitsAll', 'convulsions', 'lethargic', 'fastBreathing', 'fever'], ncd: ['chestPain', 'oneSideWeak', 'slurred', 'faint', 'severeHeadache', 'fastBreathing', 'offMeds'] };
import { useT } from '../lib/i18n.js';

const LEVEL = { red: ['खतरे का संकेत', 'Danger sign'], amber: ['ध्यान दीजिए', 'Needs follow-up'], green: ['सब ठीक लग रहा है', 'No danger sign found'] };
const PROMPT = {
  imm: ['कौन से टीके लगे, और बच्चा कैसा है? बोलिए।', 'Say which vaccines were given and how the child is.'],
  ncd: ['BP, शुगर और कोई तकलीफ़ हो तो बोलिए।', 'Say the BP, the sugar and any symptoms.'],
};

// A vaccine visit for a child, or a BP / sugar follow-up for an elder: speak once, then fixed rules decide.
export default function CareVisit({ house, item, onBack, onSave, ai }) {
  const t = useT();
  const [text, setText] = useState('');
  const [typed, setTyped] = useState('');
  const [showType, setShowType] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [done, setDone] = useState(false);
  const sp = useSpeech('hi-IN');
  // Word lists first, then the AI fills gaps and keeps every other complaint; the fixed rules decide the level.
  const rulesRec = useMemo(() => buildCareRecord(item.type, text, item.due), [item, text]);
  const pre = useMemo(() => checklist(item.type, rulesRec, text, null, item.due), [item, rulesRec, text]);
  const und = useUnderstand({ on: ai, kind: item.type === 'imm' ? `child vaccine visit, due: ${item.due}` : `adult BP and sugar follow-up: ${item.due}`, said: text, missing: pre.filter((i) => !i.done).map((i) => i.en), known: CARE_KEYS[item.type].map((k) => ({ key: k, en: CARE_SIGNS[k].en })) });
  const live = useMemo(() => mergeCareAi(rulesRec, und.res), [rulesRec, und.res]);
  const ev = useMemo(() => evaluateCare(live), [live]);
  const items = useMemo(() => checklist(item.type, live, text, null, item.due), [item, live, text]);

  useEffect(() => { speak(PROMPT[item.type][0]); }, [item.type]);
  useEffect(() => { if (done) speak(`${LEVEL[ev.level][0]}। ${ev.action.hi}`); }, [done]); // eslint-disable-line react-hooks/exhaustive-deps

  const add = (s) => s && setText((p) => (p ? `${p}, ${s}` : s));
  const check = () => { sp.stop(); setDone(true); };

  // Auto-advance like the pregnancy visit: when the mic stops or the sample ends with something said.
  const was = useRef(false);
  const sampleDone = useRef(false);
  const awaiting = useRef(false);
  useEffect(() => {
    if (was.current && !sp.listening) awaiting.current = true;
    if (sampleDone.current && !playing) awaiting.current = true;
    was.current = sp.listening;
    // Stopped with nothing said: forget it, so typing later does not jump to the next screen.
    if (awaiting.current && !sp.busy && !sp.listening && !playing && !text) awaiting.current = false;
    if (!done && awaiting.current && !sp.busy && !und.busy && !sp.listening && !playing && text) { awaiting.current = false; sampleDone.current = false; setDone(true); }
  }, [sp.listening, sp.busy, und.busy, playing, text]); // eslint-disable-line react-hooks/exhaustive-deps

  const playSample = async () => { setPlaying(true); await streamText(item.sample, setText); setPlaying(false); sampleDone.current = true; };

  const findings = [];
  if (item.type === 'imm') live.vaccines.forEach((v) => findings.push({ k: v.name, label: v.name, value: v.given ? t('लगा ✓', 'Given ✓') : t('बाकी', 'Due'), flag: !v.given }));
  if (live.systolic) findings.push({ k: 'bp', label: 'BP', value: `${live.systolic}/${live.diastolic}`, flag: live.systolic >= 140 || live.diastolic >= 90 });
  if (live.sugar) findings.push({ k: 'sugar', label: t('शुगर', 'Sugar'), value: `${live.sugar} mg/dL`, flag: live.sugar >= 140 || live.sugar <= 70 });
  Object.keys(live.signs).forEach((k) => findings.push({ k, label: t(CARE_SIGNS[k].hi, CARE_SIGNS[k].en), value: t('हाँ', 'Yes'), flag: true }));
  (live.other || []).forEach((c) => findings.push({ k: `o${c.en}`, label: t(c.hi, c.en), value: c.detail || t('हाँ', 'Yes'), flag: true }));

  if (done) {
    return (
      <section className={`screen alert lvl-${ev.level}`}>
        <motion.div className="alert-hero" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }}>
          {ev.level === 'red' && <span className="pulse" aria-hidden />}
          <div className="alert-kicker">{t(<>{LEVEL[ev.level][0]} <span>{LEVEL[ev.level][1]}</span></>, LEVEL[ev.level][1])}</div>
          <h1 className="alert-title">{item.who}</h1>
          <div className="alert-sub">{t(CARE[item.type].hi, CARE[item.type].en)} · {t(house.family, house.family.replace(' ka ghar', "'s house"))}</div>
        </motion.div>
        {ev.reasons.length > 0 && (
          <div className="why">
            <h3>{t(<>क्यों? <span className="muted">What triggered this</span></>, 'What triggered this')}</h3>
            <ul>{ev.reasons.map((r, i) => <li key={i}><span className={`dot dot-${r.level}`} /><span>{t(<><b>{r.hi}</b><br /><span className="muted">{r.en}</span></>, <b>{r.en}</b>)}</span></li>)}</ul>
          </div>
        )}
        <div className="action"><p className="action-line">{t(ev.action.hi, ev.action.en)}</p></div>
        <Coach res={und.res} busy={und.busy} ai={ai} items={items} offLocal={false} onAddMore={() => setDone(false)} />
        <AiOpinion on={ai} kind={item.type === 'imm' ? 'child vaccine visit' : 'adult BP and sugar check'} notes={text} found={ev.reasons.map((r) => r.en).join('; ')} />
        <div className="alert-actions">
          {ev.level === 'red' && <a className="btn btn-danger" href="tel:108">{t('108 पर कॉल करें', 'Call 108')}</a>}
          <button className="btn btn-go" onClick={() => onSave(live, ev)}>{t('विज़िट सेव करें', 'Save visit')}</button>
          <button className="btn btn-quiet small" onClick={() => setDone(false)}>{t('और बोलिए', 'Add more')}</button>
        </div>
        <p className="disclaimer">{t('यह सहायता है, निदान नहीं।', 'Decision support only, not a diagnosis.')}</p>
      </section>
    );
  }

  return (
    <section className="screen visit">
      <header className="visit-head">
        <button className="back" onClick={() => { sp.stop(); onBack(); }} aria-label={t('वापस', 'Back')}>‹</button>
        <CareBadge type={item.type} size={44} />
        <div>
          <div className="visit-name">{item.who}</div>
          <div className="muted">{t(house.family, house.family.replace(' ka ghar', "'s house"))} · {item.due}</div>
        </div>
      </header>
      <p className="big-q">{t(PROMPT[item.type][0], PROMPT[item.type][1])}</p>
      <Transcript busy={sp.busy} live={sp.listening || playing} who={t('जो बोला गया', 'What was said')} text={text} interim={sp.interim} placeholder={t(item.type === 'imm' ? 'जैसे: "Penta-1 लग गया, बच्चा ठीक है"' : 'जैसे: "BP 150 बाय 96, शुगर 180"', item.type === 'imm' ? 'Like: "Penta-1 lag gaya, bachcha theek hai"' : 'Like: "BP 150 by 96, sugar 180"')} />
      <Covered items={items} />
      <div className="register is-compact">
        <div className="register-head"><span>{t('जाँच रजिस्टर', 'Visit register')}</span><span className="register-count">{findings.length ? t(`${findings.length} बातें दर्ज`, `${findings.length} recorded`) : t('बोलते ही यहाँ लिखा जाएगा', 'Findings appear here as you speak')}</span></div>
        <ol className="register-lines">
          <AnimatePresence initial={false}>
            {findings.map((f) => (
              <motion.li key={f.k} initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
                <span className="reg-label">{f.label}</span>
                <span className={`reg-ink ${f.flag ? 'is-flag' : ''}`}>{f.value}</span>
              </motion.li>
            ))}
          </AnimatePresence>
        </ol>
      </div>
      <footer className="dock">
        {showType && (
          <form className="typed" onSubmit={(e) => { e.preventDefault(); add(typed.trim()); setTyped(''); }}>
            <input autoFocus value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={t('यहाँ लिखिए', 'Type here')} aria-label="Type instead of speaking" />
          </form>
        )}
        <div className="dock-row">
          <div className="dock-side">
            <button className="chip-btn is-sample" onClick={playSample} disabled={playing || sp.listening || !!text}>{playing ? t('चल रहा है…', 'Playing…') : t('▶ नमूना', '▶ Sample')}</button>
            <button className={`chip-btn ${showType ? 'is-on' : ''}`} onClick={() => setShowType((v) => !v)} aria-pressed={showType}>⌨ {t('लिखें', 'Type')}</button>
          </div>
          <MicButton listening={sp.listening} level={sp.level} onClick={() => (sp.listening ? sp.stop() : sp.start((s) => add(s)))} label={t('बोलने के लिए दबाइए', 'Press to speak')} />
          <div className="dock-side is-end">
            <button className="btn btn-go small" onClick={check} disabled={!text}>{t('जाँचिए', 'Check')} ›</button>
          </div>
        </div>
        {sp.error && sp.error !== 'unsupported' && <p className="warn small">{t('माइक की समस्या', 'Microphone problem')}: {sp.error}</p>}
      </footer>
    </section>
  );
}
