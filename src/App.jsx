import { useEffect, useRef, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import Home from './screens/Home.jsx';
import MapHome from './screens/MapHome.jsx';
import Visit from './screens/Visit.jsx';
import Alert from './screens/Alert.jsx';
import Summary from './screens/Summary.jsx';
import Login from './screens/Login.jsx';
import Portals from './screens/Portals.jsx';
import Settings from './screens/Settings.jsx';
import CareVisit from './screens/CareVisit.jsx';
import TabBar from './components/TabBar.jsx';
import { UiLang } from './lib/i18n.js';
import { setSarvam } from './lib/speech.js';
import { PATIENTS, HOUSES, loadVisits, saveVisits, loadLogin, saveLogin, loadCare, saveCare } from './lib/store.js';

const TABBED = ['map', 'list', 'summary', 'portals', 'settings'];

// Screen state machine: tab screens (map, list, summary, portals, settings) -> visit -> alert -> back to map.
export default function App() {
  // Always open on sign-in (with the language choice); only the language choices are remembered.
  const [saved] = useState(loadLogin);
  const [login, setLogin] = useState(null);
  const [screen, setScreen] = useState('map');
  const [langs, setLangs] = useState(() => saved?.langs || ['hinglish']);
  const [ui, setUi] = useState(() => saved?.ui || 'hi');
  const [patientId, setPatientId] = useState(null);
  const [record, setRecord] = useState(null);
  const [visits, setVisits] = useState(loadVisits);
  const [care, setCare] = useState(loadCare);
  const [careKey, setCareKey] = useState(null);
  const [aiKeySet, setAiKeySet] = useState(false);
  const [sttKeySet, setSttKeySet] = useState(false);
  const [auto, setAuto] = useState(false);
  const patient = PATIENTS.find((p) => p.id === patientId);

  useEffect(() => { saveVisits(visits); }, [visits]);
  useEffect(() => { saveCare(care); }, [care]);
  useEffect(() => { if (login) saveLogin({ ...login, langs, ui }); }, [login, langs, ui]);
  useEffect(() => { document.documentElement.lang = ui === 'en' ? 'en' : 'hi'; }, [ui]);
  const mainRef = useRef(null);
  // On desktop the app scrolls inside the phone frame, on a phone the window scrolls.
  useEffect(() => { window.scrollTo(0, 0); mainRef.current?.scrollTo(0, 0); }, [screen]);

  // No server on GitHub Pages: the badge then just says the key is not set.
  useEffect(() => {
    fetch(`${import.meta.env.BASE_URL}api/config`)
      .then((r) => (r.ok ? r.json() : {}))
      .then((c) => { setAiKeySet(Boolean(c.aiKeySet)); setSarvam(c.sttKeySet); setSttKeySet(Boolean(c.sttKeySet)); })
      .catch(() => {});
  }, []);

  const go = (s) => { window.speechSynthesis?.cancel(); if (TABBED.includes(s)) setAuto(false); setScreen(s); };
  const open = (id) => { setPatientId(id); go('visit'); };
  const openCare = (key) => { setCareKey(key); go('care'); };
  const [careHouse, careIdx] = (careKey || '').split(':');
  const house = HOUSES.find((h) => h.id === careHouse);
  // One-tap demo: Sunita's whole visit plays by itself.
  const demo = () => { open(PATIENTS[0].id); setAuto(true); };
  const tabbed = login && TABBED.includes(screen);

  return (
    <UiLang.Provider value={ui}>
    <MotionConfig reducedMotion="user">
      <div className="stage">
      <aside className="intro" aria-label="About this demo">
        <p className="intro-brand">आशावाणी <span>AshaVaani</span></p>
        <h1>A doctor's judgement at every doorstep.</h1>
        <p>ASHA workers record antenatal home visits by speaking Hindi. The app writes the register, checks fixed danger-sign rules, and tells her what to ask next and when to refer.</p>
        <ol className="intro-steps">
          <li><span>Pick <b>English</b> at the top if you like, then press <b>Try the demo</b>.</span></li>
          <li><span>The village map opens. Pink pins are pregnant women, blue are children due for vaccines, purple are BP or sugar follow-ups.</span></li>
          <li><span>Press <b>▶ Watch the demo</b> to see a whole visit play by itself in about a minute.</span></li>
          <li><span>Or press <b>Start visit</b>, then the mic: consent, speak, check. The danger check, follow-up questions and referral slip follow.</span></li>
        </ol>
        <p className="intro-foot">Live voice needs Chrome or Edge and microphone access. No keys, no sign-up, all data stays in this browser.<br />Decision support only, not a diagnosis.</p>
        <p className="intro-foot">Dr Amith Paruchuri, MBBS, AIIMS New Delhi · <a href="https://github.com/Amith-paruchuri/ashavaani">Source on GitHub</a></p>
      </aside>
      <main className={`app ${tabbed ? 'has-tabs' : ''}`}>
        <div className="app-scroll" ref={mainRef}>
        {!login && <Login langs={langs} onLangs={setLangs} ui={ui} onUi={setUi} onLogin={(l) => { setLogin(l); go('map'); }} />}
        {login && screen === 'map' && <MapHome visits={visits} care={care} onOpen={open} onOpenCare={openCare} onDemo={demo} />}
        {login && screen === 'list' && <Home visits={visits} onOpen={open} onSummary={() => go('summary')} />}
        {login && screen === 'portals' && <Portals visits={visits} care={care} />}
        {login && screen === 'care' && house && (
          <CareVisit
            key={careKey}
            house={house}
            item={house.care[Number(careIdx)]}
            onBack={() => go('map')}
            onSave={(rec, ev) => { setCare((c) => ({ ...c, [careKey]: { level: ev.level, record: rec, at: Date.now() } })); go('map'); }}
          />
        )}
        {login && screen === 'settings' && (
          <Settings ui={ui} onUi={setUi} langs={langs} onLangs={setLangs} aiKeySet={aiKeySet} sttKeySet={sttKeySet} onLogout={() => { saveLogin(null); setLogin(null); }} />
        )}
        {login && screen === 'visit' && patient && (
          <Visit patient={patient} auto={auto} onBack={() => go('map')} onDone={(r) => { setRecord(r); go('alert'); }} />
        )}
        {login && screen === 'alert' && patient && record && (
          <Alert
            patient={patient}
            record={record}
            auto={auto}
            onBack={() => go('visit')}
            onSave={(r, ev) => { setVisits((v) => ({ ...v, [patient.id]: { level: ev.level, record: r, at: Date.now() } })); go('map'); }}
          />
        )}
        {login && screen === 'summary' && <Summary visits={visits} onReset={() => { setVisits({}); setCare({}); }} />}
        </div>
        {tabbed && <TabBar screen={screen} onGo={go} visits={visits} onOpen={open} />}
      </main>
      </div>
    </MotionConfig>
    </UiLang.Provider>
  );
}
