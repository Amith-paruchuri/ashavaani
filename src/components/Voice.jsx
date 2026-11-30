import { motion, AnimatePresence } from 'framer-motion';
import { SYMPTOMS, SYMPTOM_BY_KEY, NEGATION } from '../lib/lexicon.js';
import { presentSymptoms, CLAUSE_SPLIT } from '../lib/extract.js';
import { useT } from '../lib/i18n.js';

// Big round mic. Rings expand with the live microphone level while listening.
export function MicButton({ listening, level = 0, onClick, label, disabled }) {
  const t = useT();
  const bars = Array.from({ length: 5 });
  return (
    <div className="mic-wrap">
      <button
        className={`mic ${listening ? 'is-on' : ''}`}
        onClick={onClick}
        disabled={disabled}
        aria-pressed={listening}
        aria-label={listening ? t('सुनना बंद करें', 'Stop listening') : label}
      >
        {listening && (
          <motion.span className="mic-ring" animate={{ scale: 1 + level * 0.9, opacity: 0.25 + level * 0.4 }} transition={{ duration: 0.12 }} />
        )}
        {listening ? (
          <span className="bars" aria-hidden>
            {bars.map((_, i) => (
              <motion.i key={i} animate={{ scaleY: 0.3 + Math.max(level, 0.15) * (0.6 + ((i * 37) % 5) / 6) }} transition={{ duration: 0.1 }} />
            ))}
          </span>
        ) : (
          <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden>
            <rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" />
            <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" />
          </svg>
        )}
      </button>
      <span className="mic-label">{listening ? t('सुन रहे हैं… रोकने के लिए दबाइए', 'Listening… press to stop') : label}</span>
    </div>
  );
}

const EXTRA = [
  /\d{2,3}\s*(?:\/|by|bye|बाय|बाई|upar|ऊपर|over|bata|बटा)\s*\d{2,3}/gi,
  /\d{2,3}\s*(?:kilo|kg|किलो)/gi,
  /(bp|बीपी)/gi,
];

// The clause around position i, using the same split as the extractor.
function clauseAt(text, i) {
  let start = 0;
  let end = text.length;
  for (const m of text.matchAll(new RegExp(CLAUSE_SPLIT.source, 'gi'))) {
    if (m.index + m[0].length <= i) start = m.index + m[0].length;
    else { end = m.index; break; }
  }
  return text.slice(start, end);
}

// Finds every danger word or vital in the transcript so it can be highlighted as it is spoken.
// A negated symptom ("khoon nahi aaya") is not highlighted, matching what goes into the record.
export function findHits(text) {
  const hits = [];
  for (const s of SYMPTOMS) {
    for (const m of text.matchAll(new RegExp(s.re.source, 'gi'))) {
      if (!m[0].trim()) continue;
      if (s.key !== 'reducedFetalMovement' && NEGATION.test(clauseAt(text, m.index))) continue;
      hits.push([m.index, m.index + m[0].length]);
    }
  }
  for (const re of EXTRA) {
    for (const m of text.matchAll(re)) if (m[0].trim()) hits.push([m.index, m.index + m[0].length]);
  }
  hits.sort((a, b) => a[0] - b[0]);
  const merged = [];
  for (const h of hits) {
    const last = merged[merged.length - 1];
    if (last && h[0] <= last[1]) last[1] = Math.max(last[1], h[1]);
    else merged.push([...h]);
  }
  return merged;
}

export function Transcript({ text, interim, who, placeholder, live, busy }) {
  const t = useT();
  const hits = findHits(text || '');
  const parts = [];
  let pos = 0;
  hits.forEach(([s, e], i) => {
    if (s > pos) parts.push(<span key={`t${i}`}>{text.slice(pos, s)}</span>);
    parts.push(
      <motion.mark key={`h${s}`} initial={{ backgroundColor: 'rgba(227,155,20,0)' }} animate={{ backgroundColor: 'rgba(227,155,20,0.28)' }} transition={{ duration: 0.5 }}>
        {text.slice(s, e)}
      </motion.mark>,
    );
    pos = e;
  });
  if (pos < (text || '').length) parts.push(<span key="end">{text.slice(pos)}</span>);
  return (
    <div className={`transcript ${live ? 'is-live' : ''}`} aria-live="polite">
      <div className="transcript-who">{live && <span className="live-dot" aria-hidden />}{who}{live && <span className="live-word"> · {t('सुन रहे हैं', 'listening')}</span>}{busy && <span className="busy-word"> · {t('लिख रहे हैं…', 'writing it down…')}</span>}</div>
      {text || interim ? (
        <p>
          {parts}
          {interim && <span className="interim"> {interim}</span>}
        </p>
      ) : (
        <p className="transcript-empty">{placeholder}</p>
      )}
    </div>
  );
}

