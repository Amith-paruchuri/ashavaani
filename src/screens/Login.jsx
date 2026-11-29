import { useState } from 'react';
import { motion } from 'framer-motion';
import { ASHA, LANGS } from '../lib/store.js';
import { Logo } from '../components/Icons.jsx';
import { UiPicker } from './Settings.jsx';
import { useT } from '../lib/i18n.js';
import { sarvamOn } from '../lib/speech.js';

// Multi-select: the languages this ASHA hears on her round. Hindi is always on.
export function LangPicker({ langs, onChange }) {
  const t = useT();
  const toggle = (id) => onChange(langs.includes(id) ? langs.filter((x) => x !== id) : [...langs, id]);
  return (
    <div className="langs" role="group" aria-label="Languages">
      {LANGS.map((l) => {
        const on = l.id === 'hi' || langs.includes(l.id);
        const ready = l.ready || sarvamOn();
        return (
          <button key={l.id} type="button" className={`lang ${on ? 'is-on' : ''}`} aria-pressed={on} disabled={l.id === 'hi'} onClick={() => toggle(l.id)}>
            <span className="lang-name">{l.name}</span>
            <span className="lang-en">{ready ? l.en : `${l.en} · ${t('जल्द', 'soon')}`}</span>
          </button>
        );
      })}
    </div>
  );
}

// Prototype sign-in. Nothing is sent anywhere; the real app would use the State NHM login with OTP.
// compact: just the sign-in form and languages, for the desktop landing page's card.
export default function Login({ langs, onLangs, ui, onUi, onLogin, onDemo, compact }) {
  const t = useT();
  const [mobile, setMobile] = useState('');
  const [pin, setPin] = useState('');
  const valid = /^[6-9]\d{9}$/.test(mobile) && /^\d{4}$/.test(pin);

  return (
    <section className={compact ? 'login is-compact' : 'screen login'}>
      {!compact && <>
      <UiPicker ui={ui} onUi={onUi} />
      <motion.div className="login-brand" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <Logo size={72} />
        <h1>{t('आशावाणी', 'AshaVaani')}</h1>
        <p>{t('AshaVaani · बोलिए, रजिस्टर खुद लिखेगा', 'AshaVaani · Speak, and the register writes itself')}</p>
      </motion.div>

      <button className="btn btn-go wide login-demo" onClick={() => onLogin({ name: ASHA.name, demo: true })}>
        {t(<>खुद आज़माइए <span className="muted">Try it yourself, no sign-in</span></>, 'Try it yourself')}
      </button>
      {onDemo && <button className="btn btn-quiet wide" onClick={() => onDemo({ name: ASHA.name, demo: true })}>▶ {t('डेमो देखिए: पूरी विज़िट अपने आप', 'Watch the demo: a whole visit plays by itself')}</button>}
      </>}

      <h2 className="list-title">{t(<>आप कौन सी भाषाएँ सुनती हैं? <span className="muted">Languages on your round (choose any)</span></>, 'Languages on your round (choose any)')}</h2>
      <LangPicker langs={langs} onChange={onLangs} />

      <form className="login-form" onSubmit={(e) => { e.preventDefault(); if (valid) onLogin({ name: ASHA.name, demo: false }); }}>
        <h2 className="list-title">{t('ASHA लॉगिन', 'ASHA sign in')}</h2>
        <label>{t('मोबाइल नंबर', 'Mobile number')}<input inputMode="numeric" autoComplete="off" maxLength={10} value={mobile} onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))} placeholder={t('10 अंकों का नंबर', '10-digit number')} /></label>
        <label>{t('4 अंकों का PIN', '4-digit PIN')}<input type="password" inputMode="numeric" autoComplete="off" maxLength={4} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} placeholder="••••" /></label>
        <button className="btn btn-quiet wide" disabled={!valid}>{t('लॉगिन करें', 'Sign in')}</button>
        <p className="muted small center">{t('प्रोटोटाइप: कुछ भी भेजा या सेव नहीं होता। असली ऐप में राज्य NHM का OTP लॉगिन होगा।', 'Prototype: nothing is sent or stored. A real launch uses the State NHM login with OTP, and never stores portal passwords.')}</p>
      </form>
    </section>
  );
}
