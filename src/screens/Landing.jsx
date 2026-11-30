import { useRef } from 'react';
import { motion } from 'framer-motion';
import { Logo } from '../components/Icons.jsx';
import RoundGraphic from '../components/RoundGraphic.jsx';
import Login from './Login.jsx';
import { UiPicker } from './Settings.jsx';
import { ASHA } from '../lib/store.js';
import { useT } from '../lib/i18n.js';

// Desktop landing page: what AshaVaani is in one look, one way in (Try it yourself), and the ASHA sign-in.
export default function Landing({ langs, onLangs, ui, onUi, onLogin, onTour }) {
  const t = useT();
  const signIn = useRef(null);
  const tryIt = () => onLogin({ name: ASHA.name, demo: true });
  const toSignIn = () => signIn.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });

  return (
    <div className="landing">
      <header className="ld-top">
        <div className="ld-brand"><Logo size={44} /><span>AshaVaani<small>आशावाणी</small></span></div>
        <div className="ld-actions">
          <UiPicker ui={ui} onUi={onUi} />
          <button className="btn btn-quiet" onClick={onTour}>{t('वॉकथ्रू', 'Walkthrough')}</button>
          <button className="btn btn-quiet" onClick={toSignIn}>{t('ASHA लॉगिन', 'ASHA sign in')}</button>
          <button className="btn btn-go" onClick={tryIt}>{t('खुद आज़माइए', 'Try it yourself')}</button>
        </div>
      </header>

      <motion.section className="ld-hero" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
        <h1>{t(<>हर <em>दरवाज़े</em> पर डॉक्टर की समझ।</>, <>A doctor’s judgement at <em>every doorstep.</em></>)}</h1>
        <p className="ld-sub">{t(
          'भारत की ASHA कार्यकर्ता घर-घर जाकर अपनी भाषा में बोलती हैं। AshaVaani रजिस्टर खुद लिखता है, तय मेडिकल नियमों से खतरे के संकेत जाँचता है, और बताता है कि महिला को कब अस्पताल भेजना है।',
          'India’s ASHA health workers speak each home visit in their own language. AshaVaani writes the register, checks it against fixed medical danger signs, and tells her when to send a woman to hospital.',
        )}</p>
        <div className="ld-cta">
          <button className="btn btn-go" onClick={tryIt}>{t('खुद आज़माइए', 'Try it yourself')}</button>
          <button className="btn btn-quiet" onClick={onTour}>{t('वॉकथ्रू देखिए', 'Take the walkthrough')}</button>
          <button className="btn btn-quiet" onClick={toSignIn}>{t('ASHA लॉगिन', 'ASHA sign in')}</button>
        </div>
        <p className="ld-note">{t('किसी अकाउंट की ज़रूरत नहीं: हर विज़िट में ▶ नमूना बटन है। यह सहायता है, निदान नहीं।', 'No account needed: every visit has a ▶ Sample button that speaks for you. Decision support, not a diagnosis.')}</p>
      </motion.section>

      <section className="ld-card"><RoundGraphic /></section>

      <p className="ld-cred">{t(
        'डॉ अमित परुचुरी, MBBS, AIIMS नई दिल्ली द्वारा · Sarvam से 22 भारतीय भाषाएँ',
        'Built by Dr Amith Paruchuri, MBBS, AIIMS New Delhi · Understands 22 Indian languages with Sarvam',
      )} · <a href="https://github.com/Amith-paruchuri/ashavaani" target="_blank" rel="noreferrer">{t('GitHub पर कोड', 'Source on GitHub')}</a></p>

      <section className="ld-signin" ref={signIn}>
        <div className="ld-signin-copy">
          <h2>{t('ASHA लॉगिन', 'Sign in as an ASHA')}</h2>
          <p>{t('अपना नंबर और PIN डालिए, या पहले खुद आज़माइए।', 'Use your mobile number and PIN, or press Try it yourself to look around first.')}</p>
          <ul>
            <li>{t('गाँव का नक्शा: किस घर में क्या देखभाल बाकी है', 'Village map: which house needs what care today')}</li>
            <li>{t('बोलकर विज़िट: गर्भवती महिला, बच्चों के टीके, BP और शुगर', 'Voice visits: pregnancy, child vaccines, BP and sugar')}</li>
            <li>{t('खतरे का संकेत, रेफ़रल पर्ची और 108', 'Danger signs, referral note and 108 in one tap')}</li>
          </ul>
        </div>
        <div className="ld-form"><Login compact langs={langs} onLangs={onLangs} ui={ui} onUi={onUi} onLogin={onLogin} /></div>
      </section>
    </div>
  );
}
