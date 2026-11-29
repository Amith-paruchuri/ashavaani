import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { HOUSES, PATIENTS } from '../lib/store.js';
import { CARE, CareBadge } from '../components/Icons.jsx';
import { useT } from '../lib/i18n.js';

const HOUSE_SVG = '<svg viewBox="0 0 24 24" width="18" height="18" fill="#fff" aria-hidden="true"><path d="M12 3l9 8h-3v9h-5v-6h-2v6H6v-9H3z"/></svg>';
export const LEVEL_TEXT = { red: ['आज रेफ़र', 'Refer today'], amber: ['2-3 दिन में जाँच', 'Recheck in 2-3 days'], green: ['ठीक', 'No danger sign'] };

// Beat map: every house on the ASHA's round, coloured by who needs care there. No map key needed.
// `top` floats over the map; `sheet` is the bottom panel when no house is selected.
export default function VillageMap({ visits, care = {}, onOpen, onOpenCare, top, sheet }) {
  const t = useT();
  const el = useRef(null);
  const map = useRef(null);
  const layer = useRef(null);
  const [show, setShow] = useState({ anc: true, imm: true, ncd: true });
  const [sel, setSel] = useState(null);
  const house = HOUSES.find((h) => h.id === sel);

  useEffect(() => {
    const m = L.map(el.current, { zoomControl: false, scrollWheelZoom: false }).fitBounds(HOUSES.map((h) => h.pos), el.current.clientWidth > 900
      ? { paddingTopLeft: [520, 60], paddingBottomRight: [80, 60] } // laptop: houses sit beside the floating card
      : { paddingTopLeft: [30, 130], paddingBottomRight: [30, 190] });
    // OpenStreetMap's own tiles: free and keyless. shortcut: fine for a demo's traffic, a real rollout needs its own tile server.
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(m);
    m.attributionControl.setPrefix(false);
    m.on('click', () => setSel(null));
    layer.current = L.layerGroup().addTo(m);
    map.current = m;
    return () => m.remove();
  }, []);

  useEffect(() => {
    const g = layer.current;
    g.clearLayers();
    for (const h of HOUSES) {
      const shown = h.care.filter((c) => show[c.type]);
      if (h.care.length && !shown.length) continue;
      // The pin's ring shows the most urgent result of any visit in the house.
      const lvls = h.care.map((c, i) => (c.type === 'anc' ? visits[c.patient]?.level : care[`${h.id}:${i}`]?.level)).filter(Boolean);
      const lvl = ['red', 'amber', 'green'].find((l) => lvls.includes(l));
      // One colour per kind of care; a house needing two or three kinds gets a split pin.
      const cols = [...new Set(shown.map((c) => CARE[c.type].color))];
      const main = !cols.length ? '#8a93b5' : cols.length === 1 ? cols[0] : `linear-gradient(90deg, ${cols.map((c, i) => `${c} ${(i * 100) / cols.length}% ${((i + 1) * 100) / cols.length}%`).join(', ')})`;
      const dots = shown.map((c) => `<i style="background:${CARE[c.type].color}"></i>`).join('');
      const icon = L.divIcon({
        className: 'pin-host', iconSize: [40, 48], iconAnchor: [20, 46],
        html: `<div class="pin ${lvl ? `lvl-${lvl}` : ''} ${sel === h.id ? 'is-sel' : ''}" style="--c:${main}">${HOUSE_SVG}</div><span class="pin-dots">${dots}</span>`,
      });
      L.marker(h.pos, { icon, title: h.family, keyboard: true })
        .on('click', (e) => { L.DomEvent.stopPropagation(e); setSel(h.id); })
        .addTo(g);
    }
  }, [show, visits, care, sel]);

  useEffect(() => { if (house) map.current.panTo(house.pos, { animate: true }); }, [house]);

  const count = (type) => HOUSES.filter((h) => h.care.some((c) => c.type === type)).length;

  return (
    <div className="beat">
      <div className="beat-map" ref={el} role="application" aria-label={t('घरों का नक्शा', 'Village map of households')} />

      <div className="beat-top">
        {top}
        <div className="beat-filters" role="group" aria-label={t('नक्शे पर दिखाएँ', 'Show on map')}>
          {Object.entries(CARE).map(([type, c]) => (
            <button key={type} className={`filter ${show[type] ? 'is-on' : ''}`} style={{ '--c': c.color, '--t': c.tint }} aria-pressed={show[type]} onClick={() => setShow((s) => ({ ...s, [type]: !s[type] }))}>
              <CareBadge type={type} size={22} />
              {t(c.hi, c.short)} <b>{count(type)}</b>
            </button>
          ))}
        </div>
      </div>

      <div className="map-zoom">
        <button onClick={() => map.current.zoomIn()} aria-label={t('पास से', 'Zoom in')}>+</button>
        <button onClick={() => map.current.zoomOut()} aria-label={t('दूर से', 'Zoom out')}>−</button>
      </div>

      <div className="map-sheet">
        <span className="sheet-grip" aria-hidden />
        <AnimatePresence mode="wait">
          {house ? (
            <motion.div key={house.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }}>
              <div className="house-head">
                <b>{t(house.family, house.family.replace(' ka ghar', "'s house"))}</b>
                <span className="house-acts">
                  <a className="house-route" href={`https://www.google.com/maps/dir/?api=1&destination=${house.pos.join(',')}`} target="_blank" rel="noreferrer">{t('रास्ता', 'Directions')} ↗</a>
                  <button className="house-x" onClick={() => setSel(null)} aria-label={t('बंद करें', 'Close')}>×</button>
                </span>
              </div>
              {house.care.length === 0 && <p className="muted small">{t('इस घर में अभी कोई देखभाल बाकी नहीं।', 'No care due in this house.')}</p>}
              <ul className="house-care">
                {house.care.map((c, i) => {
                  if (c.type === 'anc') {
                    const p = PATIENTS.find((x) => x.id === c.patient);
                    const v = visits[p.id];
                    return (
                      <li key={i}>
                        <CareBadge type="anc" />
                        <span className="hc-main"><b>{p.name}</b><span className="muted">{p.weeks} {t('हफ़्ते', 'weeks')} · {v ? <span className={`st-${v.level}`}>{t(...LEVEL_TEXT[v.level])}</span> : `${t('पिछला BP', 'last BP')} ${p.lastBP}`}</span></span>
                        <button className="btn btn-go small" onClick={() => onOpen(p.id)}>{v ? t('फिर से', 'Redo') : t('विज़िट', 'Visit')} ›</button>
                      </li>
                    );
                  }
                  const v = care[`${house.id}:${i}`];
                  return (
                    <li key={i}>
                      <CareBadge type={c.type} />
                      <span className="hc-main"><b>{c.who}</b><span className="muted">{v ? <span className={`st-${v.level}`}>{t(...LEVEL_TEXT[v.level])}</span> : c.due}</span></span>
                      <button className="btn btn-go small" onClick={() => onOpenCare(`${house.id}:${i}`)}>{v ? t('फिर से', 'Redo') : t('विज़िट', 'Visit')} ›</button>
                    </li>
                  );
                })}
              </ul>
            </motion.div>
          ) : (
            <motion.div key="default" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>{sheet}</motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
