import { speak } from '../lib/speech.js';
import { useT } from '../lib/i18n.js';

// Live "still to ask" checklist: ticks off each item as it is said.
export function Covered({ items }) {
  const t = useT();
  const left = items.filter((i) => !i.done).length;
  return (
    <div className="covered" aria-live="polite">
      <span className="covered-title">{left ? t(`अभी पूछना है (${left})`, `Still to ask (${left})`) : t('सब पूछ लिया ✓', 'All covered ✓')}</span>
      {items.map((i) => <span key={i.key} className={`covered-chip ${i.done ? 'is-done' : ''}`}>{i.done ? '✓ ' : ''}{t(i.hi, i.en)}</span>)}
    </div>
  );
}

// Flags talk that is not about health and lists the next questions to ask. res comes from the AI
// (useUnderstand); without it, the checklist supplies the questions. Each question can be read aloud.
export function Coach({ res, busy, ai, items, offLocal, onAddMore }) {
  const t = useT();
  const missing = items.filter((i) => !i.done);
  const questions = res?.questions?.length ? res.questions : missing.slice(0, 3).map((i) => ({ hi: i.ask[0], en: i.ask[1] }));
  const off = res?.offTopic || [];
  const showOff = ai && res ? off.length > 0 : offLocal;
  if (!questions.length && !showOff && !busy) return null;
  return (
    <div className="coach">
      <h3>{t('अगला क्या पूछें', 'What to ask next')} <small>{busy ? t('AI सोच रहा है…', 'AI is thinking…') : ai && res ? 'AI · Sarvam' : t('चेकलिस्ट से', 'From the checklist')}</small></h3>
      {showOff && (
        <div className="coach-off">
          <b>⚑ {t('यह सेहत की बात नहीं लगती', 'This part is not about her health')}</b>
          {off.map((o, i) => <span key={i}>“{o.quote}”{o.why && <small> · {o.why}</small>}</span>)}
        </div>
      )}
      <ol className="coach-qs">
        {questions.map((q, i) => (
          <li key={i}>
            <span>{t(q.hi, q.en)}{t(null, <small className="muted"> · {q.hi}</small>)}</span>
            <button type="button" className="coach-say" onClick={() => speak(q.hi)} aria-label={t('सुनाइए', 'Read it aloud in Hindi')}>🔊</button>
          </li>
        ))}
      </ol>
      {onAddMore && <button type="button" className="btn btn-quiet small" onClick={onAddMore}>＋ {t('पूछकर जवाब बोलिए', 'Ask, then speak the answer')}</button>}
    </div>
  );
}
