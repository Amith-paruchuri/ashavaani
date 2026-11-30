import { useState } from 'react';
import { useT } from '../lib/i18n.js';

// Light or dark screens. First visit follows the phone's setting; a tap is remembered on this device.
const KEY = 'ashavaani.theme';
const initial = () => {
  try { const v = localStorage.getItem(KEY); if (v === 'dark' || v === 'light') return v; } catch { /* private mode */ }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};
const apply = (v) => { document.documentElement.dataset.theme = v; };
apply(initial()); // before React paints, so there is no light flash

export default function ThemeToggle() {
  const t = useT();
  const [theme, setTheme] = useState(initial);
  const flip = () => {
    const v = theme === 'dark' ? 'light' : 'dark';
    setTheme(v); apply(v);
    try { localStorage.setItem(KEY, v); } catch { /* private mode */ }
  };
  const dark = theme === 'dark';
  return (
    <button type="button" className="theme-toggle" onClick={flip} aria-pressed={dark} aria-label={t('डार्क मोड', 'Dark mode')} title={dark ? t('लाइट मोड', 'Light mode') : t('डार्क मोड', 'Dark mode')}>
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        {dark
          ? <><circle cx="12" cy="12" r="4.5" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>
          : <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />}
      </svg>
    </button>
  );
}
