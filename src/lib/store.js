// Sample households and saved visits. Visits live in the browser only (no server, no accounts).

export const PATIENTS = [
  {
    id: 'sunita', name: 'Sunita Devi', hi: 'सुनीता', age: 24, weeks: 34, village: 'Rampur', husband: 'Ramesh',
    lastBP: '138/88', lastVisit: '14 Nov',
    sample: {
      woman: 'दो दिन से सिर में बहुत दर्द है, पैर सूज गए हैं, आँखों के आगे धुंधला दिखता है',
      asha: 'बीपी 150 बाय 100, दोनों पैरों में सूजन, वजन 62 किलो, बच्चा ठीक हिल रहा है',
    },
  },
  {
    id: 'meena', name: 'Meena Kumari', hi: 'मीना', age: 29, weeks: 36, village: 'Rampur', husband: 'Suresh',
    lastBP: '132/84', lastVisit: '12 Nov',
    sample: {
      woman: 'थोड़ी थकान रहती है, बाकी सब ठीक है',
      asha: 'बीपी 142 बाय 92, वजन 66 किलो, पैरों में हल्की सूजन, बच्चा ठीक हिल रहा है',
    },
  },
  {
    id: 'pooja', name: 'Pooja Yadav', hi: 'पूजा', age: 21, weeks: 28, village: 'Chandpur', husband: 'Ajay',
    lastBP: '118/76', lastVisit: '10 Nov',
    sample: {
      woman: 'कल से बच्चा कम हिल रहा है, खून नहीं आया',
      asha: 'बीपी 118 बाय 76, वजन 54 किलो',
    },
  },
  {
    id: 'rekha', name: 'Rekha Singh', hi: 'रेखा', age: 26, weeks: 22, village: 'Chandpur', husband: 'Vikram',
    lastBP: '112/74', lastVisit: '8 Nov',
    sample: {
      woman: 'सब ठीक है, खाना अच्छे से खा रही हूँ',
      asha: 'बीपी 110 बाय 72, वजन 51 किलो, कोई सूजन नहीं, बच्चा ठीक हिल रहा है',
    },
  },
];

export const ASHA = { name: 'Kamla Devi', village: 'Rampur', block: 'Ballabgarh', phc: 'PHC Chhainsa' };

const KEY = 'ashavaani.visits.v1';

export function loadVisits() {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
}

// Vaccine and BP / sugar visits, keyed by house id and care index ("h2:1").
const CARE_KEY = 'ashavaani.care.v1';
export function loadCare() {
  try { return JSON.parse(localStorage.getItem(CARE_KEY)) || {}; } catch { return {}; }
}
export function saveCare(care) {
  try { localStorage.setItem(CARE_KEY, JSON.stringify(care)); } catch { /* private mode: keep in memory */ }
}

export function saveVisits(visits) {
  try { localStorage.setItem(KEY, JSON.stringify(visits)); } catch { /* private mode: keep in memory */ }
}

// Minutes an ASHA spends writing one antenatal visit by hand vs speaking it (planning estimate).
export const MINUTES_BY_HAND = 10;
export const MINUTES_BY_VOICE = 3;

// Households on the ASHA's beat, placed around a demo village near Ballabgarh (fictional families).
// care: anc = pregnant woman (links to a patient above), imm = child due for immunisation, ncd = BP / diabetes follow-up.
export const HOUSES = [
  { id: 'h1', family: 'Ramesh ka ghar', pos: [28.3121, 77.3948], care: [{ type: 'anc', patient: 'sunita' }] },
  { id: 'h2', family: 'Suresh ka ghar', pos: [28.3112, 77.3981], care: [{ type: 'anc', patient: 'meena' }, { type: 'imm', who: 'Arjun, 9 months', due: 'MR-1', sample: 'Arjun ko MR-1 ka teeka lag gaya. Do din se halka bukhar hai, par doodh achhe se pee raha hai.' }] },
  { id: 'h3', family: 'Ajay ka ghar', pos: [28.3093, 77.3939], care: [{ type: 'anc', patient: 'pooja' }] },
  { id: 'h4', family: 'Vikram ka ghar', pos: [28.3087, 77.3990], care: [{ type: 'anc', patient: 'rekha' }, { type: 'ncd', who: 'Ram Pyari, 58', due: 'BP check, on amlodipine', sample: 'BP 150 by 96. Dawai roz le rahi hain, koi takleef nahi.' }] },
  { id: 'h5', family: 'Mahesh ka ghar', pos: [28.3130, 77.3972], care: [{ type: 'imm', who: 'Baby of Kavita, 6 weeks', due: 'Penta-1, OPV-1, Rota-1', sample: 'Penta-1, OPV-1 aur Rota-1 lag gaye. Par bachcha doodh nahi pee raha, bahut sust hai.' }, { type: 'ncd', who: 'Kamla Bai, 61', due: 'Sugar check, diabetes', sample: 'Sugar 132. Dawai roz le rahi hain, sab theek hai.' }] },
  { id: 'h6', family: 'Dinesh ka ghar', pos: [28.3101, 77.3925], care: [{ type: 'ncd', who: 'Om Prakash, 64', due: 'Sugar check, diabetes', sample: 'Sugar 320. Pair mein jalan hai, dawai band kar di thi.' }] },
  { id: 'h7', family: 'Sanjay ka ghar', pos: [28.3077, 77.3958], care: [{ type: 'imm', who: 'Priya, 16 months', due: 'DPT booster 1, MR-2', sample: 'Priya ko DPT booster aur MR-2 diye. Koi takleef nahi.' }] },
  { id: 'h8', family: 'Rajesh ka ghar', pos: [28.3118, 77.4003], care: [{ type: 'ncd', who: 'Shanti Devi, 52', due: 'BP 150/94 last month, recheck', sample: 'BP 184 by 112. Subah se sir mein bahut dard hai, aur ek taraf kamzori lag rahi hai.' }] },
  { id: 'h9', family: 'Mukesh ka ghar', pos: [28.3138, 77.3940], care: [] },
  { id: 'h10', family: 'Naresh ka ghar', pos: [28.3070, 77.3982], care: [{ type: 'imm', who: 'Rohan, 10 weeks', due: 'Penta-2, OPV-2, Rota-2', sample: 'Rohan ko Penta-2 aur OPV-2 lag gaye. Rota-2 nahi laga, stock khatam tha.' }] },
];

const AUTH = 'ashavaani.login.v1';
export function loadLogin() {
  try { return JSON.parse(localStorage.getItem(AUTH)); } catch { return null; }
}
export function saveLogin(v) {
  try { v ? localStorage.setItem(AUTH, JSON.stringify(v)) : localStorage.removeItem(AUTH); } catch { /* private mode */ }
}

// Languages. Hindi and Hinglish work end to end today; the rest are the rollout plan
// (Chrome can already recognise them, the danger-word lexicons are not built yet).
export const LANGS = [
  { id: 'hi', name: 'हिन्दी', en: 'Hindi', ready: true },
  { id: 'hinglish', name: 'Hinglish', en: 'Hindi + English words', ready: true },
  { id: 'bho', name: 'भोजपुरी', en: 'Bhojpuri' },
  { id: 'mr', name: 'मराठी', en: 'Marathi' },
  { id: 'bn', name: 'বাংলা', en: 'Bengali' },
  { id: 'te', name: 'తెలుగు', en: 'Telugu' },
  { id: 'ta', name: 'தமிழ்', en: 'Tamil' },
  { id: 'kn', name: 'ಕನ್ನಡ', en: 'Kannada' },
];
