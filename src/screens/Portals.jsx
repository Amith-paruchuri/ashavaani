import { useState } from 'react';
import { ancRows, uwinRows, ncdRows } from '../lib/portals.js';
import { useT } from '../lib/i18n.js';
import { MINUTES_BY_HAND, MINUTES_BY_VOICE, PATIENTS, abhaOf } from '../lib/store.js';

const logo = (f) => `${import.meta.env.BASE_URL}logos/${f}`;

const visited = (rows) => rows.filter((r) => r.Status !== 'Not visited');

// One record laid out like a register form, so a judge can see exactly what goes in which field.
function FormPreview({ name, rows, t }) {
  const [i, setI] = useState(0);
  const row = rows[Math.min(i, rows.length - 1)];
  return (
    <div className="form-prev">
      <div className="form-prev-head">
        <b>{name}</b>
        <span>{t('फ़ॉर्म का नमूना, सरकारी फ़ॉर्म नहीं', 'Preview of its fields, not the official form')}</span>
      </div>
      <dl>
        {Object.entries(row).map(([k, v]) => (
          <div key={k} className={k === 'Risk level' ? `fp-risk fp-${String(v).toLowerCase()}` : ''}><dt>{k}</dt><dd>{v === '' ? '—' : v}</dd></div>
        ))}
      </dl>
      {rows.length > 1 && (
        <div className="form-prev-nav">
          <button className="btn btn-quiet small" disabled={i === 0} onClick={() => setI(i - 1)} aria-label={t('पिछला', 'Previous record')}>‹</button>
          <span className="muted small">{i + 1} / {rows.length}</span>
          <button className="btn btn-quiet small" disabled={i >= rows.length - 1} onClick={() => setI(i + 1)} aria-label={t('अगला', 'Next record')}>›</button>
        </div>
      )}
    </div>
  );
}

