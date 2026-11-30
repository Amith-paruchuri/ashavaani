import { INDIA_STATES, INDIA_VIEW } from '../lib/indiaMap.js';
import { INDIA_MINI } from '../lib/indiaMini.js';

// India with the given states lit up. Borders follow the Survey of India (DataMeet data, CC BY 4.0).
// mini: the coarse outline for small icons. onPick: states become buttons (click or Enter).
export default function IndiaMap({ lit = [], picked, size = 120, label, mini, onPick }) {
  const on = new Set(lit);
  const shapes = mini ? INDIA_MINI : INDIA_STATES;
  return (
    <svg className={`india-map${mini ? ' india-mini' : ''}${onPick ? ' is-pickable' : ''}`} viewBox={INDIA_VIEW} width={size} role={onPick ? 'group' : 'img'} aria-label={label} aria-hidden={mini || undefined}>
      {Object.entries(shapes).map(([name, d]) => {
        const cls = [on.has(name) && 'is-lit', picked === name && 'is-picked'].filter(Boolean).join(' ');
        return onPick
          ? <path key={name} d={d} className={cls} tabIndex={0} role="button" aria-label={name} aria-pressed={picked === name}
              onClick={() => onPick(name)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(name); } }}><title>{name}</title></path>
          : <path key={name} d={d} className={cls}>{!mini && <title>{name}</title>}</path>;
      })}
    </svg>
  );
}
