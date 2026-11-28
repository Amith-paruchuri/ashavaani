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

export function saveVisits(visits) {
  try { localStorage.setItem(KEY, JSON.stringify(visits)); } catch { /* private mode: keep in memory */ }
}

// Minutes an ASHA spends writing one antenatal visit by hand vs speaking it (planning estimate).
export const MINUTES_BY_HAND = 10;
export const MINUTES_BY_VOICE = 3;
