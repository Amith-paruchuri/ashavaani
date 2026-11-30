import { useEffect, useLayoutEffect, useState } from 'react';
import { useT } from '../lib/i18n.js';

// Guided walkthrough: each step opens a screen, spotlights one part of it and explains it in a card.
const STEPS = [
  { screen: 'map', sel: '.map-bar', hi: ['आपका गाँव', 'नक्शे पर बीट के 30 घर। ऊपर गिनती: आज की गर्भवती महिलाओं की विज़िट।'], en: ['Her village', 'The 30 houses on an ASHA’s beat. The count shows today’s pregnancy visits done.'] },
  { screen: 'map', sel: '.beat-filters', hi: ['छत का रंग = देखभाल', 'गुलाबी: गर्भावस्था, नीला: बच्चों के टीके, बैंगनी: BP और शुगर। स्लेटी: कुछ बाकी नहीं। किसी को छुपाने के लिए दबाइए।'], en: ['Roof colour = kind of care', 'Pink: pregnancy. Blue: child vaccines. Purple: BP and sugar. Grey: nothing due. Tap a chip to hide that kind.'] },
  { screen: 'map', sel: '.map-sheet', hi: ['अगली विज़िट', 'यहाँ अगली महिला दिखती है। नक्शे पर कोई भी घर दबाइए तो वहाँ किसकी देखभाल बाकी है, दिखेगा।'], en: ['Next visit', 'Who to see next. Tap any house on the map to see who lives there and start their visit.'] },
  { screen: 'map', sel: '.tab-mic', hi: ['बोलकर खोलिए', 'दबाकर नाम बोलिए, जैसे "सुनीता की विज़िट शुरू करो"। विज़िट में पूरी जाँच अपनी भाषा में बोलिए।'], en: ['Speak to open', 'Tap and say a name, like “Sunita ki visit shuru karo”. Inside a visit she speaks the whole check-up in her own language.'] },
  { screen: 'list', sel: '[data-tour=list]', hi: ['विज़िट', 'सूची की हर महिला और आज का नतीजा: आज रेफ़र, फिर जाँच, या ठीक।'], en: ['Visits', 'Every woman on her list with today’s result: refer today, recheck soon, or no danger sign.'] },
  { screen: 'portals', sel: '[data-tour=portals]', hi: ['सरकारी पोर्टल', 'हर विज़िट JANANI, U-WIN और NCD पोर्टल के फ़ील्ड में तैयार। कुछ भेजा नहीं जाता: इनका सार्वजनिक API नहीं है।'], en: ['Government portals', 'Each visit is prepared in the fields JANANI, U-WIN and the NCD portal use. Nothing is sent: they have no public API yet.'] },
  { screen: 'settings', sel: '[data-tour=settings]', hi: ['सेटिंग', 'भाषाएँ, हिन्दी या अंग्रेज़ी स्क्रीन, और कौन सा माइक।'], en: ['Settings', 'Languages, Hindi or English screens, and which microphone to use.'] },
  { screen: 'map', sel: null, last: true, hi: ['अब खुद आज़माइए', 'सुनीता देवी की विज़िट खोलिए और ▶ नमूना दबाइए: पूरी जाँच सुनिए और खतरे का संकेत देखिए।'], en: ['Now try a visit', 'Open Sunita Devi’s visit and press ▶ Sample to hear a full check-up and see the danger-sign alert.'] },
];

export default function Tour({ onGo, onOpen, onClose }) {
  const t = useT();
  const [i, setI] = useState(0);
  const [box, setBox] = useState(null);
  const step = STEPS[i];
  const [title, body] = t(step.hi, step.en);

  useEffect(() => { onGo(step.screen); }, [i]); // eslint-disable-line react-hooks/exhaustive-deps

  // Follow the target: it may mount a moment after the screen changes, and the map sheet animates.
  useLayoutEffect(() => {
    if (!step.sel) { setBox(null); return undefined; }
    let first = true;
    const measure = () => {
      const el = document.querySelector(step.sel);
      if (!el) return setBox(null);
      if (first) { el.scrollIntoView({ block: 'nearest' }); first = false; }
      const r = el.getBoundingClientRect();
      setBox({ x: r.left - 6, y: r.top - 6, w: r.width + 12, h: r.height + 12 });
    };
    measure();
    const id = setInterval(measure, 250);
    return () => clearInterval(id);
  }, [i, step.sel]);

  useEffect(() => {
    const key = (e) => { if (e.key === 'Escape') onClose(); if (e.key === 'ArrowRight' && !step.last) setI(i + 1); if (e.key === 'ArrowLeft' && i) setI(i - 1); };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [i, step.last, onClose]);

  // Card goes below the spotlight when there is room, otherwise above it; centred when nothing is lit.
  const below = box && box.y + box.h + 210 < window.innerHeight;
  const cardStyle = !box ? { top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }
    : { left: Math.max(12, Math.min(box.x, window.innerWidth - 352)), ...(below ? { top: box.y + box.h + 12 } : { bottom: window.innerHeight - box.y + 12 }) };

  return (
    <div className="tour" role="dialog" aria-modal="true" aria-label={t('वॉकथ्रू', 'Walkthrough')}>
      {/* Dim everything except the lit part: one path, the screen minus a rounded hole (even-odd fill). */}
      <svg className="tour-dim" width="100%" height="100%" aria-hidden="true">
        <path fillRule="evenodd" d={`M0 0H${window.innerWidth}V${window.innerHeight}H0Z${box ? `M${box.x + 14} ${box.y}h${box.w - 28}a14 14 0 0 1 14 14v${box.h - 28}a14 14 0 0 1 -14 14h${-(box.w - 28)}a14 14 0 0 1 -14 -14v${-(box.h - 28)}a14 14 0 0 1 14 -14Z` : ''}`} />
      </svg>
      {box && <div className="tour-spot" style={{ left: box.x, top: box.y, width: box.w, height: box.h }} />}
      <div className="tour-card" style={cardStyle}>
        <span className="tour-step">{i + 1} / {STEPS.length}</span>
        <b>{title}</b>
        <p>{body}</p>
        <div className="tour-acts">
          <button className="btn btn-quiet small" onClick={onClose}>{step.last ? t('बंद करें', 'Close') : t('छोड़िए', 'Skip')}</button>
          <span>
            {i > 0 && <button className="btn btn-quiet small" onClick={() => setI(i - 1)}>{t('पीछे', 'Back')}</button>}
            {step.last
              ? <button className="btn btn-go small" onClick={() => { onClose(); onOpen('sunita'); }}>{t('सुनीता की विज़िट', 'Open Sunita’s visit')} ›</button>
              : <button className="btn btn-go small" autoFocus onClick={() => setI(i + 1)}>{t('आगे', 'Next')} ›</button>}
          </span>
        </div>
      </div>
    </div>
  );
}
