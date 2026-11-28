import { useEffect, useRef, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import Home from './screens/Home.jsx';
import Visit from './screens/Visit.jsx';
import Alert from './screens/Alert.jsx';
import Summary from './screens/Summary.jsx';
import Login from './screens/Login.jsx';
import Portals from './screens/Portals.jsx';
import { PATIENTS, loadVisits, saveVisits, loadLogin, saveLogin } from './lib/store.js';

// Screen state machine: home -> visit -> alert -> home, plus summary.
export default function App() {
  const [login, setLogin] = useState(loadLogin);
  const [screen, setScreen] = useState('home');
  const [view, setView] = useState('list');
  const [langs, setLangs] = useState(() => login?.langs || ['hinglish']);
  const [patientId, setPatientId] = useState(null);
  const [record, setRecord] = useState(null);
  const [visits, setVisits] = useState(loadVisits);
  const [aiKeySet, setAiKeySet] = useState(false);
  const patient = PATIENTS.find((p) => p.id === patientId);

  useEffect(() => { saveVisits(visits); }, [visits]);
  useEffect(() => { if (login) saveLogin({ ...login, langs }); }, [login, langs]);
  const mainRef = useRef(null);
  // On desktop the app scrolls inside the phone frame, on a phone the window scrolls.
  useEffect(() => { window.scrollTo(0, 0); mainRef.current?.scrollTo(0, 0); }, [screen]);

  // No server on GitHub Pages: the badge then just says the key is not set.
  useEffect(() => {
    fetch(`${import.meta.env.BASE_URL}api/config`)
      .then((r) => (r.ok ? r.json() : {}))
      .then((c) => setAiKeySet(Boolean(c.aiKeySet)))
      .catch(() => {});
  }, []);

  const go = (s) => { window.speechSynthesis?.cancel(); setScreen(s); };

  return (
    <MotionConfig reducedMotion="user">
      <div className="stage">
      <aside className="intro" aria-label="About this demo">
        <p className="intro-brand">आशावाणी <span>AshaVaani</span></p>
        <h1>A doctor's judgement at every doorstep.</h1>
        <p>ASHA workers record antenatal home visits by speaking Hindi. The app writes the register, checks fixed danger-sign rules, and tells her what to ask next and when to refer.</p>
        <ol className="intro-steps">
          <li><span>Press <b>डेमो देखिए</b>, then tap <b>Sunita Devi</b>, then <b>हाँ, अनुमति है</b>.</span></li>
          <li><span>Press the mic and speak Hindi, or press <b>▶ Sample</b>.</span></li>
          <li><span>Watch findings get written onto the register. Switch to <b>नक्शा</b> for the house map.</span></li>
          <li><span>Confirm, then see the danger check, follow-up questions and referral slip.</span></li>
        </ol>
        <p className="intro-foot">Live voice needs Chrome or Edge and microphone access. No keys, no sign-up, all data stays in this browser.<br />Decision support only, not a diagnosis.</p>
        <p className="intro-foot">Dr Amith Paruchuri, MBBS, AIIMS New Delhi · <a href="https://github.com/Amith-paruchuri/ashavaani">Source on GitHub</a></p>
      </aside>
      <main className="app">
        <div className="app-scroll" ref={mainRef}>
        {!login && <Login langs={langs} onLangs={setLangs} onLogin={(l) => { setLogin(l); go('home'); }} />}
        {login && screen === 'home' && (
          <Home
            visits={visits} aiKeySet={aiKeySet} view={view} onView={setView} langs={langs} onLangs={setLangs}
            onSummary={() => go('summary')} onPortals={() => go('portals')}
            onLogout={() => { saveLogin(null); setLogin(null); }}
            onOpen={(id) => { setPatientId(id); go('visit'); }}
          />
        )}
        {login && screen === 'portals' && <Portals visits={visits} onBack={() => go('home')} />}
        {login && screen === 'visit' && patient && (
          <Visit patient={patient} onBack={() => go('home')} onDone={(r) => { setRecord(r); go('alert'); }} />
        )}
        {login && screen === 'alert' && patient && record && (
          <Alert
            patient={patient}
            record={record}
            onBack={() => go('visit')}
            onSave={(r, ev) => { setVisits((v) => ({ ...v, [patient.id]: { level: ev.level, record: r, at: Date.now() } })); go('home'); }}
          />
        )}
        {login && screen === 'summary' && (
          <Summary visits={visits} onBack={() => go('home')} onReset={() => setVisits({})} />
        )}
        </div>
      </main>
      </div>
    </MotionConfig>
  );
}
