// Sample households and saved visits. Visits live in the browser only (no server, no accounts).

export const PATIENTS = [
  {
    id: 'sunita', abha: '00-1024-3381-0001', name: 'Sunita Devi', hi: 'सुनीता', age: 24, weeks: 34, village: 'Rampur', husband: 'Ramesh',
    lastBP: '138/88', lastVisit: '14 Nov',
    history: [{ wk: 20, sys: 118, dia: 76 }, { wk: 26, sys: 126, dia: 80, sugar: 124 }, { wk: 30, sys: 138, dia: 88 }],
    sample: {
      woman: 'दो दिन से सिर में बहुत दर्द है, पैर सूज गए हैं, आँखों के आगे धुंधला दिखता है',
      asha: 'बीपी 150 बाय 100, दोनों पैरों में सूजन, वजन 62 किलो, बच्चा ठीक हिल रहा है',
    },
  },
  {
    id: 'meena', abha: '00-1024-3381-0002', name: 'Meena Kumari', hi: 'मीना', age: 29, weeks: 36, village: 'Rampur', husband: 'Suresh',
    lastBP: '132/84', lastVisit: '12 Nov',
    history: [{ wk: 24, sys: 124, dia: 80 }, { wk: 28, sys: 128, dia: 82, sugar: 132 }, { wk: 32, sys: 132, dia: 84 }],
    sample: {
      woman: 'थोड़ी थकान रहती है, बाकी सब ठीक है',
      asha: 'बीपी 142 बाय 92, वजन 66 किलो, पैरों में हल्की सूजन, बच्चा ठीक हिल रहा है',
    },
  },
  {
    id: 'pooja', name: 'Pooja Yadav', hi: 'पूजा', age: 21, weeks: 28, village: 'Chandpur', husband: 'Ajay',
    lastBP: '118/76', lastVisit: '10 Nov',
    history: [{ wk: 16, sys: 116, dia: 74 }, { wk: 22, sys: 118, dia: 76, sugar: 110 }],
    sample: {
      woman: 'कल से बच्चा कम हिल रहा है, खून नहीं आया',
      asha: 'बीपी 118 बाय 76, वजन 54 किलो',
    },
  },
  {
    id: 'rekha', abha: '00-1024-3381-0004', name: 'Rekha Singh', hi: 'रेखा', age: 26, weeks: 22, village: 'Chandpur', husband: 'Vikram',
    lastBP: '112/74', lastVisit: '8 Nov',
    history: [{ wk: 14, sys: 110, dia: 70 }, { wk: 18, sys: 112, dia: 74 }],
    sample: {
      woman: 'सब ठीक है, खाना अच्छे से खा रही हूँ',
      asha: 'बीपी 110 बाय 72, वजन 51 किलो, कोई सूजन नहीं, बच्चा ठीक हिल रहा है',
    },
  },
  {
    id: 'anita', abha: '00-1024-3381-0005', name: 'Anita Kumari', hi: 'अनीता', age: 26, weeks: 26, village: 'Rampur', husband: 'Prakash',
    lastBP: '114/74', lastVisit: '9 Nov',
    history: [{ wk: 12, sys: 108, dia: 70 }, { wk: 18, sys: 112, dia: 72 }, { wk: 22, sys: 114, dia: 74, sugar: 118 }],
    sample: {
      woman: 'बहुत प्यास लगती है, बार बार पेशाब आता है',
      asha: 'बीपी 116 बाय 76, वजन 64 किलो, शुगर दो घंटे बाद 152',
    },
  },
  {
    id: 'shabnam', abha: '00-1024-3381-0006', name: 'Shabnam Bano', hi: 'शबनम', age: 30, weeks: 32, village: 'Chandpur', husband: 'Irfan',
    lastBP: '132/86', lastVisit: '11 Nov',
    history: [{ wk: 16, sys: 118, dia: 76 }, { wk: 22, sys: 126, dia: 80, sugar: 126 }, { wk: 28, sys: 132, dia: 86 }],
    sample: {
      woman: 'थोड़ा सिर भारी रहता है, बाकी ठीक है',
      asha: 'बीपी 138 बाय 88, वजन 70 किलो, बच्चा ठीक हिल रहा है',
    },
  },
  {
    id: 'lakshmi', name: 'Lakshmi', hi: 'लक्ष्मी', age: 19, weeks: 16, village: 'Rampur', husband: 'Raju',
    lastBP: '104/66', lastVisit: '6 Nov',
    history: [{ wk: 10, sys: 104, dia: 66 }],
    sample: {
      woman: 'पहले उल्टी होती थी, अब ठीक है',
      asha: 'बीपी 106 बाय 68, वजन 47 किलो',
    },
  },
  {
    id: 'gudiya', abha: '00-1024-3381-0008', name: 'Gudiya Yadav', hi: 'गुड़िया', age: 24, weeks: 38, village: 'Chandpur', husband: 'Kishan',
    lastBP: '122/78', lastVisit: '13 Nov',
    history: [{ wk: 26, sys: 118, dia: 76, sugar: 128 }, { wk: 32, sys: 120, dia: 78 }, { wk: 36, sys: 122, dia: 78 }],
    sample: {
      woman: 'शाम को पैरों में हल्की सूजन आती है',
      asha: 'बीपी 124 बाय 80, वजन 68 किलो, बच्चा ठीक हिल रहा है',
    },
  },
];

