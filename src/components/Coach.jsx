import { useEffect, useState } from 'react';
import { speak } from '../lib/speech.js';
import { looksOffTopic } from '../lib/coach.js';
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

// After she speaks: flags talk that is not about the visit and lists the next questions to ask.
// With the Sarvam key the AI writes the questions; without it the checklist does. Each question can be read aloud.
export function Coach({ kind, text, items, ai, onAddMore }) {
  const t = useT();
  const [res, setRes] = useState(null);
  const [state, setState] = useState(ai ? 'busy' : 'off');
  const missing = items.filter((i) => !i.done);
  const offLocal = looksOffTopic(text, items);

  useEffect(() => {
    if (!ai || !text) return undefined;
    let live = true;
    fetch(`${import.meta.env.BASE_URL}api/coach`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind, said: text, missing: missing.map((i) => i.en) }),
    }).then((r) => (r.ok ? r.json() : Promise.reject())).then((j) => { if (live) { setRes(j); setState('done'); } })
      .catch(() => { if (live) setState('error'); });
    return () => { live = false; };
  }, [ai, text]); // eslint-disable-line react-hooks/exhaustive-deps

  const questions = res?.questions?.length ? res.questions : missing.slice(0, 3).map((i) => ({ hi: i.ask[0], en: i.ask[1] }));
  const off = res?.offTopic || [];
  if (!questions.length && !off.length && !offLocal) return null;

  return (
    <div className="coach">
      <h3>{t('अगला क्या पूछें', 'What to ask next')} <small>{state === 'busy' ? t('AI सोच रहा है…', 'AI is thinking…') : state === 'done' ? 'AI · Sarvam' : t('चेकलिस्ट से', 'From the checklist')}</small></h3>
      {(offLocal || off.length > 0) && (
        <div className="coach-off">
          <b>⚑ {t('यह विज़िट की बात नहीं लगती', 'This does not sound like the visit')}</b>
          {off.map((o, i) => <span key={i}>“{o.quote}”{o.why && <small> · {o.why}</small>}</span>)}
          <span className="muted small">{t('महिला की सेहत के बारे में पूछिए:', 'Bring it back to her health with these questions:')}</span>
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
