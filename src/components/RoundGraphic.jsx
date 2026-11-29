import { useEffect, useRef } from 'react';
import { useT } from '../lib/i18n.js';

// "The ASHA's round": she walks her lanes, each house lights up in the colour of the care it needs,
// one turns red, and a route races to the hospital. Every frame is a pure function of time; clicking a step jumps the clock.
const NS = 'http://www.w3.org/2000/svg';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const u = (t, a, b) => clamp((t - a) / (b - a));
const ease = (x) => 1 - Math.pow(1 - x, 3);
const spring = (x) => (x <= 0 ? 0 : 1 - Math.exp(-7 * x) * Math.cos(9 * x));
const el = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent?.appendChild(e); return e; };
const chipEl = (stage, text, bg, big) => { const c = document.createElement('div'); c.className = `rg-chip${big ? ' big' : ''}`; c.textContent = text; c.style.background = bg; stage.appendChild(c); return c; };

const W = 1024, H = 360;
const ROUTE = 'M 40 300 L 230 300 Q 270 300 275 260 L 290 110 Q 295 70 335 70 L 560 70 Q 600 70 605 110 L 620 255 Q 625 290 665 290 L 760 290';
const REFER = 'M 760 290 L 820 290 Q 850 290 852 255 L 860 120 Q 862 92 890 92 L 930 92';

