import { useState } from 'react';
import { motion } from 'framer-motion';
import { ASHA, LANGS } from '../lib/store.js';
import { Logo } from '../components/Icons.jsx';

// Multi-select: the languages this ASHA hears on her round. Hindi is always on.
export function LangPicker({ langs, onChange }) {
  const toggle = (id) => onChange(langs.includes(id) ? langs.filter((x) => x !== id) : [...langs, id]);
  return (
    <div className="langs" role="group" aria-label="Languages">
      {LANGS.map((l) => {
        const on = l.id === 'hi' || langs.includes(l.id);
        return (
          <button key={l.id} type="button" className={`lang ${on ? 'is-on' : ''}`} aria-pressed={on} disabled={l.id === 'hi'} onClick={() => toggle(l.id)}>
            <span className="lang-name">{l.name}</span>
            <span className="lang-en">{l.ready ? l.en : `${l.en} · जल्द`}</span>
          </button>
        );
      })}
    </div>
  );
}

// Prototype sign-in. Nothing is sent anywhere; the real app would use the State NHM login with OTP.
export default function Login({ langs, onLangs, onLogin }) {
  const [mobile, setMobile] = useState('');
  const [pin, setPin] = useState('');
  const valid = /^[6-9]\d{9}$/.test(mobile) && /^\d{4}$/.test(pin);

  return (
    <section className="screen login">
      <motion.div className="login-brand" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <Logo size={72} />
        <h1>आशावाणी</h1>
        <p>AshaVaani · बोलिए, रजिस्टर खुद लिखेगा</p>
      </motion.div>

      <button className="btn btn-go wide login-demo" onClick={() => onLogin({ name: ASHA.name, demo: true })}>
        डेमो देखिए <span className="muted">Try the demo, no sign-in</span>
      </button>

      <h2 className="list-title">आप कौन सी भाषाएँ सुनती हैं? <span className="muted">Languages on your round (choose any)</span></h2>
      <LangPicker langs={langs} onChange={onLangs} />

      <form className="login-form" onSubmit={(e) => { e.preventDefault(); if (valid) onLogin({ name: ASHA.name, demo: false }); }}>
        <h2 className="list-title">ASHA लॉगिन <span className="muted">Sign in</span></h2>
        <label>मोबाइल नंबर<input inputMode="numeric" autoComplete="off" maxLength={10} value={mobile} onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))} placeholder="10 अंकों का नंबर" /></label>
        <label>4 अंकों का PIN<input type="password" inputMode="numeric" autoComplete="off" maxLength={4} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} placeholder="••••" /></label>
        <button className="btn btn-quiet wide" disabled={!valid}>लॉगिन करें</button>
        <p className="muted small center">Prototype: nothing is sent or stored except on this phone. A real launch uses the State NHM login with OTP, and never stores portal passwords.</p>
      </form>
    </section>
  );
}
