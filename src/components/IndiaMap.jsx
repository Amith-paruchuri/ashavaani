import { INDIA_STATES, INDIA_VIEW } from '../lib/indiaMap.js';

// India with the given states lit up. Borders follow the Survey of India (DataMeet data, CC BY 4.0).
export default function IndiaMap({ lit = [], size = 120, label }) {
  const on = new Set(lit);
  return (
    <svg className="india-map" viewBox={INDIA_VIEW} width={size} role="img" aria-label={label}>
      {Object.entries(INDIA_STATES).map(([name, d]) => (
        <path key={name} d={d} className={on.has(name) ? 'is-lit' : ''}><title>{name}</title></path>
      ))}
    </svg>
  );
}
