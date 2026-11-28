import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { HOUSES, PATIENTS } from '../lib/store.js';
import { CARE, CareBadge } from '../components/Icons.jsx';

const HOUSE_SVG = '<svg viewBox="0 0 24 24" width="18" height="18" fill="#fff" aria-hidden="true"><path d="M12 3l9 8h-3v9h-5v-6h-2v6H6v-9H3z"/></svg>';
const LEVEL_TEXT = { red: 'आज रेफ़र', amber: '2-3 दिन में जाँच', green: 'ठीक' };

// Beat map: every house on the ASHA's round, coloured by who needs care there. No map key needed.
export default function VillageMap({ visits, onOpen }) {
  const el = useRef(null);
  const map = useRef(null);
  const layer = useRef(null);
  const [show, setShow] = useState({ anc: true, imm: true, ncd: true });
  const [sel, setSel] = useState(null);
  const house = HOUSES.find((h) => h.id === sel);

  useEffect(() => {
    const m = L.map(el.current, { zoomControl: false, scrollWheelZoom: false }).fitBounds(HOUSES.map((h) => h.pos), { padding: [36, 36] });
    // OpenStreetMap's own tiles: free and keyless. shortcut: fine for a demo's traffic, a real rollout needs its own tile server.
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(m);
    L.control.zoom({ position: 'topright' }).addTo(m);
    m.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>');
    m.on('click', () => setSel(null));
    layer.current = L.layerGroup().addTo(m);
    map.current = m;
    return () => m.remove();
  }, []);

  useEffect(() => {
    const g = layer.current;
    g.clearLayers();
    for (const h of HOUSES) {
      const care = h.care.filter((c) => show[c.type]);
      if (h.care.length && !care.length) continue;
      const anc = h.care.find((c) => c.type === 'anc');
      const lvl = anc && visits[anc.patient]?.level;
      const main = care[0] ? CARE[care[0].type].color : '#8a93b5';
      const dots = care.map((c) => `<i style="background:${CARE[c.type].color}"></i>`).join('');
      const icon = L.divIcon({
        className: 'pin-host', iconSize: [40, 48], iconAnchor: [20, 46],
        html: `<div class="pin ${lvl ? `lvl-${lvl}` : ''} ${sel === h.id ? 'is-sel' : ''}" style="--c:${main}">${HOUSE_SVG}</div><span class="pin-dots">${dots}</span>`,
      });
      L.marker(h.pos, { icon, title: h.family, keyboard: true })
        .on('click', (e) => { L.DomEvent.stopPropagation(e); setSel(h.id); })
        .addTo(g);
    }
  }, [show, visits, sel]);

  useEffect(() => { if (house) map.current.panTo(house.pos, { animate: true }); }, [house]);

  const count = (type) => HOUSES.filter((h) => h.care.some((c) => c.type === type)).length;

  return (
    <div className="beat">
      <div className="beat-filters" role="group" aria-label="Show on map">
        {Object.entries(CARE).map(([type, c]) => (
          <button key={type} className={`filter ${show[type] ? 'is-on' : ''}`} style={{ '--c': c.color, '--t': c.tint }} aria-pressed={show[type]} onClick={() => setShow((s) => ({ ...s, [type]: !s[type] }))}>
            <CareBadge type={type} size={22} />
            {c.hi} <b>{count(type)}</b>
          </button>
        ))}
      </div>

      <div className="beat-map" ref={el} role="application" aria-label="Village map of households" />

      <AnimatePresence mode="wait">
        {house ? (
          <motion.div key={house.id} className="house-card" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }}>
            <div className="house-head">
              <b>{house.family}</b>
              <a className="house-route" href={`https://www.google.com/maps/dir/?api=1&destination=${house.pos.join(',')}`} target="_blank" rel="noreferrer">रास्ता ↗</a>
            </div>
            {house.care.length === 0 && <p className="muted small">इस घर में अभी कोई देखभाल बाकी नहीं। No care due.</p>}
            <ul className="house-care">
              {house.care.map((c, i) => {
                if (c.type === 'anc') {
                  const p = PATIENTS.find((x) => x.id === c.patient);
                  const v = visits[p.id];
                  return (
                    <li key={i}>
                      <CareBadge type="anc" />
                      <span className="hc-main"><b>{p.name}</b><span className="muted">{p.weeks} हफ़्ते · {v ? <span className={`st-${v.level}`}>{LEVEL_TEXT[v.level]}</span> : `पिछला BP ${p.lastBP}`}</span></span>
                      <button className="btn btn-go small" onClick={() => onOpen(p.id)}>{v ? 'फिर से' : 'विज़िट'} ›</button>
                    </li>
                  );
                }
                return (
                  <li key={i}>
                    <CareBadge type={c.type} />
                    <span className="hc-main"><b>{c.who}</b><span className="muted">{c.due}</span></span>
                    <span className="soon">अगला मॉड्यूल</span>
                  </li>
                );
              })}
            </ul>
          </motion.div>
        ) : (
          <p key="hint" className="beat-hint muted">घर पर दबाइए · Tap a house to see who needs care</p>
        )}
      </AnimatePresence>
    </div>
  );
}
