// Small coloured icon set. Each care type has one colour used everywhere: cards, map pins, legend.
export const CARE = {
  anc: { color: '#D81B60', tint: '#FCE4EC', hi: 'गर्भवती', short: 'Pregnant', en: 'Pregnant woman' },
  imm: { color: '#0277BD', tint: '#E1F5FE', hi: 'टीकाकरण', short: 'Vaccines', en: 'Child vaccines' },
  ncd: { color: '#6A1B9A', tint: '#F3E5F5', hi: 'BP / शुगर', short: 'BP / sugar', en: 'BP and sugar check' },
};

const P = {
  anc: <><circle cx="12" cy="5" r="2.6" /><path d="M9.5 9.2c-1.4.7-2 2.3-1.6 3.8l.8 3h1.2V21h4v-3.3c2.3-.6 3.6-2.7 3-4.9-.5-1.9-2.4-3-4.3-2.6-.6-.6-1.6-1.4-3.1-1z" /></>,
  imm: <><path d="M17.6 3.3l3.1 3.1-1.4 1.4-.7-.7-1.4 1.4 1.4 1.4-1.4 1.4-1-1-6.4 6.4-2.8.7-2.3 2.3-1.4-1.4 2.3-2.3.7-2.8 6.4-6.4-1-1 1.4-1.4 1.4 1.4 1.4-1.4-.7-.7z" /></>,
  ncd: <><path d="M12 21s-7.5-4.6-9.3-9.3C1.5 8.4 3.6 5 7 5c2 0 3.3 1.1 5 3 1.7-1.9 3-3 5-3 3.4 0 5.5 3.4 4.3 6.7C19.5 16.4 12 21 12 21z" /><path d="M5 12h3l1.5-2.5L12 14l1.5-2H19" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></>,
  map: <path d="M9 4L3 6.5v13.5l6-2.5 6 2.5 6-2.5V4l-6 2.5L9 4zm0 2.2l6 2.5v11l-6-2.5v-11z" />,
  list: <path d="M4 6h2v2H4zm4 0h12v2H8zM4 11h2v2H4zm4 0h12v2H8zM4 16h2v2H4zm4 0h12v2H8z" />,
  plug: <path d="M8 3h2v4h4V3h2v4h1a1 1 0 011 1v3a6 6 0 01-5 5.9V21h-2v-4.1A6 6 0 016 11V8a1 1 0 011-1h1V3z" />,
  globe: <path d="M12 2a10 10 0 100 20 10 10 0 000-20zm6.9 9h-3a15.6 15.6 0 00-1.3-5.6A8 8 0 0118.9 11zM12 4c.9 1.2 1.8 3.6 1.9 7h-3.8c.1-3.4 1-5.8 1.9-7zM9.4 5.4A15.6 15.6 0 008.1 11h-3a8 8 0 014.3-5.6zM5.1 13h3a15.6 15.6 0 001.3 5.6A8 8 0 015.1 13zM12 20c-.9-1.2-1.8-3.6-1.9-7h3.8c-.1 3.4-1 5.8-1.9 7zm2.6-1.4a15.6 15.6 0 001.3-5.6h3a8 8 0 01-4.3 5.6z" />,
  logout: <path d="M10 4H5v16h5v-2H7V6h3V4zm5.6 3.6L14.2 9l2 2H9v2h7.2l-2 2 1.4 1.4L20 12l-4.4-4.4z" />,
  gear: <path d="M19.4 13a7.6 7.6 0 000-2l2-1.6-2-3.4-2.4 1a7.4 7.4 0 00-1.7-1L15 3.5h-4l-.4 2.5a7.4 7.4 0 00-1.7 1l-2.4-1-2 3.4L6.6 11a7.6 7.6 0 000 2l-2.1 1.6 2 3.4 2.4-1c.5.4 1.1.7 1.7 1l.4 2.5h4l.4-2.5c.6-.3 1.2-.6 1.7-1l2.4 1 2-3.4-2.1-1.6zM13 15.5a3.5 3.5 0 110-7 3.5 3.5 0 010 7z" transform="translate(-1 0)" />,
  mic: <path d="M12 14a3 3 0 003-3V5a3 3 0 00-6 0v6a3 3 0 003 3zm5-3a5 5 0 01-10 0H5a7 7 0 006 6.9V21h2v-3.1A7 7 0 0019 11h-2z" />,
  chart: <path d="M4 20V10h3v10H4zm6.5 0V4h3v16h-3zM17 20v-7h3v7h-3z" />,
};

