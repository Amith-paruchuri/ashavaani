import { useEffect, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import Home from './screens/Home.jsx';
import Visit from './screens/Visit.jsx';
import Alert from './screens/Alert.jsx';
import Summary from './screens/Summary.jsx';
import { PATIENTS, loadVisits, saveVisits } from './lib/store.js';

// Screen state machine: home -> visit -> alert -> home, plus summary.
export default function App() {
  const [screen, setScreen] = useState('home');
  const [patientId, setPatientId] = useState(null);
  const [record, setRecord] = useState(null);
  const [visits, setVisits] = useState(loadVisits);
  const [aiKeySet, setAiKeySet] = useState(false);
  const patient = PATIENTS.find((p) => p.id === patientId);

  useEffect(() => { saveVisits(visits); }, [visits]);
  useEffect(() => { window.scrollTo(0, 0); }, [screen]);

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
      <main className="app">
        {screen === 'home' && (
          <Home visits={visits} aiKeySet={aiKeySet} onSummary={() => go('summary')} onOpen={(id) => { setPatientId(id); go('visit'); }} />
        )}
        {screen === 'visit' && patient && (
          <Visit patient={patient} onBack={() => go('home')} onDone={(r) => { setRecord(r); go('alert'); }} />
        )}
        {screen === 'alert' && patient && record && (
          <Alert
            patient={patient}
            record={record}
            onBack={() => go('visit')}
            onSave={(r, ev) => { setVisits((v) => ({ ...v, [patient.id]: { level: ev.level, record: r, at: Date.now() } })); go('home'); }}
          />
        )}
        {screen === 'summary' && (
          <Summary visits={visits} onBack={() => go('home')} onReset={() => setVisits({})} />
        )}
      </main>
    </MotionConfig>
  );
}
