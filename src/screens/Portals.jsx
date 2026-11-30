import { useState } from 'react';
import { ancRows, uwinRows, ncdRows } from '../lib/portals.js';
import { useT } from '../lib/i18n.js';

const logo = (f) => `${import.meta.env.BASE_URL}logos/${f}`;

// The national portals, with the honest status of each. JANANI, U-WIN and the NCD portal have no public API for
// outside apps; they connect through state systems. ABDM has a public developer sandbox, so it is the open route.
export default function Portals({ visits, care }) {
  const t = useT();
  const [copied, setCopied] = useState('');
  const copy = async (id, rows) => {
    try { await navigator.clipboard.writeText(JSON.stringify(rows, null, 2)); setCopied(id); setTimeout(() => setCopied(''), 2000); } catch { /* clipboard blocked */ }
  };

  const NO_API = t('कोई सार्वजनिक API नहीं', 'No public API');
  const portals = [
    { id: 'janani', url: 'https://janani.mohfw.gov.in/', img: 'janani.png', name: 'JANANI', what: t('गर्भवती महिलाएँ और बच्चे (पहले RCH पोर्टल)', 'Pregnancy and child health records (formerly the RCH portal)'), rows: ancRows(visits), unit: t('विज़िट', 'pregnancy visits'), status: NO_API },
    { id: 'uwin', url: 'https://uwin.mohfw.gov.in/', img: 'uwin.svg', name: 'U-WIN', what: t('बच्चों और गर्भवती महिलाओं का टीकाकरण', 'Vaccination of children and pregnant women'), rows: uwinRows(care), unit: t('बच्चे', 'children'), status: NO_API },
    { id: 'ncd', url: 'https://ncd.mohfw.gov.in/', img: 'ncd.png', name: t('NCD पोर्टल', 'NCD portal'), what: t('BP और शुगर की जाँच और फ़ॉलो-अप', 'BP and diabetes screening and follow-up'), rows: ncdRows(care), unit: t('लोग', 'people'), status: NO_API },
    { id: 'abdm', url: 'https://abdm.gov.in/', img: 'abdm.png', name: t('ABDM (आयुष्मान भारत डिजिटल मिशन)', 'ABDM (Ayushman Bharat Digital Mission)'), what: t('ABHA ID से जुड़े स्वास्थ्य रिकॉर्ड, महिला की सहमति से', 'Health records linked to her ABHA ID, shared with her consent'), status: t('सार्वजनिक डेवलपर सैंडबॉक्स: हमारा अगला कदम', 'Public developer sandbox: our next step'), open: true },
  ];

  return (
    <section className="screen portals">
      <h1 className="page-title">{t('सरकारी पोर्टल', 'Government portals')}</h1>
      <p className="muted">{t('ASHA का डेटा कहाँ जाना चाहिए, और आज की असली स्थिति', 'Where an ASHA’s data has to go, and the real status today')}</p>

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
                <span className="muted small">{p.rows.length} {p.unit} {t('निर्यात के लिए तैयार', 'ready to export')}</span>
                <button className="btn btn-quiet small" disabled={!p.rows.length} onClick={() => copy(p.id, p.rows)}>{copied === p.id ? t('कॉपी हो गया ✓', 'Copied ✓') : t('JSON कॉपी', 'Copy JSON')}</button>
              </div>
            )}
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
