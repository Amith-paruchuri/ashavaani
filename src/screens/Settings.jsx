import { LangPicker } from './Login.jsx';
import { ASHA } from '../lib/store.js';
import { Icon } from '../components/Icons.jsx';
import { useT } from '../lib/i18n.js';

// App language picker: one choice for buttons and labels.
export function UiPicker({ ui, onUi }) {
  return (
    <div className="ui-pick" role="radiogroup" aria-label="App language">
      {[['hi', 'हिन्दी'], ['en', 'English']].map(([id, name]) => (
        <button key={id} type="button" role="radio" aria-checked={ui === id} className={ui === id ? 'is-on' : ''} onClick={() => onUi(id)}>{name}</button>
      ))}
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

      <p className="ai-badge">{aiKeySet ? t('AI सहायक चालू', 'AI assist on') : t('AI key नहीं: अंदर के हिन्दी नियम चल रहे हैं', 'AI key not set: built-in Hindi rules in use (no key needed)')}</p>

      <button className="btn btn-quiet wide" onClick={onLogout}><Icon name="logout" size={18} /> {t('लॉगआउट', 'Sign out')}</button>
      <p className="muted small center">{t('यह सहायता है, निदान नहीं।', 'Decision support only, not a diagnosis.')} Dr Amith Paruchuri, MBBS, AIIMS New Delhi</p>
    </section>
  );
}