// ABHA (Ayushman Bharat Health Account) numbers: 14 digits, shown as 12-3456-7890-1234.
// The sample numbers start with 00 so they cannot be mistaken for real ones. Pooja and Lakshmi have none yet.
const ABHA_KEY = 'ashavaani.abha.v1';
export function loadAbha() {
  try { return JSON.parse(localStorage.getItem(ABHA_KEY)) || {}; } catch { return {}; }
}
export function saveAbha(id, number) {
  try { localStorage.setItem(ABHA_KEY, JSON.stringify({ ...loadAbha(), [id]: number })); } catch { /* private mode */ }
}
export const abhaOf = (p) => p.abha || loadAbha()[p.id] || '';
export const formatAbha = (digits) => digits.replace(/\D/g, '').slice(0, 14).replace(/^(\d{2})(\d{0,4})(\d{0,4})(\d{0,4}).*/, (_, a, b, c, d) => [a, b, c, d].filter(Boolean).join('-'));

// Spoken ABHA digits ("zero zero ek do...", "शून्य एक", "०१") -> just the digits, in order.
const DIGIT_WORDS = {
  zero: 0, shunya: 0, shoonya: 0, sunya: 0, 'शून्य': 0, 'जीरो': 0, 'ज़ीरो': 0, one: 1, ek: 1, 'एक': 1, two: 2, do: 2, 'दो': 2,
  three: 3, teen: 3, tin: 3, 'तीन': 3, four: 4, char: 4, chaar: 4, 'चार': 4, five: 5, panch: 5, paanch: 5, 'पाँच': 5, 'पांच': 5,
  six: 6, chhe: 6, chhah: 6, che: 6, 'छह': 6, 'छः': 6, 'छे': 6, seven: 7, saat: 7, sat: 7, 'सात': 7, eight: 8, aath: 8, ath: 8, 'आठ': 8,
  nine: 9, nau: 9, no: 9, 'नौ': 9,
};
export function spokenDigits(text) {
  return String(text || '').replace(/[०-९]/g, (d) => '०१२३४५६७८९'.indexOf(d)).toLowerCase()
    .split(/[^\p{L}\p{M}\d]+/u).map((w) => (/^\d+$/.test(w) ? w : DIGIT_WORDS[w] ?? '')).join('');
}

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
  { id: 'h11', family: 'Prakash ka ghar', pos: [28.3127, 77.3995], care: [{ type: 'anc', patient: 'anita' }] },
  { id: 'h12', family: 'Irfan ka ghar', pos: [28.3082, 77.3930], care: [{ type: 'anc', patient: 'shabnam' }] },
  { id: 'h13', family: 'Raju ka ghar', pos: [28.3143, 77.3960], care: [{ type: 'anc', patient: 'lakshmi' }] },
  { id: 'h14', family: 'Kishan ka ghar', pos: [28.3072, 77.4002], care: [{ type: 'anc', patient: 'gudiya' }] },
  { id: 'h10', family: 'Naresh ka ghar', pos: [28.3070, 77.3982], care: [{ type: 'imm', who: 'Rohan, 10 weeks', due: 'Penta-2, OPV-2, Rota-2', sample: 'Rohan ko Penta-2 aur OPV-2 lag gaye. Rota-2 nahi laga, stock khatam tha.' }] },
  { id: 'h15', family: 'Sunil ka ghar', pos: [28.3150, 77.3948], care: [{ type: 'imm', who: 'Anjali, 14 weeks', due: 'Penta-3, OPV-3, Rota-3', sample: 'Anjali ko Penta-3, OPV-3 aur Rota-3 teeno lag gaye. Bachchi theek hai, doodh achhe se pee rahi hai.' }] },
  { id: 'h16', family: 'Babulal ka ghar', pos: [28.3134, 77.3924], care: [{ type: 'ncd', who: 'Babulal, 67', due: 'BP check, on telmisartan', sample: 'BP 138 by 86. Dawai roz le rahe hain, koi takleef nahi.' }] },
  { id: 'h17', family: 'Harish ka ghar', pos: [28.3108, 77.3958], care: [] },
  { id: 'h18', family: 'Ashok ka ghar', pos: [28.3098, 77.3972], care: [{ type: 'imm', who: 'Kabir, 18 months', due: 'DPT booster 1, OPV booster', sample: 'Kabir ko DPT booster laga. Polio ki khuraak nahi di, kal dast the.' }] },
  { id: 'h19', family: 'Salim ka ghar', pos: [28.3091, 77.3915], care: [{ type: 'ncd', who: 'Zubeida, 55', due: 'Sugar check, new diabetes', sample: 'Sugar 186. Dawai pichhle hafte shuru ki hai, thakaan rehti hai.' }] },
  { id: 'h20', family: 'Mohan ka ghar', pos: [28.3062, 77.3945], care: [] },
  { id: 'h21', family: 'Pappu ka ghar', pos: [28.3064, 77.3968], care: [{ type: 'imm', who: 'Golu, 9 months', due: 'MR-1', sample: 'Golu ko MR-1 laga. Raat se saans tez chal rahi hai aur doodh kam pee raha hai.' }] },
  { id: 'h22', family: 'Devender ka ghar', pos: [28.3080, 77.3946], care: [] },
  { id: 'h23', family: 'Jagdish ka ghar', pos: [28.3104, 77.4010], care: [{ type: 'ncd', who: 'Jagdish, 70', due: 'BP check, missed last month', sample: 'BP 166 by 98. Dawai khatam ho gayi thi, kal se phir shuru ki.' }] },
  { id: 'h24', family: 'Ravi ka ghar', pos: [28.3136, 77.4012], care: [] },
  { id: 'h25', family: 'Satish ka ghar', pos: [28.3150, 77.3984], care: [{ type: 'ncd', who: 'Savitri, 59', due: 'BP and sugar check', sample: 'BP 128 by 82, sugar 124. Sab theek hai.' }] },
  { id: 'h26', family: 'Hari ka ghar', pos: [28.3152, 77.3925], care: [] },
  { id: 'h27', family: 'Yusuf ka ghar', pos: [28.3095, 77.4004], care: [{ type: 'imm', who: 'Ayaan, 14 weeks', due: 'Penta-3, OPV-3, Rota-3', sample: 'Ayaan ko Penta-3, OPV-3 aur Rota-3 lag gaye. Shaam se halka bukhar hai.' }] },
  { id: 'h28', family: 'Bhagwan ka ghar', pos: [28.3060, 77.3996], care: [{ type: 'ncd', who: 'Lajwanti, 63', due: 'BP check, on amlodipine', sample: 'BP 196 by 118. Seene mein dard hai aur pasina aa raha hai.' }] },
  { id: 'h29', family: 'Kailash ka ghar', pos: [28.3115, 77.3932], care: [] },
  { id: 'h30', family: 'Ramphal ka ghar', pos: [28.3125, 77.3912], care: [] },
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
// The 22 scheduled languages Sarvam's Saaras model understands, plus Hinglish, most spoken first.
// states: where each is mainly spoken, for the map. Hindi and Hinglish also work with the free browser voice.
export const LANGS = [
  { id: 'hi', name: 'हिन्दी', en: 'Hindi', ready: true, states: ['Uttar Pradesh', 'Bihar', 'Madhya Pradesh', 'Rajasthan', 'Haryana', 'Jharkhand', 'Chhattisgarh', 'Uttarakhand', 'Himachal Pradesh', 'Delhi'] },
  { id: 'hinglish', name: 'Hinglish', en: 'Hindi + English words', ready: true, states: ['Uttar Pradesh', 'Bihar', 'Madhya Pradesh', 'Rajasthan', 'Haryana', 'Delhi'] },
  { id: 'bn', name: 'বাংলা', en: 'Bengali', states: ['West Bengal', 'Tripura'] },
  { id: 'mr', name: 'मराठी', en: 'Marathi', states: ['Maharashtra'] },
  { id: 'te', name: 'తెలుగు', en: 'Telugu', states: ['Andhra Pradesh', 'Telangana'] },
  { id: 'ta', name: 'தமிழ்', en: 'Tamil', states: ['Tamil Nadu', 'Puducherry'] },
  { id: 'gu', name: 'ગુજરાતી', en: 'Gujarati', states: ['Gujarat'] },
  { id: 'ur', name: 'اردو', en: 'Urdu', states: ['Jammu & Kashmir', 'Telangana', 'Uttar Pradesh'] },
  { id: 'kn', name: 'ಕನ್ನಡ', en: 'Kannada', states: ['Karnataka'] },
  { id: 'od', name: 'ଓଡ଼ିଆ', en: 'Odia', states: ['Odisha'] },
  { id: 'ml', name: 'മലയാളം', en: 'Malayalam', states: ['Kerala', 'Lakshadweep'] },
  { id: 'pa', name: 'ਪੰਜਾਬੀ', en: 'Punjabi', states: ['Punjab'] },
  { id: 'as', name: 'অসমীয়া', en: 'Assamese', states: ['Assam'] },
  { id: 'mai', name: 'मैथिली', en: 'Maithili', states: ['Bihar'] },
  { id: 'sat', name: 'ᱥᱟᱱᱛᱟᱲᱤ', en: 'Santali', states: ['Jharkhand', 'Odisha', 'West Bengal'] },
  { id: 'ks', name: 'كٲشُر', en: 'Kashmiri', states: ['Jammu & Kashmir'] },
  { id: 'ne', name: 'नेपाली', en: 'Nepali', states: ['Sikkim', 'West Bengal'] },
  { id: 'sd', name: 'سنڌي', en: 'Sindhi', states: ['Gujarat', 'Rajasthan'] },
  { id: 'doi', name: 'डोगरी', en: 'Dogri', states: ['Jammu & Kashmir'] },
  { id: 'kok', name: 'कोंकणी', en: 'Konkani', states: ['Goa'] },
  { id: 'mni', name: 'মৈতৈলোন্', en: 'Manipuri', states: ['Manipur'] },
  { id: 'brx', name: 'बड़ो', en: 'Bodo', states: ['Assam'] },
  { id: 'sa', name: 'संस्कृतम्', en: 'Sanskrit', states: ['Uttarakhand', 'Himachal Pradesh'] },
];
