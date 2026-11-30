import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { HOUSES, PATIENTS } from '../lib/store.js';
import { CARE, CareBadge } from '../components/Icons.jsx';
import { useT } from '../lib/i18n.js';

// Each house is drawn as a little village house: the roof carries the care colour (split when a house needs
// two kinds of care), the walls and shape vary so the beat looks like a real village. Grey roof: nothing due.
const WALLS = ['#F4EBDD', '#BFE3EC', '#F6C9D0', '#F3D27A', '#D9A27A', '#C8E6C0', '#E6D3F0'];
const SHAPES = {
  gable: (r, w) => `<rect x="10" y="22" width="28" height="18" fill="${w}"/><polygon points="5,24 24,7 43,24" fill="${r}"/><rect x="21" y="29" width="7" height="11" class="d"/><rect x="13" y="27" width="5" height="5" class="w"/><rect x="31" y="27" width="5" height="5" class="w"/>`,
  flat: (r, w) => `<rect x="29" y="1" width="8" height="7" rx="1" class="w"/><rect x="9" y="17" width="30" height="23" fill="${w}"/><rect x="6" y="8" width="36" height="10" rx="2" fill="${r}"/><rect x="13" y="28" width="7" height="12" class="d"/><rect x="24" y="22" width="5" height="5" class="w"/><rect x="31" y="22" width="5" height="5" class="w"/>`,
  hut: (r, w) => `<rect x="12" y="23" width="24" height="17" rx="3" fill="${w}"/><path d="M5 27 Q24 -2 43 27 Z" fill="${r}"/><path d="M21 40v-6a3 3 0 0 1 6 0v6z" class="d"/>`,
  tall: (r, w) => `<rect x="13" y="11" width="22" height="29" fill="${w}"/><rect x="10" y="2" width="28" height="10" rx="2" fill="${r}"/><rect x="11" y="23" width="26" height="2.5" fill="${r}"/><rect x="16" y="14" width="5" height="5" class="w"/><rect x="27" y="14" width="5" height="5" class="w"/><rect x="16" y="29" width="5" height="5" class="w"/><rect x="27" y="31" width="6" height="9" class="d"/>`,
  shed: (r, w) => `<path d="M9 26 L39 17 V40 H9 Z" fill="${w}"/><polygon points="4,22 44,10 44,18 4,30" fill="${r}"/><rect x="28" y="29" width="7" height="11" class="d"/><rect x="13" y="29" width="6" height="5" class="w"/>`,
};
const SHAPE_KEYS = Object.keys(SHAPES);
function houseSvg(h, cols) {
  const n = Number(h.id.slice(1));
  const shape = SHAPES[SHAPE_KEYS[(n * 7) % SHAPE_KEYS.length]];
  const wall = WALLS[(n * 3) % WALLS.length];
  const id = `roof-${h.id}`;
  const grad = cols.length > 1
    ? `<defs><linearGradient id="${id}">${cols.map((c, i) => `<stop offset="${i / cols.length}" stop-color="${c}"/><stop offset="${(i + 1) / cols.length}" stop-color="${c}"/>`).join('')}</linearGradient></defs>`
    : '';
  const roof = cols.length > 1 ? `url(#${id})` : cols[0] || '#9A8F86';
  return `<svg viewBox="0 0 48 46" width="54" height="52" aria-hidden="true">${grad}<ellipse class="hut-ground" cx="24" cy="41.5" rx="17" ry="3.6"/><g class="hut-body">${shape(roof, wall)}</g></svg>`;
}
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
      // One colour per kind of care; a house needing two or three kinds gets a split roof.
      const cols = [...new Set(shown.map((c) => CARE[c.type].color))];
      const dots = shown.map((c) => `<i style="background:${CARE[c.type].color}"></i>`).join('');
      const icon = L.divIcon({
        className: 'pin-host', iconSize: [54, 62], iconAnchor: [27, 48],
        html: `<div class="hut ${lvl ? `lvl-${lvl}` : ''} ${sel === h.id ? 'is-sel' : ''} ${h.care.length ? '' : 'is-quiet'}">${houseSvg(h, cols)}</div><span class="pin-dots">${dots}</span>`,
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