export function Icon({ name, size = 20, color = 'currentColor', title }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill={color} aria-hidden={!title} role={title ? 'img' : undefined}>
      {title && <title>{title}</title>}
      {P[name]}
    </svg>
  );
}

// A care-type icon inside its tinted circle.
export function CareBadge({ type, size = 30 }) {
  const c = CARE[type];
  return (
    <span className="care-badge" style={{ width: size, height: size, background: c.tint }} title={c.en}>
      <Icon name={type} size={size * 0.62} color={c.color} />
    </span>
  );
}

// AshaVaani app mark: आ, the first letter of आशा, speaking. Sari pink with a marigold voice arc.
export function Logo({ size = 40 }) {
  return (
    <svg viewBox="0 0 120 120" width={size} height={size} role="img" aria-label="AshaVaani">
      <rect width="120" height="120" rx="28" fill="#C2185B" />
      <text x="52" y="86" textAnchor="middle" fontSize="70" fontWeight="800" fill="#FFF8EE" fontFamily="Mukta, 'Noto Sans Devanagari', sans-serif">आ</text>
      <path d="M88 46 q8 14 0 28" stroke="#F2B544" strokeWidth="7" fill="none" strokeLinecap="round" />
      <path d="M99 38 q13 22 0 44" stroke="#F2B544" strokeWidth="6" fill="none" strokeLinecap="round" opacity="0.7" />
    </svg>
  );
}

// Multicoloured icons for the main tabs. `on` brightens them for the active tab.
export function TabIcon({ name, size = 30 }) {
  const art = {
    map: <>
      <path d="M3 7l7-3 8 3 7-3v17l-7 3-8-3-7 3z" fill="#DCEFD8" />
      <path d="M10 4v17M18 7v17" stroke="#7FB77E" strokeWidth="1.6" />
      <path d="M3 15c4-2 6 2 10 0s6-3 12-1" stroke="#7CC0E8" strokeWidth="2" fill="none" />
      <path d="M17 3.5a4 4 0 014 4c0 3-4 7-4 7s-4-4-4-7a4 4 0 014-4z" fill="#E53935" />
      <circle cx="17" cy="7.5" r="1.5" fill="#fff" />
    </>,
    list: <>
      <rect x="5" y="4" width="18" height="21" rx="3" fill="#E3E8FF" />
      <rect x="9" y="2.5" width="10" height="4" rx="1.5" fill="#23317A" />
      <circle cx="9.5" cy="12" r="1.8" fill="#D81B60" /><rect x="13" y="11" width="7" height="2" rx="1" fill="#8C97C9" />
      <circle cx="9.5" cy="17" r="1.8" fill="#0277BD" /><rect x="13" y="16" width="7" height="2" rx="1" fill="#8C97C9" />
      <circle cx="9.5" cy="22" r="1.8" fill="#6A1B9A" /><rect x="13" y="21" width="5" height="2" rx="1" fill="#8C97C9" />
    </>,
    plug: <>
      <rect x="3" y="8" width="11" height="12" rx="3" fill="#FFE2B0" />
      <rect x="14" y="8" width="11" height="12" rx="3" fill="#CFE3FF" />
      <path d="M6 12h5M6 16h5" stroke="#E39B14" strokeWidth="2" strokeLinecap="round" />
      <path d="M17 12h5M17 16h5" stroke="#0277BD" strokeWidth="2" strokeLinecap="round" />
      <path d="M11 14h6" stroke="#2E7D4F" strokeWidth="3" strokeLinecap="round" />
    </>,
    gear: <>
      <path d="M14 3l2 3 3.5-1 .5 3.6 3.4 1.4-1.4 3.4 1.4 3.4-3.4 1.4-.5 3.6-3.5-1-2 3-2-3-3.5 1-.5-3.6L4.6 18.2 6 14.8 4.6 11.4 8 10l.5-3.6L12 7.4z" fill="#D9CCF3" />
      <circle cx="14" cy="14.8" r="4.4" fill="#6A1B9A" />
      <circle cx="14" cy="14.8" r="1.8" fill="#F2B544" />
    </>,
  }[name];
  return <svg viewBox="0 0 28 28" width={size} height={size} aria-hidden="true">{art}</svg>;
}