// The national portals, with the honest status of each. JANANI, U-WIN and the NCD portal have no public API for
// outside apps; they connect through state systems. ABDM has a public developer sandbox, so it is the open route.
export default function Portals({ visits, care }) {
  const t = useT();
  const [copied, setCopied] = useState('');
  const [open, setOpen] = useState('');
  const copy = async (id, rows) => {
    try { await navigator.clipboard.writeText(JSON.stringify(rows, null, 2)); setCopied(id); setTimeout(() => setCopied(''), 2000); } catch { /* clipboard blocked */ }
  };

  const NO_API = t('कोई सार्वजनिक API नहीं', 'No public API');
  const portals = [
    { id: 'janani', url: 'https://janani.mohfw.gov.in/', img: 'janani.png', name: 'JANANI', what: t('गर्भवती महिलाएँ और बच्चे (पहले RCH पोर्टल)', 'Pregnancy and child health records (formerly the RCH portal)'), rows: ancRows(visits), unit: t('विज़िट', 'pregnancy visits'), one: t('विज़िट', 'pregnancy visit'), status: NO_API },
    { id: 'uwin', url: 'https://uwin.mohfw.gov.in/', img: 'uwin.svg', name: 'U-WIN', what: t('बच्चों और गर्भवती महिलाओं का टीकाकरण', 'Vaccination of children and pregnant women'), rows: uwinRows(care), unit: t('बच्चे', 'children'), one: t('बच्चा', 'child'), status: NO_API },
    { id: 'ncd', url: 'https://ncd.mohfw.gov.in/', img: 'ncd.png', name: t('NCD पोर्टल', 'NCD portal'), what: t('BP और शुगर की जाँच और फ़ॉलो-अप', 'BP and diabetes screening and follow-up'), rows: ncdRows(care), unit: t('लोग', 'people'), one: t('व्यक्ति', 'person'), status: NO_API },
    { id: 'abdm', url: 'https://abdm.gov.in/', img: 'abdm.png', name: t('ABDM (आयुष्मान भारत डिजिटल मिशन)', 'ABDM (Ayushman Bharat Digital Mission)'), what: t('ABHA ID से जुड़े स्वास्थ्य रिकॉर्ड, महिला की सहमति से', 'Health records linked to her ABHA ID, shared with her consent'), status: t('सार्वजनिक डेवलपर सैंडबॉक्स: हमारा अगला कदम', 'Public developer sandbox: our next step'), open: true },
  ];

  // Today's work list: only records with a finished visit need entering.
  const todo = portals.filter((p) => p.rows).map((p) => ({ ...p, done: visited(p.rows) }));
  const total = todo.reduce((n, p) => n + p.done.length, 0);
  const refs = todo.reduce((n, p) => n + p.done.filter((r) => r['Risk level'] === 'RED').length, 0);

  const noAbha = PATIENTS.filter((p) => !abhaOf(p));

  return (
    <section className="screen portals">
      <h1 className="page-title">{t('सरकारी पोर्टल', 'Government portals')}</h1>
      <p className="muted">{t('ASHA का डेटा कहाँ जाना चाहिए, और आज की असली स्थिति', 'Where an ASHA’s data has to go, and the real status today')}</p>

      <div className="sync-card">
        <h2 className="list-title">{t('आज भरना है', 'To enter today')}</h2>
        {total === 0 ? (
          <p className="muted small">{t('आज अभी कोई विज़िट नहीं। विज़िट पूरी होते ही यहाँ दिखेगी।', 'No visits finished yet today. Each one shows up here as soon as it is saved.')}</p>
        ) : (<>
          <ul className="sync-list">
            {todo.map((p) => (
              <li key={p.id} className={p.done.length ? '' : 'is-none'}>
                <img src={logo(p.img)} alt="" /><b>{p.name}</b>
                <span>{p.done.length} {p.done.length === 1 ? p.one : p.unit}</span>
              </li>
            ))}
          </ul>
          <p className="sync-foot">
            {refs > 0 && <span className="st-red">{t(`${refs} रेफ़रल पर नज़र रखनी है`, `${refs} referral${refs > 1 ? 's' : ''} to follow up`)} · </span>}
            {t(`लगभग ${total * (MINUTES_BY_HAND - MINUTES_BY_VOICE)} मिनट लिखने की बचत (अनुमान)`, `about ${total * (MINUTES_BY_HAND - MINUTES_BY_VOICE)} minutes of writing saved (estimate)`)}
          </p>
        </>)}
        {noAbha.length > 0 && <p className="sync-abha">{t(`${noAbha.map((p) => p.hi).join(', ')}: ABHA नंबर अभी नहीं जुड़ा। उनकी विज़िट में जोड़िए।`, `${noAbha.map((p) => p.name).join(', ')}: no ABHA number linked yet. Add it in her visit.`)}</p>}
      </div>

      <ul className="portal-list">
        {portals.map((p) => (
          <li key={p.id} className="portal-card">
            <div className="portal-head">
              {p.img ? <img className="portal-logo" src={logo(p.img)} alt={`${p.name} logo`} /> : <span className="portal-badge" style={{ background: p.color }}>{p.badge}</span>}
              <div className="portal-name"><b>{p.name}</b><span className="muted">{p.what}</span>
                <a className="portal-link" href={p.url} target="_blank" rel="noreferrer">{p.url.replace(/^https:\/\/|\/$/g, '')} ↗</a></div>
            </div>
            <div className="portal-status">
              <span className={`pill ${p.open ? 'pill-open' : 'pill-closed'}`}>{p.status}</span>
              {!p.open && <span className="muted small">{t('आज: उसके फ़ॉर्मैट में डेटा तैयार · आगे: राज्य NHM के ज़रिए', 'Today: data ready in its format · Next: through the State NHM')}</span>}
            </div>
            {p.rows && (
              <div className="plugin-foot">
                <span className="muted small">{p.rows.length} {p.rows.length === 1 ? p.one : p.unit} {t('निर्यात के लिए तैयार', 'ready to export')}</span>
                <span className="plugin-acts">
                <button className="btn btn-quiet small" disabled={!p.rows.length} aria-expanded={open === p.id} onClick={() => setOpen(open === p.id ? '' : p.id)}>{open === p.id ? t('बंद', 'Hide') : t('देखिए', 'Preview')}</button>
                <button className="btn btn-quiet small" disabled={!p.rows.length} onClick={() => copy(p.id, p.rows)}>{copied === p.id ? t('कॉपी हो गया ✓', 'Copied ✓') : t('JSON कॉपी', 'Copy JSON')}</button>
                </span>
              </div>
            )}
            {p.rows && !p.rows.length && <span className="muted small">{t('विज़िट पूरी कीजिए, फिर यहाँ उसका फ़ॉर्म दिखेगा।', 'Finish a visit to preview its form here.')}</span>}
            {open === p.id && p.rows.length > 0 && <FormPreview name={p.name} rows={[...visited(p.rows), ...p.rows.filter((r) => r.Status === 'Not visited')]} t={t} />}
          </li>
        ))}
      </ul>

      <div className="portal-how">
        <h2 className="list-title">{t('जुड़ने का रास्ता', 'How AshaVaani connects')}</h2>
        <ol>
          <li><b>{t('आज', 'Today')}:</b> {t('हर विज़िट इन पोर्टलों के फ़ील्ड में तैयार रहती है।', 'every visit is prepared in each portal’s own fields, ready to export.')}</li>
          <li><b>{t('अगला', 'Next')}:</b> {t('ABDM सैंडबॉक्स में रजिस्टर होकर, महिला की सहमति से उसका रिकॉर्ड ABHA से जुड़ता है। U-WIN पहले से ABHA से जुड़ा है।', 'register in the ABDM sandbox as a health information provider, so her records link to her ABHA ID with her consent. U-WIN already links to ABHA.')}</li>
          <li><b>{t('फिर', 'Then')}:</b> {t('राज्य NHM के डेटा सिस्टम से सीधा जुड़ाव, जैसे तमिलनाडु ने PICME को U-WIN से जोड़ा।', 'a direct link through the State NHM’s data system, as Tamil Nadu linked its PICME system to U-WIN.')}</li>
        </ol>
        <p className="muted small">{t('तब तक ASHA अपने लॉगिन से सरकारी ऐप में खुद भरती है। AshaVaani कभी पोर्टल पासवर्ड नहीं रखता।', 'Until then the ASHA enters data in the official apps with her own login. AshaVaani never stores portal passwords.')}</p>
      </div>
      <p className="muted small">{t('AshaVaani इन पोर्टलों से जुड़ा या इनके द्वारा मान्य नहीं है। लोगो केवल पहचान के लिए दिखाए गए हैं।', 'AshaVaani is not affiliated with or endorsed by these portals. Logos are shown only to identify them.')}</p>
    </section>
  );
}
