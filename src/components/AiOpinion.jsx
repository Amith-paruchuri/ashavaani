import { useEffect, useState } from 'react';
import { useT } from '../lib/i18n.js';

// AI second opinion under the rules' result: extra concerns for the ASHA to check. It never changes the rules' level.
export default function AiOpinion({ on, kind, notes, found }) {
  const t = useT();
  const [state, setState] = useState({ busy: false, concerns: null, error: '' });
  useEffect(() => {
    if (!on || !notes?.trim()) return;
    let live = true;
    setState({ busy: true, concerns: null, error: '' });
    fetch(`${import.meta.env.BASE_URL}api/ai`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind, notes, found }) })
      .then(async (r) => { const j = await r.json(); if (!r.ok) throw new Error(j.error || r.status); return j; })
      .then((j) => live && setState({ busy: false, concerns: j.concerns || [], error: '' }))
      .catch((e) => live && setState({ busy: false, concerns: null, error: String(e.message || e) }));
    return () => { live = false; };
  }, [on, kind, notes, found]);
  if (!on || !notes?.trim()) return null;
  const { busy, concerns, error } = state;
  return (
    <div className="ai-op" aria-live="polite">
      <h3>{t('AI की दूसरी राय', 'AI second opinion')} <span className="muted small">Sarvam · {t('डॉक्टर से पुष्टि करें', 'check with the doctor')}</span></h3>
      {busy && <p className="muted small">{t('AI पढ़ रहा है…', 'AI is reading the visit…')}</p>}
      {error && <p className="muted small">{t('AI अभी उपलब्ध नहीं; ऊपर के नियम ही मानें।', 'AI is not available right now; go by the rules above.')}</p>}
      {concerns && !concerns.length && <p className="muted small">{t('AI को और कुछ नहीं मिला। ऊपर के नियम ही मानें।', 'AI found nothing to add. The rules above still decide.')}</p>}
      {concerns?.length > 0 && (
        <ul>{concerns.map((c, i) => (
          <li key={i}><span className={`dot dot-${c.level}`} /><span><b>{c.sign}</b>{c.why && <><br /><span className="muted">{c.why}</span></>}{c.ask && <><br /><span className="ai-ask">{t('पूछिए/जाँचिए', 'Ask or check')}: {c.ask}</span></>}</span></li>
        ))}</ul>
      )}
    </div>
  );
}
