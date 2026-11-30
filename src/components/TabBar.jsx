import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Icon, TabIcon } from './Icons.jsx';
import { PATIENTS } from '../lib/store.js';
import { speechSupported, useSpeech, speak } from '../lib/speech.js';
import { useT } from '../lib/i18n.js';

// Always-on bottom bar: the main tabs, with the voice button in the middle.
export default function TabBar({ screen, onGo, visits, onOpen }) {
  const t = useT();
  const sp = useSpeech('hi-IN');
  const [heard, setHeard] = useState('');
  const next = PATIENTS.find((p) => !visits[p.id]) || PATIENTS[0];

  // Voice navigation: "Sunita ki visit shuru karo" opens her visit.
  const onVoice = (text) => {
    setHeard(text);
    const p = PATIENTS.find((x) => new RegExp(`${x.name.split(' ')[0]}|${x.hi}`, 'i').test(text));
    if (p) { sp.stop(); setHeard(''); onOpen(p.id); } else speak('नाम साफ़ नहीं आया। महिला का नाम बोलिए।');
  };
  const mic = () => {
    if (!speechSupported) { setHeard(t('आवाज़ के लिए Chrome में खोलिए', 'Open in Chrome for voice')); return; }
    if (sp.listening) { sp.stop(); setHeard(''); } else sp.start(onVoice);
  };

  const tab = (id, icon, hi, en) => (
    <button data-tour={id} className={`tab ${screen === id ? 'is-on' : ''}`} aria-current={screen === id ? 'page' : undefined} onClick={() => { sp.stop(); onGo(id); }}>
      <TabIcon name={icon} size={28} />
      <span>{t(hi, en)}</span>
    </button>
  );

  return (
    <nav className="tabbar" aria-label={t('मुख्य मेन्यू', 'Main menu')}>
      <AnimatePresence>
        {(sp.listening || heard) && (
          <motion.p className="tab-bubble" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            {sp.interim || heard ? `"${sp.interim || heard}"` : t(`बोलिए: "${next.hi} की विज़िट शुरू करो"`, `Say: "${next.name.split(' ')[0]} ki visit shuru karo"`)}
          </motion.p>
        )}
      </AnimatePresence>
      {tab('map', 'map', 'नक्शा', 'Map')}
      {tab('list', 'list', 'विज़िट', 'Visits')}
      <button className={`tab-mic ${sp.listening ? 'is-live' : ''}`} onClick={mic} aria-label={sp.listening ? t('सुनना बंद करें', 'Stop listening') : t('नाम बोलकर विज़िट खोलिए', 'Say a name to open her visit')}>
        <Icon name="mic" size={30} color="#fff" />
      </button>
      {tab('portals', 'plug', 'पोर्टल', 'Portals')}
      {tab('settings', 'gear', 'सेटिंग', 'Settings')}
    </nav>
  );
}
