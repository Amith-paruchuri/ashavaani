import { useState } from 'react';
import { ancRows, uwinRows, ncdRows } from '../lib/portals.js';
import { CareBadge, Icon } from '../components/Icons.jsx';

// Plugins to national portals. Honest status: none of these portals has a public API for third-party apps,
// so AshaVaani prepares the data in each portal's shape and the State NHM integration does the submission.
export default function Portals({ visits, onBack }) {
  const [copied, setCopied] = useState('');
  const copy = async (id, rows) => {
    try { await navigator.clipboard.writeText(JSON.stringify(rows, null, 2)); setCopied(id); setTimeout(() => setCopied(''), 2000); } catch { /* clipboard blocked */ }
  };

  const plugins = [
    { id: 'janani', icon: <CareBadge type="anc" size={40} />, name: 'JANANI (ANC / RCH)', hi: 'गर्भवती महिलाओं की जाँच', rows: ancRows(visits), unit: 'ANC visits', status: 'ready' },
    { id: 'uwin', icon: <CareBadge type="imm" size={40} />, name: 'U-WIN', hi: 'बच्चों का टीकाकरण', rows: uwinRows(), unit: 'children due', status: 'ready' },
    { id: 'ncd', icon: <CareBadge type="ncd" size={40} />, name: 'NCD Portal', hi: 'BP और शुगर फ़ॉलो-अप', rows: ncdRows(), unit: 'follow-ups', status: 'ready' },
    { id: 'abdm', icon: <span className="care-badge" style={{ width: 40, height: 40, background: '#E8F5E9' }}><Icon name="plug" size={24} color="#2E7D4F" /></span>, name: 'ABDM / ABHA', hi: 'डिजिटल स्वास्थ्य रिकॉर्ड', status: 'next', note: 'Health Information Provider integration in the ABDM sandbox, with the woman’s consent.' },
  ];

  return (
    <section className="screen portals">
      <header className="visit-head">
        <button className="back" onClick={onBack} aria-label="वापस">‹</button>
        <div>
          <div className="visit-name">पोर्टल प्लगइन</div>
          <div className="muted">Plugins to national portals</div>
        </div>
      </header>

      <p className="notice">आवाज़ से भरा रिकॉर्ड हर पोर्टल के फ़ॉर्मैट में तैयार रहता है।<br /><span className="muted">These portals have no public API for outside apps. AshaVaani prepares each visit in the portal’s own fields; live submission is switched on through the State NHM integration.</span></p>

      <ul className="plugin-list">
        {plugins.map((p) => (
          <li key={p.id} className="plugin">
            <div className="plugin-head">
              {p.icon}
              <div className="plugin-name"><b>{p.name}</b><span className="muted">{p.hi}</span></div>
              <span className={`pill pill-${p.status}`}>{p.status === 'ready' ? 'फ़ॉर्मैट तैयार' : 'अगला चरण'}</span>
            </div>
            {p.rows ? (
              <div className="plugin-foot">
                <span className="muted small">{p.rows.length} {p.unit} ready to export</span>
                <button className="btn btn-quiet small" disabled={!p.rows.length} onClick={() => copy(p.id, p.rows)}>{copied === p.id ? 'कॉपी हो गया ✓' : 'JSON कॉपी'}</button>
              </div>
            ) : (
              <p className="muted small plugin-note">{p.note}</p>
            )}
          </li>
        ))}
      </ul>

      <div className="plugin voice-kbd">
        <div className="plugin-head">
          <span className="care-badge" style={{ width: 40, height: 40, background: '#FDF3DF' }}><Icon name="globe" size={24} color="#A96F00" /></span>
          <div className="plugin-name"><b>Voice keyboard mode</b><span className="muted">सरकारी ऐप में बोलकर भरिए</span></div>
          <span className="pill pill-next">अगला चरण</span>
        </div>
        <p className="muted small plugin-note">Until integration, the ASHA dictates into ANMOL, the NCD app or U-WIN herself and submits with her own login. AshaVaani never stores portal passwords.</p>
      </div>
    </section>
  );
}
