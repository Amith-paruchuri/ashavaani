import { useT } from '../lib/i18n.js';

// BP and sugar across this pregnancy: past visits plus today's reading, against the danger lines.
// points: [{ wk, sys, dia, sugar }], oldest first. Pure SVG, no chart library.
export function readings(patient, saved) {
  const pts = [...(patient.history || [])];
  const r = saved?.record;
  if (r && (r.systolic || r.sugar)) pts.push({ wk: r.weeks || patient.weeks, sys: r.systolic, dia: r.diastolic, sugar: r.sugar, today: true });
  return pts;
}

function Chart({ pts, lines, series, yMin, yMax, unit, title }) {
  const W = 300, H = 120, L = 34, R = 10, T = 12, B = 22;
  const xs = pts.map((p) => p.wk);
  const x0 = Math.min(...xs), x1 = Math.max(...xs, x0 + 1);
  const X = (wk) => L + ((wk - x0) / (x1 - x0)) * (W - L - R);
  const Y = (v) => T + (1 - (v - yMin) / (yMax - yMin)) * (H - T - B);
  return (
    <figure className="trend">
      <figcaption>{title}</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${title}: ${series.map((s) => pts.filter((p) => p[s.key]).map((p) => `${s.label} ${p[s.key]} at week ${p.wk}`).join(', ')).join('; ')}`}>
        {lines.map((l) => (
          <g key={l.v}>
            <line x1={L} x2={W - R} y1={Y(l.v)} y2={Y(l.v)} stroke="#C42B2B" strokeWidth="1.2" strokeDasharray="4 4" />
            <text x={W - R} y={Y(l.v) - 4} textAnchor="end" fontSize="10" fill="#C42B2B" fontWeight="700">{l.label}</text>
          </g>
        ))}
        {[yMin, yMax].map((v) => <text key={v} x={L - 6} y={Y(v) + 4} textAnchor="end" fontSize="10" fill="#6B7394">{v}</text>)}
        {series.map((s) => {
          const ps = pts.filter((p) => p[s.key]);
          return (
            <g key={s.key}>
              <polyline points={ps.map((p) => `${X(p.wk)},${Y(p[s.key])}`).join(' ')} fill="none" stroke={s.color} strokeWidth="2.5" strokeLinejoin="round" />
              {ps.map((p, i) => <circle key={i} cx={X(p.wk)} cy={Y(p[s.key])} r={p.today ? 5 : 3.5} fill={p.today ? '#fff' : s.color} stroke={s.color} strokeWidth="2.5" />)}
            </g>
          );
        })}
        {pts.map((p, i) => <text key={i} x={X(p.wk)} y={H - 6} textAnchor="middle" fontSize="10" fill={p.today ? '#23317A' : '#6B7394'} fontWeight={p.today ? 800 : 400}>{p.today ? `${p.wk}w ●` : `${p.wk}w`}</text>)}
      </svg>
      <p className="trend-key">{series.map((s) => <span key={s.key}><i style={{ background: s.color }} />{s.label}</span>)}<span className="muted">{unit}</span></p>
    </figure>
  );
}

export default function TrendCharts({ patient, saved }) {
  const t = useT();
  const pts = readings(patient, saved);
  const bp = pts.filter((p) => p.sys);
  const sg = pts.filter((p) => p.sugar);
  if (bp.length < 2 && sg.length < 1) return null;
  return (
    <div className="trends">
      {bp.length >= 2 && (
        <Chart pts={bp} title={t('BP, इस गर्भावस्था में', 'BP across this pregnancy')} unit="mmHg" yMin={60} yMax={170}
          lines={[{ v: 140, label: '140' }, { v: 90, label: '90' }]}
          series={[{ key: 'sys', label: t('ऊपर का', 'Systolic'), color: '#23317A' }, { key: 'dia', label: t('नीचे का', 'Diastolic'), color: '#7B86C2' }]} />
      )}
      {sg.length >= 1 && (
        <Chart pts={sg} title={t('शुगर (OGTT, 2 घंटे)', 'Sugar (OGTT, 2 hours)')} unit="mg/dL" yMin={70} yMax={200}
          lines={[{ v: 140, label: t('140 GDM', '140 GDM') }]}
          series={[{ key: 'sugar', label: t('शुगर', 'Sugar'), color: '#E39B14' }]} />
      )}
    </div>
  );
}
