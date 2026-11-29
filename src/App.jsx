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
import Landing from './screens/Landing.jsx';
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
  const [ui, setUi] = useState(() => saved?.ui || 'en');
  // Laptops get the landing page and a full-screen layout; phones go straight into the app.
  const [desktop, setDesktop] = useState(() => window.matchMedia('(min-width: 960px)').matches);
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 960px)');
    const on = (e) => setDesktop(e.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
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
      {!login && desktop ? (
        <Landing langs={langs} onLangs={setLangs} ui={ui} onUi={setUi} onLogin={(l) => { setLogin(l); go('map'); }} onDemo={(l) => { setLogin(l); demo(); }} />
      ) : (
      <main className={`app ${tabbed ? 'has-tabs' : ''}`}>
        {auto && (screen === 'visit' || screen === 'alert') && (
          <div className="demo-banner" role="status">▶ {ui === 'en' ? 'Demo playing by itself' : 'डेमो अपने आप चल रहा है'} <button onClick={() => setAuto(false)}>{ui === 'en' ? 'Stop' : 'रोकें'}</button></div>
        )}
        <div className="app-scroll" ref={mainRef}>
        {!login && <Login langs={langs} onLangs={setLangs} ui={ui} onUi={setUi} onLogin={(l) => { setLogin(l); go('map'); }} onDemo={(l) => { setLogin(l); demo(); }} />}
        {login && screen === 'map' && <MapHome visits={visits} care={care} onOpen={open} onOpenCare={openCare} />}
        {login && screen === 'list' && <Home visits={visits} onOpen={open} onSummary={() => go('summary')} />}
        {login && screen === 'portals' && <Portals visits={visits} care={care} />}
        {login && screen === 'care' && house && (
          <CareVisit
            key={careKey}
            ai={aiKeySet}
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
            ai={aiKeySet}
            onBack={() => go('visit')}
            onSave={(r, ev) => { setVisits((v) => ({ ...v, [patient.id]: { level: ev.level, record: r, at: Date.now() } })); go('map'); }}
          />
        )}
        {login && screen === 'summary' && <Summary visits={visits} onReset={() => { setVisits({}); setCare({}); }} />}
        </div>
        {tabbed && <TabBar screen={screen} onGo={go} visits={visits} onOpen={open} />}
      </main>
      )}
    </MotionConfig>
    </UiLang.Provider>
  );
}