// The register page. Each finding is "handwritten" onto a ruled line the moment it is recognised.
export function Register({ record, compact }) {
  const t = useT();
  const rows = [];
  if (record.systolic) rows.push({ id: `bp${record.systolic}${record.diastolic}`, label: 'BP', value: `${record.systolic}/${record.diastolic}`, flag: record.systolic >= 140 || record.diastolic >= 90 });
  if (record.sugar) rows.push({ id: `sg${record.sugar}`, label: t('शुगर (2 घंटे)', 'Sugar (2 h OGTT)'), value: `${record.sugar}`, flag: record.sugar >= 140 });
  if (record.weight) rows.push({ id: `wt${record.weight}`, label: t('वज़न', 'Weight'), value: `${record.weight} kg` });
  if (record.weeks) rows.push({ id: `wk${record.weeks}`, label: t('हफ़्ते', 'Weeks'), value: `${record.weeks}` });
  for (const s of presentSymptoms(record)) {
    const def = SYMPTOM_BY_KEY[s.key];
    const where = s.key === 'swelling' && s.sites?.length ? ` (${s.sites.map((x) => ({ face: 'चेहरा', hands: 'हाथ', feet: 'पैर' }[x])).join(', ')})` : '';
    const whereEn = s.key === 'swelling' && s.sites?.length ? ` (${s.sites.join(', ')})` : '';
    rows.push({ id: `s${s.key}${where}`, label: t(def.hi + where, def.en + whereEn), value: t(def.en, 'Yes'), flag: true, source: s.source });
  }
  // Every other complaint the AI heard (sleep, back pain, burning urine…), so nothing she says is dropped.
  for (const c of record.other || []) rows.push({ id: `o${c.en}`, label: t(c.hi, c.en), value: c.detail || t('हाँ', 'Yes'), flag: true, source: 'ai' });
  if (record.symptoms?.fetalMovementNormal) rows.push({ id: 'fm', label: t('बच्चे की हलचल', 'Baby movement'), value: 'Normal' });

  return (
    <div className={`register ${compact ? 'is-compact' : ''}`}>
      <div className="register-head">
        <span>{t('जाँच रजिस्टर', 'Visit register')}</span>
        <span className="register-count">{rows.length ? t(`${rows.length} बातें दर्ज`, `${rows.length} recorded`) : t('बोलते ही यहाँ लिखा जाएगा', 'Findings appear here as you speak')}</span>
      </div>
      <ol className="register-lines">
        <AnimatePresence initial={false}>
          {rows.map((r) => (
            <motion.li key={r.id} layout initial={{ opacity: 0, y: -14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ type: 'spring', stiffness: 380, damping: 28 }}>
              <span className="reg-label">{r.label}</span>
              <motion.span
                className={`reg-ink ${r.flag ? 'is-flag' : ''}`}
                initial={{ clipPath: 'inset(0 100% 0 0)' }}
                animate={{ clipPath: 'inset(0 0% 0 0)' }}
                transition={{ duration: 0.7, ease: [0.3, 0.7, 0.2, 1], delay: 0.15 }}
              >
                {r.value}
              </motion.span>
              {r.source && <span className={`reg-src src-${r.source}`}>{r.source === 'mahila' ? t('महिला', 'Woman') : r.source === 'ai' ? 'AI' : 'ASHA'}</span>}
            </motion.li>
          ))}
        </AnimatePresence>
        {Array.from({ length: Math.max(0, (compact ? 3 : 5) - rows.length) }).map((_, i) => <li key={`blank${i}`} className="is-blank" aria-hidden />)}
      </ol>
    </div>
  );
}

export function StatusDot({ level }) {
  return <span className={`dot dot-${level || 'none'}`} aria-label={level ? `status ${level}` : 'not visited'} />;
}
