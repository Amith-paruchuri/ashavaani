import { useState } from 'react';
import { motion } from 'framer-motion';
import { PATIENTS, ASHA, MINUTES_BY_HAND, MINUTES_BY_VOICE } from '../lib/store.js';
import { ancRows } from '../lib/portals.js';
import { useT } from '../lib/i18n.js';

// End-of-day view: what was done, what was caught, and the visits in register format.
export default function Summary({ visits, onReset }) {
  const t = useT();
  const list = Object.entries(visits).map(([id, v]) => ({ ...v, patient: PATIENTS.find((p) => p.id === id) }));
  const count = (lvl) => list.filter((v) => v.level === lvl).length;
  const saved = list.length * (MINUTES_BY_HAND - MINUTES_BY_VOICE);
  const [copied, setCopied] = useState(false);

  const rows = ancRows(visits);

  const copy = async () => {
    try { await navigator.clipboard.writeText(JSON.stringify(rows, null, 2)); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* clipboard blocked */ }
  };

  const stats = [
    { n: list.length, hi: 'विज़िट', en: 'visits' },
    { n: count('red'), hi: 'आज रेफ़र', en: 'referred today', cls: 'st-red' },
    { n: count('amber'), hi: 'दोबारा जाँच', en: 'rechecks', cls: 'st-amber' },
    { n: saved, hi: 'मिनट बचे', en: 'minutes of register writing saved' },
  ];

  return (
    <section className="screen summary">
      <h1 className="page-title">{t('आज का सारांश', "Today's summary")}</h1>
      <p className="muted">{ASHA.name} · {ASHA.village}, {ASHA.block}</p>

      <div className="stats">
        {stats.map((s, i) => (
          <motion.div key={s.en} className={`stat ${s.cls || ''}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}>
            <span className="stat-n">{s.n}</span>
            <span className="stat-t">{t(<>{s.hi}<br /><span className="muted">{s.en}</span></>, s.en)}</span>
          </motion.div>
        ))}
      </div>

      <h2 className="list-title">{t(<>रजिस्टर प्रारूप <span className="muted">Register format, ready for the ANC record</span></>, 'Register format, ready for the ANC record')}</h2>
      {rows.length ? (
        <div className="table-wrap">
          <table>
            <thead><tr>{Object.keys(rows[0]).map((k) => <th key={k}>{k}</th>)}</tr></thead>
            <tbody>{rows.map((r, i) => <tr key={i}>{Object.values(r).map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
          </table>
        </div>
      ) : (
        <p className="notice">{t('अभी कोई विज़िट सेव नहीं हुई। नक्शे से पहली विज़िट शुरू कीजिए।', 'No visits saved yet. Start one from the map.')}</p>
      )}
      <p className="muted small">Format preview of the fields used in government antenatal records. Direct portal submission needs a State NHM integration and is not done by this prototype.</p>

      <div className="row">
        <button className="btn btn-go" onClick={copy} disabled={!rows.length}>{copied ? t('कॉपी हो गया', 'Copied') : t('रिकॉर्ड कॉपी करें', 'Copy records')}</button>
        <button className="btn btn-quiet" onClick={onReset} disabled={!rows.length}>{t('डेमो रीसेट करें', 'Reset demo')}</button>
      </div>
    </section>
  );
}
