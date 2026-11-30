import ThemeToggle from '../components/ThemeToggle.jsx';
import { LangPicker } from './Login.jsx';
import { ASHA } from '../lib/store.js';
import { Icon } from '../components/Icons.jsx';
import { useT } from '../lib/i18n.js';
import { useEffect, useRef, useState } from 'react';
import { getMic, setMic, listMics, openMic, sarvamOn } from '../lib/speech.js';

// Pick the microphone and see it move. Without this a Mac may quietly use a nearby iPhone.
function MicPicker() {
  const t = useT();
  const [mics, setMics] = useState([]);
  const [mic, pick] = useState(getMic());
  const [level, setLevel] = useState(-1);
  const test = useRef(null);
  const load = async () => {
    try { (await openMic()).getTracks().forEach((tr) => tr.stop()); } catch { /* permission denied: list stays unnamed */ }
    setMics(await listMics());
  };
  useEffect(() => { load(); navigator.mediaDevices?.addEventListener('devicechange', load); return () => { navigator.mediaDevices?.removeEventListener('devicechange', load); stopTest(); }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const stopTest = () => { const x = test.current; if (!x) return; cancelAnimationFrame(x.raf); x.stream.getTracks().forEach((tr) => tr.stop()); x.ctx.close().catch(() => {}); test.current = null; setLevel(-1); };
  const startTest = async () => {
    stopTest();
    try {
      const stream = await openMic(); const ctx = new AudioContext(); const an = ctx.createAnalyser(); an.fftSize = 256;
      ctx.createMediaStreamSource(stream).connect(an); const d = new Uint8Array(an.frequencyBinCount);
      test.current = { stream, ctx, raf: 0 };
      const tick = () => { an.getByteFrequencyData(d); setLevel(Math.min(1, d.reduce((a, b) => a + b, 0) / d.length / 60)); test.current.raf = requestAnimationFrame(tick); };
      tick(); setTimeout(stopTest, 8000);
    } catch { setLevel(-1); }
  };
  const choose = (id) => { pick(id); setMic(id); if (test.current) startTest(); };
  return (
    <div className="mic-pick">
      <select value={mic} onChange={(e) => choose(e.target.value)} aria-label={t('माइक्रोफ़ोन', 'Microphone')}>
        <option value="">{t('कंप्यूटर का डिफ़ॉल्ट माइक', 'Computer default')}</option>
        {mics.map((m, i) => <option key={m.deviceId} value={m.deviceId}>{m.label || `${t('माइक', 'Microphone')} ${i + 1}`}</option>)}
      </select>
      <button type="button" className="btn btn-quiet small" onClick={level < 0 ? startTest : stopTest}>{level < 0 ? t('माइक जाँचिए', 'Test mic') : t('रोकिए', 'Stop')}</button>
      {level >= 0 && <span className="mic-meter" aria-label={t('आवाज़ का स्तर', 'Sound level')}><i style={{ width: `${Math.round(level * 100)}%` }} /></span>}
      {!sarvamOn() && <p className="muted small">{t('मुफ़्त ब्राउज़र आवाज़ हमेशा सिस्टम का डिफ़ॉल्ट माइक लेती है: System Settings › Sound › Input में बदलिए।', 'The free browser voice always uses the system default mic: change it in System Settings › Sound › Input.')}</p>}
      <p className="muted small">{t('बोले गए सवाल सिस्टम के स्पीकर से आते हैं: System Settings › Sound › Output।', 'Spoken questions play through the system speaker: System Settings › Sound › Output.')}</p>
    </div>
  );
}

// App language picker: one choice for buttons and labels.
export function UiPicker({ ui, onUi }) {
  return (
    <div className="ui-row">
      <div className="ui-pick" role="radiogroup" aria-label="App language">
        {[['hi', 'हिन्दी'], ['en', 'English']].map(([id, name]) => (
          <button key={id} type="button" role="radio" aria-checked={ui === id} className={ui === id ? 'is-on' : ''} onClick={() => onUi(id)}>{name}</button>
        ))}
      </div>
      <ThemeToggle />
    </div>
  );
}

export default function Settings({ ui, onUi, langs, onLangs, aiKeySet, sttKeySet, onLogout }) {
  const t = useT();
  return (
    <section className="screen settings">
      <h1 className="page-title">{t('सेटिंग', 'Settings')}</h1>
      <p className="muted">{ASHA.name} · ASHA, {ASHA.village} · {ASHA.phc}</p>

      <h2 className="list-title">{t('ऐप की भाषा', 'App language')}</h2>
      <UiPicker ui={ui} onUi={onUi} />
      <p className="muted small">{t('बटन और लेबल इस भाषा में दिखेंगे।', 'Buttons and labels use this language. Voice prompts to the woman stay in Hindi.')}</p>

      <h2 className="list-title">{t('आप कौन सी भाषाएँ सुनती हैं?', 'Languages you hear on your round')}</h2>
      <LangPicker langs={langs} onChange={onLangs} />
      <p className="muted small">{sttKeySet
        ? t('Sarvam आवाज़ चालू: 22 भारतीय भाषाएँ समझी जाती हैं।', 'Sarvam speech is on: all 22 Indian languages are understood, and other languages are translated so the danger rules can read them.')
        : t('हिन्दी और Hinglish अभी पूरी तरह चलती हैं। SARVAM_API_KEY से 22 भाषाएँ।', 'Hindi and Hinglish work with the free browser voice. Add SARVAM_API_KEY on the server for all 22 Indian languages.')}</p>

      <h2 className="list-title">{t('माइक्रोफ़ोन', 'Microphone')}</h2>
      <MicPicker />

      <p className="ai-badge">{aiKeySet ? t('AI दूसरी राय चालू (Sarvam): तय नियम सबसे ऊपर रहते हैं', 'AI second opinion on (Sarvam): the fixed rules always come first')  : t('AI बंद: तय मेडिकल नियम चल रहे हैं', 'AI off: the fixed medical rules work alone (no key needed)')}</p>

      <button className="btn btn-quiet wide" onClick={onLogout}><Icon name="logout" size={18} /> {t('लॉगआउट', 'Sign out')}</button>
      <p className="muted small center">{t('यह सहायता है, निदान नहीं।', 'Decision support only, not a diagnosis.')} Dr Amith Paruchuri, MBBS, AIIMS New Delhi</p>
    </section>
  );
}
