import { useState } from 'react';
import { motion } from 'framer-motion';
import { ASHA, LANGS } from '../lib/store.js';
import { Logo } from '../components/Icons.jsx';
import { UiPicker } from './Settings.jsx';
import { useT } from '../lib/i18n.js';
import { sarvamOn } from '../lib/speech.js';
import IndiaMap from '../components/IndiaMap.jsx';

// Multi-select: the languages this ASHA hears on her round. Hindi is always on.
// The six most spoken show first; "More" opens all 22. Hovering or choosing one names its states.
const FIRST = 6;
export function LangPicker({ langs, onChange }) {
  const t = useT();
  const [more, setMore] = useState(false);
  const [focus, setFocus] = useState(null);
  const [picked, setPicked] = useState(null);
  const toggle = (id) => onChange(langs.includes(id) ? langs.filter((x) => x !== id) : [...langs, id]);
  const shown = more ? LANGS : LANGS.slice(0, FIRST);
  const isOn = (l) => l.id === 'hi' || langs.includes(l.id);
  const spokenIn = (st) => LANGS.filter((l) => l.states.includes(st));
  // Tapping a state turns on every language listed for it; tapping it again just clears the outline.
  const pick = (st) => {
    if (st === picked) return setPicked(null);
    setPicked(st); setFocus(null);
    const add = spokenIn(st).map((l) => l.id).filter((id) => id !== 'hi' && !langs.includes(id));
    if (add.length) onChange([...langs, ...add]);
  };
  const chosenStates = [...new Set(LANGS.filter(isOn).flatMap((l) => l.states))];
  const name = (l) => (l.id === 'hinglish' ? 'Hinglish' : l.en);
  const here = picked ? spokenIn(picked) : [];
  return (
    <div className="lang-pick">
      <div className="langs" role="group" aria-label={t('भाषाएँ', 'Languages')}>
        {shown.map((l) => {
          const on = isOn(l);
          const ready = l.ready || sarvamOn();
          return (
            <button key={l.id} type="button" className={`lang ${on ? 'is-on' : ''}`} aria-pressed={on} disabled={l.id === 'hi'}
              onClick={() => toggle(l.id)} onMouseEnter={() => setFocus(l)} onFocus={() => setFocus(l)} onMouseLeave={() => setFocus(null)}
              title={`${name(l)}: ${l.states.join(', ')}`}>
              <IndiaMap mini lit={l.states} size={34} />
              <span className="lang-text">
                <span className="lang-name">{l.name}</span>
                <span className="lang-en">{ready ? l.en : `${l.en} · ${t('Sarvam से', 'with Sarvam')}`}</span>
              </span>
            </button>
          );
        })}
      </div>
      <button type="button" className="btn btn-quiet small lang-more" aria-expanded={more} onClick={() => setMore(!more)}>
        {more ? t('कम दिखाइए', 'Show fewer') : t(`और भाषाएँ (${LANGS.length - FIRST})`, `More languages (${LANGS.length - FIRST})`)}
      </button>
      <div className="lang-where">
        <IndiaMap lit={focus ? focus.states : chosenStates} picked={focus ? null : picked} size={170} onPick={pick}
          label={t('राज्य चुनिए', 'Choose a state to turn on its languages')} />
        <p className="muted small" aria-live="polite">
          {focus ? <><b>{name(focus)}</b><br />{t('मुख्य रूप से', 'Mainly spoken in')} {focus.states.join(', ')}</>
            : picked ? (here.length
              ? <><b>{picked}</b><br />{here.map(name).join(', ')} {t('चालू', 'turned on')}</>
              : <><b>{picked}</b><br />{t('यहाँ की भाषा अभी शामिल नहीं है। हिन्दी और अंग्रेज़ी चलेंगी।', 'Its own languages are not included yet. Hindi and English still work.')}</>)
            : <><b>{t('अपना राज्य छुइए', 'Tap your state')}</b><br />{t('उसकी भाषाएँ अपने आप चालू हो जाएँगी', 'and its languages turn on. Shaded: the languages you have chosen.')}</>}
        </p>
      </div>
    </div>
  );
}

// Demo sign-in: nothing leaves the browser. A real launch would use the State NHM login with OTP.
// compact: just the sign-in form and languages, for the desktop landing page's card.
export default function Login({ langs, onLangs, ui, onUi, onLogin, onTour, compact }) {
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
      {onTour && <button className="btn btn-quiet wide" onClick={onTour}>{t('वॉकथ्रू देखिए', 'Take the walkthrough')}</button>}
      </>}

      <h2 className="list-title">{t(<>आप कौन सी भाषाएँ सुनती हैं? <span className="muted">Languages on your round (choose any)</span></>, 'Languages on your round (choose any)')}</h2>
      <LangPicker langs={langs} onChange={onLangs} />

      <form className="login-form" onSubmit={(e) => { e.preventDefault(); if (valid) onLogin({ name: ASHA.name, demo: false }); }}>
        <h2 className="list-title login-title"><Logo size={36} /> {t('ASHA लॉगिन', 'ASHA sign in')}</h2>
        <label>{t('मोबाइल नंबर', 'Mobile number')}<input inputMode="numeric" autoComplete="off" maxLength={10} value={mobile} onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))} placeholder={t('10 अंकों का नंबर', '10-digit number')} /></label>
        <label>{t('4 अंकों का PIN', '4-digit PIN')}<input type="password" inputMode="numeric" autoComplete="off" maxLength={4} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} placeholder="••••" /></label>
        <button className="btn btn-quiet wide" disabled={!valid}>{t('लॉगिन करें', 'Sign in')}</button>
      </form>
    </section>
  );
}
