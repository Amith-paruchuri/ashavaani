import { motion } from 'framer-motion';
import { PATIENTS, ASHA } from '../lib/store.js';
import { StatusDot } from '../components/Voice.jsx';
import { Icon, CareBadge } from '../components/Icons.jsx';
import { speechSupported } from '../lib/speech.js';
import { LEVEL_TEXT } from './VillageMap.jsx';
import { useT } from '../lib/i18n.js';
import TrendCharts from '../components/TrendChart.jsx';

// Visits tab: today's antenatal visits as a list.
export default function Home({ visits, onOpen, onSummary }) {
  const t = useT();
  const done = Object.keys(visits).length;
  const next = PATIENTS.find((p) => !visits[p.id]);
  const today = new Date().toLocaleDateString(t('hi-IN', 'en-IN'), { weekday: 'long', day: 'numeric', month: 'long' });
  return (
    <section className="screen home">
      <header className="home-head">
        <h1 className="page-title">{t('आज की विज़िट', "Today's visits")}</h1>
        <div className="asha-line">
          <span>{t(`नमस्ते, ${ASHA.name} जी`, `Hello, ${ASHA.name}`)}</span>
          <span className="muted">{today}</span>
        </div>
        <div className="progress" aria-label={`${done} of ${PATIENTS.length} visits done`}>
          <div className="progress-track">
            <motion.div className="progress-fill" initial={false} animate={{ width: `${(done / PATIENTS.length) * 100}%` }} />
          </div>
          <span>{done}/{PATIENTS.length} {t('पूरी', 'done')}</span>
        </div>
      </header>

      {!speechSupported && <p className="notice">{t('आवाज़ के लिए इसे Chrome में खोलिए। तब तक "नमूना" से पूरा डेमो देख सकते हैं।', 'Open in Chrome for live Hindi voice. The Sample button works everywhere.')}</p>}

      <ul className="due-list">
        {PATIENTS.map((p) => {
          const v = visits[p.id];
          const isNext = p === next;
          return (
            <li key={p.id}>
              {isNext && <span className="next-tag">{t('अगली विज़िट', 'Next')}</span>}
              <button className={`due-card ${v ? `is-${v.level}` : ''} ${isNext ? 'is-next' : ''}`} onClick={() => onOpen(p.id)}>
                <span className="card-icon"><CareBadge type="anc" size={34} /><StatusDot level={v?.level} /></span>
                <span className="due-main">
                  <span className="due-name">{p.name}</span>
                  <span className="due-meta">{p.weeks} {t('हफ़्ते', 'weeks')} · {p.village}</span>
                </span>
                <span className="due-side">
                  {isNext ? (
                    <span className="due-go">{t('शुरू करें', 'Start')} ›<small>{t('पिछला BP', 'last BP')} {p.lastBP}</small></span>
                  ) : v ? (
                    <span className={`due-status st-${v.level}`}>{t(...LEVEL_TEXT[v.level])}</span>
                  ) : (
                    <span className="due-bp">{t('पिछला BP', 'last BP')} <b>{p.lastBP}</b></span>
                  )}
                </span>
              </button>
              <details className="due-trend">
                <summary>{t('BP और शुगर का ग्राफ़', 'BP and sugar trend')}</summary>
                <TrendCharts patient={p} saved={v} />
              </details>
            </li>
          );
        })}
      </ul>

      <button className="btn btn-quiet wide" onClick={onSummary}><Icon name="chart" size={18} color="#23317A" /> {t('आज का सारांश', "Today's summary")}</button>
    </section>
  );
}
