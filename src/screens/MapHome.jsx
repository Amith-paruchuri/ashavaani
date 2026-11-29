import { PATIENTS, ASHA, HOUSES } from '../lib/store.js';
import { Logo } from '../components/Icons.jsx';
import VillageMap from './VillageMap.jsx';
import { useT } from '../lib/i18n.js';

// Home: the village map fills the screen, with the next visit in the bottom panel.
export default function MapHome({ visits, care, onOpen, onOpenCare, onDemo }) {
  const t = useT();
  const done = Object.keys(visits).length;
  const next = PATIENTS.find((p) => !visits[p.id]);
  const house = next && HOUSES.find((h) => h.care.some((c) => c.patient === next.id));

  const top = (
    <div className="map-bar">
      <Logo size={34} />
      <span className="map-bar-text">
        <b>{ASHA.village} · {HOUSES.length} {t('घर', 'houses')}</b>
        <span>{t(`नमस्ते, ${ASHA.name} जी`, `Hello, ${ASHA.name}`)}</span>
      </span>
      <span className="map-bar-count" aria-label={t(`${PATIENTS.length} में से ${done} विज़िट पूरी`, `${done} of ${PATIENTS.length} visits done`)}>{done}/{PATIENTS.length}</span>
    </div>
  );

  const sheet = next ? (
    <div className="next-visit">
      <span className="next-kicker">{t('अगली विज़िट', 'Next visit')}{house && ` · ${t(house.family, house.family.replace(' ka ghar', "'s house"))}`}</span>
      <b className="next-name">{next.name}</b>
      <span className="muted">{next.weeks} {t('हफ़्ते', 'weeks pregnant')} · {t('पिछला BP', 'last BP')} {next.lastBP}</span>
      <div className="next-acts">
        <button className="btn btn-go" onClick={() => onOpen(next.id)}>{t('विज़िट शुरू करें', 'Start visit')} ›</button>
        <button className="btn btn-quiet" onClick={onDemo}>▶ {t('डेमो देखिए', 'Watch the demo')}</button>
      </div>
      <span className="muted small center">{t('किसी भी घर पर दबाइए', 'Tap any house to see who needs care')}</span>
    </div>
  ) : (
    <div className="next-visit">
      <b className="next-name">{t('आज की सब विज़िट पूरी', 'All visits done for today')}</b>
      <span className="muted small">{t('किसी भी घर पर दबाइए', 'Tap any house to see who needs care')}</span>
      <button className="btn btn-quiet wide" onClick={onDemo}>▶ {t('डेमो देखिए', 'Watch the demo')}</button>
    </div>
  );

  return (
    <section className="screen maphome">
      <VillageMap visits={visits} care={care} onOpen={onOpen} onOpenCare={onOpenCare} top={top} sheet={sheet} />
    </section>
  );
}
