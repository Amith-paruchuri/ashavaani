import { useState } from 'react';
import { motion } from 'framer-motion';
import { PATIENTS, ASHA, MINUTES_BY_HAND, MINUTES_BY_VOICE } from '../lib/store.js';
import { presentSymptoms } from '../lib/extract.js';
import { SYMPTOM_BY_KEY } from '../lib/lexicon.js';

// End-of-day view: what was done, what was caught, and the visits in register format.
export default function Summary({ visits, onBack, onReset }) {
  const list = Object.entries(visits).map(([id, v]) => ({ ...v, patient: PATIENTS.find((p) => p.id === id) }));
  const count = (lvl) => list.filter((v) => v.level === lvl).length;
  const saved = list.length * (MINUTES_BY_HAND - MINUTES_BY_VOICE);
  const [copied, setCopied] = useState(false);

  // Register-format rows, shaped like the antenatal fields ASHAs and ANMs fill in today.
  const rows = list.map((v) => ({
    'Beneficiary': v.patient.name,
    'Village': v.patient.village,
    'Visit date': new Date(v.at).toLocaleDateString('en-IN'),
    'Weeks of pregnancy': v.record.weeks || v.patient.weeks,
    'BP (mmHg)': v.record.systolic ? `${v.record.systolic}/${v.record.diastolic}` : '',
    'Weight (kg)': v.record.weight || '',
    'Danger signs': presentSymptoms(v.record).map((s) => SYMPTOM_BY_KEY[s.key].en).join('; '),
    'Risk level': v.level.toUpperCase(),
    'Referred': v.level === 'red' ? 'Yes, FRU' : 'No',
  }));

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
      <header className="visit-head">
        <button className="back" onClick={onBack} aria-label="वापस">‹</button>
        <div>
          <div className="visit-name">आज का सारांश</div>
          <div className="muted">{ASHA.name} · {ASHA.village}, {ASHA.block}</div>
        </div>
      </header>

      <div className="stats">
        {stats.map((s, i) => (
          <motion.div key={s.en} className={`stat ${s.cls || ''}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}>
            <span className="stat-n">{s.n}</span>
            <span className="stat-t">{s.hi}<br /><span className="muted">{s.en}</span></span>
          </motion.div>
        ))}
      </div>

      <h2 className="list-title">रजिस्टर प्रारूप <span className="muted">Register format, ready for the ANC record</span></h2>
      {rows.length ? (
        <div className="table-wrap">
          <table>
            <thead><tr>{Object.keys(rows[0]).map((k) => <th key={k}>{k}</th>)}</tr></thead>
            <tbody>{rows.map((r, i) => <tr key={i}>{Object.values(r).map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
          </table>
        </div>
      ) : (
        <p className="notice">अभी कोई विज़िट सेव नहीं हुई। किसी महिला के नाम पर दबाकर पहली विज़िट शुरू कीजिए।<br /><span className="muted">No visits saved yet. Open a visit from the home screen.</span></p>
      )}
      <p className="muted small">Format preview of the fields used in government antenatal records. Direct portal submission needs a State NHM integration and is not done by this prototype.</p>

      <div className="row">
        <button className="btn btn-go" onClick={copy} disabled={!rows.length}>{copied ? 'कॉपी हो गया' : 'रिकॉर्ड कॉपी करें'}</button>
        <button className="btn btn-quiet" onClick={onReset} disabled={!rows.length}>डेमो रीसेट करें</button>
      </div>
    </section>
  );
}