export default function RoundGraphic() {
  const t = useT();
  const stageRef = useRef(null);
  const stepsRef = useRef(null);
  const clock = useRef({ t0: 0, jump: null });
  const labels = useRef({});
  labels.current = {
    houses: [t('बच्चा · टीके बाकी', 'Child · vaccines due'), t('मीना · 36 हफ़्ते', 'Meena · 36 weeks'), t('राम प्यारी · BP जाँच', 'Ram Pyari · BP check'), t('रोहन · Penta-2', 'Rohan · Penta-2'), t('सुनीता · 34 हफ़्ते', 'Sunita · 34 weeks')],
    danger: t('⚠ संभावित प्रीएक्लेम्पसिया · आज रेफ़र', '⚠ Possible preeclampsia · refer today'),
    hosp: t('अस्पताल', 'Hospital'), sent: t('अस्पताल · रेफ़रल भेजा', 'Hospital · referral sent'),
  };

  useEffect(() => {
    const stage = stageRef.current;
    stage.innerHTML = '';
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'xMidYMid slice', class: 'rg-svg', role: 'img', 'aria-label': 'An ASHA walks her village round; houses light up by the care they need; one shows a danger sign and is referred to hospital.' }, stage);
    el('rect', { width: W, height: H, fill: '#EEF2E6' }, svg);
    [[30, 30, 170, 110], [420, 200, 150, 120], [740, 30, 130, 90], [600, 250, 120, 90]].forEach(([x, y, w, h]) => el('rect', { x, y, width: w, height: h, rx: 14, fill: '#DCE8CC' }, svg));
    el('path', { d: 'M -20 170 C 120 150, 200 200, 330 185 S 520 140, 620 170 S 820 210, 1050 180', stroke: '#A9D0EC', 'stroke-width': 18, fill: 'none', 'stroke-linecap': 'round' }, svg);
    el('ellipse', { cx: 905, cy: 290, rx: 46, ry: 24, fill: '#A9D0EC' }, svg);
    const lane = { stroke: '#FFFFFF', fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
    ['M 230 300 L 230 360', 'M 335 70 L 335 0', 'M 450 70 L 450 200 L 560 200', 'M 605 110 L 760 110 L 760 290', 'M 0 200 L 280 200'].forEach((d) => el('path', { d, ...lane, 'stroke-width': 10 }, svg));
    const road = el('path', { d: ROUTE, ...lane, 'stroke-width': 16 }, svg);
    el('path', { d: REFER, ...lane, 'stroke-width': 16 }, svg);
    const trail = el('path', { d: ROUTE, ...lane, stroke: '#23317A', 'stroke-opacity': 0.22, 'stroke-width': 6 }, svg);
    const refer = el('path', { d: REFER, ...lane, stroke: '#C42B2B', 'stroke-width': 7, 'stroke-dasharray': '14 12' }, svg);
    const LEN = road.getTotalLength(), RLEN = refer.getTotalLength();
    [[120, 270], [160, 330], [255, 330], [310, 140], [395, 40], [500, 100], [520, 40], [650, 135], [690, 320], [560, 170], [80, 230], [720, 230], [800, 330], [980, 140]]
      .forEach(([x, y]) => el('rect', { x: x - 10, y: y - 8, width: 20, height: 16, rx: 3, fill: '#E2D6C3', stroke: '#C9B79C', 'stroke-width': 1.5 }, svg));

    const hosp = el('g', { transform: 'translate(955 92)' }, svg);
    const hHalo = el('circle', { r: 34, fill: '#C42B2B', opacity: 0 }, hosp);
    el('rect', { x: -26, y: -26, width: 52, height: 52, rx: 12, fill: '#FFFFFF', stroke: '#C42B2B', 'stroke-width': 3 }, hosp);
    el('path', { d: 'M -5 -15 h10 v10 h10 v10 h-10 v10 h-10 v-10 h-10 v-10 h10 z', fill: '#C42B2B' }, hosp);
    const hLabel = chipEl(stage, '', '#1B2559');

    const HOUSES = [
      { x: 175, y: 268, c: '#0277BD' }, { x: 262, y: 175, c: '#D81B60' }, { x: 440, y: 40, c: '#6A1B9A' },
      { x: 645, y: 210, c: '#0277BD' }, { x: 712, y: 262, c: '#D81B60', danger: true },
    ];
    HOUSES.forEach((h, i) => {
      let best = 0, bd = 1e9;
      for (let s = 0; s <= LEN; s += 2) { const p = road.getPointAtLength(s); const d = (p.x - h.x) ** 2 + (p.y - h.y) ** 2; if (d < bd) { bd = d; best = s; } }
      h.s = best;
      h.g = el('g', { transform: `translate(${h.x} ${h.y})` }, svg);
      h.halo = el('circle', { r: 26, fill: h.c, opacity: 0 }, h.g);
      h.body = el('path', { d: 'M -15 0 L 0 -14 L 15 0 L 15 15 L -15 15 Z', fill: h.c, stroke: '#fff', 'stroke-width': 3, 'stroke-linejoin': 'round' }, h.g);
      h.chip = chipEl(stage, '', h.c);
      h.i = i;
    });
    const asha = el('g', {}, svg);
    const aHalo = el('circle', { r: 18, fill: '#23317A', opacity: 0.18 }, asha);
    el('circle', { r: 9, fill: '#23317A', stroke: '#fff', 'stroke-width': 3 }, asha);
    const aLabel = chipEl(stage, 'ASHA', '#23317A');
    const danger = chipEl(stage, '', '#C42B2B', true);

    const SPEED = 330, DWELL = 0.75, START = 0.4;
    const stops = []; let tt = START, s = 0;
    HOUSES.forEach((h) => { const travel = (h.s - s) / SPEED; stops.push({ h, arrive: tt + travel, from: s, t0: tt }); tt += travel + (h.danger ? 0 : DWELL); s = h.s; });
    const tDanger = stops[4].arrive, tRefer = tDanger + 1.3, tReferEnd = tRefer + 1.5, DUR = tReferEnd + 2.4;
    clock.current.marks = [0.4, stops[0].arrive, tDanger + 0.5];

    // The stage scales with its box; chips are placed in SVG units, converted to pixels.
    const place = (c, x, y, op, dy = 0) => {
      const r = stage.getBoundingClientRect(), k = Math.max(r.width / W, r.height / H);
      const ox = (r.width - W * k) / 2, oy = (r.height - H * k) / 2;
      Object.assign(c.style, { left: `${ox + x * k}px`, top: `${oy + y * k + dy}px`, opacity: op });
    };

    const seek = (T) => {
      const L = labels.current;
      let pos = 0;
      for (const st of stops) if (T >= st.t0) pos = T >= st.arrive ? st.h.s : st.from + (st.h.s - st.from) * clamp((T - st.t0) / (st.arrive - st.t0));
      const p = road.getPointAtLength(pos), fade = 1 - u(T, DUR - 0.5, DUR), on = u(T, 0, 0.3);
      asha.setAttribute('transform', `translate(${p.x} ${p.y})`); asha.setAttribute('opacity', fade * on);
      aHalo.setAttribute('r', 16 + 4 * Math.sin(T * 6));
      place(aLabel, p.x, p.y - 14, fade * on * (1 - u(T, tDanger, tDanger + 0.3)));
      trail.setAttribute('stroke-dasharray', `${pos} ${LEN}`);
      stops.forEach((st) => {
        const k = T - st.arrive, h = st.h, lit = k >= 0, pulse = lit ? Math.max(0, 1 - k / 0.9) : 0;
        h.halo.setAttribute('opacity', (lit ? 0.18 : 0) + pulse * 0.35);
        h.halo.setAttribute('r', 24 + pulse * 14);
        h.body.setAttribute('fill', h.danger && k > 0.5 ? '#C42B2B' : h.c);
        h.g.setAttribute('transform', `translate(${h.x} ${h.y}) scale(${lit ? 1 + 0.25 * Math.max(0, 1 - k * 2) : 1})`);
        const shown = lit && (h.danger ? k < 0.5 : k < DWELL + 0.6), ck = spring(k * 1.6);
        h.chip.textContent = L.houses[h.i];
        place(h.chip, h.x, h.y - 24, shown ? clamp(ck * 2) * fade : 0, (1 - clamp(ck)) * 10);
      });
      const dk = T - (tDanger + 0.5);
      danger.textContent = L.danger;
      place(danger, 640, 222, dk > 0 ? clamp(dk * 4) * fade : 0, (1 - clamp(spring(dk * 1.4))) * 12);
      const rk = ease(u(T, tRefer, tReferEnd));
      refer.setAttribute('stroke-dasharray', rk >= 1 ? '14 12' : `${rk * RLEN} ${RLEN}`);
      refer.setAttribute('stroke-dashoffset', rk >= 1 ? -(T - tReferEnd) * 40 : 0);
      refer.setAttribute('opacity', (T > tRefer ? 1 : 0) * fade);
      const hk = T - tReferEnd;
      hHalo.setAttribute('opacity', hk > 0 ? (0.25 + 0.2 * Math.sin(hk * 7)) * fade : 0);
      hLabel.textContent = hk > 0 ? L.sent : L.hosp;
      hLabel.style.background = hk > 0 ? '#C42B2B' : '#1B2559';
      place(hLabel, 955, 150, 1, 0);
      hLabel.style.transform = 'translate(-88%, 0)'; // right-aligned under the hospital so it never runs off the edge
      return T < stops[0].arrive ? 0 : T < tDanger + 0.5 ? 1 : 2;
    };

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    clock.current.t0 = performance.now();
    let raf = 0;
    const frame = () => {
      // With reduced motion, show the finished story (danger caught, referral sent) and stand still.
      const T = reduce ? tReferEnd + 0.5 : ((performance.now() - clock.current.t0) / 1000) % DUR;
      const active = seek(T);
      stepsRef.current?.querySelectorAll('.rg-step').forEach((b, i) => b.classList.toggle('is-on', i === active));
      if (!reduce) raf = requestAnimationFrame(frame);
    };
    frame();
    return () => cancelAnimationFrame(raf);
  }, []);

  const jump = (i) => { clock.current.t0 = performance.now() - (clock.current.marks?.[i] || 0) * 1000; };
  const steps = [t('अपने गाँव का चक्कर', 'She walks her round'), t('हर घर, हर ज़रूरत', 'Every house, every need'), t('खतरा पकड़ा, अस्पताल भेजा', 'Danger caught, sent to hospital')];

  return (
    <div className="rg">
      <div className="rg-stage" ref={stageRef} />
      <div className="rg-steps" ref={stepsRef}>
        {steps.map((s, i) => (
          <button key={i} type="button" className="rg-step" onClick={() => jump(i)}>
            <i>{i + 1}</i><span><small>{t('चरण', 'STEP')} {i + 1}</small><b>{s}</b></span>
          </button>
        ))}
      </div>
      <div className="rg-foot"><span>{t('किसी चरण पर दबाकर दोबारा देखिए। गाँव और परिवार नमूना हैं।', 'Tap a step to replay it. The village and families are a sample.')}</span><button type="button" onClick={() => jump(0)}>↻ {t('फिर से', 'Play again')}</button></div>
    </div>
  );
}
