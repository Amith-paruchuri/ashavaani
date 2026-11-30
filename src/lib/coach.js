import { useEffect, useRef, useState } from 'react';

// What each kind of visit should cover, so the app can prompt for anything not said yet.
// has(record, text) is true once the item was mentioned at all (a "no" counts as covered).
const said = (re) => (_r, text) => re.test(text || '');
const sym = (...keys) => (r) => keys.some((k) => r.symptoms?.[k]);

export const CHECKLIST = {
  anc: [
    { key: 'bp', hi: 'BP', en: 'BP', ask: ['BP नापिए और बोलिए।', 'Measure her BP and say it.'], has: (r) => !!r.systolic },
    { key: 'weight', hi: 'वज़न', en: 'Weight', ask: ['आज उनका वज़न कितना है?', 'What is her weight today?'], has: (r) => !!r.weight },
    { key: 'baby', hi: 'बच्चे की हलचल', en: 'Baby moving', ask: ['क्या बच्चा पहले जितना हिल रहा है?', 'Is the baby moving as much as before?'], has: sym('fetalMovementNormal', 'reducedFetalMovement'), when: (p) => (p?.weeks || 0) >= 20 },
    { key: 'bleeding', hi: 'खून / पानी', en: 'Bleeding or fluid', ask: ['क्या खून या पानी आया है?', 'Any bleeding or leaking fluid?'], has: sym('bleeding', 'fluidLeak') },
    { key: 'head', hi: 'सिर दर्द / धुंधला', en: 'Headache or vision', ask: ['सिर में दर्द या आँखों के आगे धुंधला दिखता है?', 'Any headache or blurred vision?'], has: sym('headache', 'blurredVision') },
    { key: 'swelling', hi: 'सूजन', en: 'Swelling', ask: ['हाथ, पैर या चेहरे पर सूजन है?', 'Any swelling of the hands, feet or face?'], has: sym('swelling') },
  ],
  imm: [
    { key: 'vaccines', hi: 'टीके', en: 'Vaccines given', ask: ['आज कौन से टीके लगे?', 'Which vaccines were given today?'], has: (r) => r.vaccines?.some((v) => v.given) },
    { key: 'feeding', hi: 'दूध पीना', en: 'Feeding', ask: ['क्या बच्चा ठीक से दूध पी रहा है?', 'Is the child feeding well?'], has: said(/doodh|dudh|दूध|feed|khana|खाना/i) },
    { key: 'fever', hi: 'बुखार', en: 'Fever', ask: ['क्या बच्चे को बुखार है?', 'Does the child have a fever?'], has: said(/bukhar|बुखार|fever|garam|गरम/i) },
    { key: 'breathing', hi: 'साँस', en: 'Breathing', ask: ['क्या साँस तेज़ चल रही है?', 'Is the child breathing fast?'], has: said(/saa?ns|साँस|सांस|breath/i) },
  ],
  ncd: [
    { key: 'bp', hi: 'BP', en: 'BP', ask: ['BP नापिए और बोलिए।', 'Measure the BP and say it.'], has: (r) => !!r.systolic, when: (_p, due) => /bp/i.test(due) },
    { key: 'sugar', hi: 'शुगर', en: 'Sugar', ask: ['शुगर जाँचिए और बोलिए।', 'Check the sugar and say it.'], has: (r) => !!r.sugar, when: (_p, due) => /sugar/i.test(due) },
    { key: 'meds', hi: 'दवाई', en: 'Medicines', ask: ['क्या दवाई रोज़ ले रहे हैं?', 'Are they taking the medicines every day?'], has: said(/dawai|dawa|दवा|goli|गोली|medicine|tablet/i) },
    { key: 'symptoms', hi: 'तकलीफ़', en: 'Any problems', ask: ['सीने में दर्द, चक्कर या कोई और तकलीफ़?', 'Any chest pain, dizziness or other problem?'], has: said(/dard|दर्द|takleef|तकलीफ|chakkar|चक्कर|theek|ठीक|pain|problem/i) },
  ],
};

export function checklist(kind, record, text, patient, due = '') {
  return CHECKLIST[kind].filter((i) => !i.when || i.when(patient, due)).map((i) => ({ ...i, done: Boolean(i.has(record || {}, text)) }));
}

// Something was said, but nothing on the checklist or in the rules was picked up from it.
export function looksOffTopic(text, items, other = []) {
  return (text || '').replace(/\s+/g, '').length > 25 && !items.some((i) => i.done) && !other.length;
}

// ---- AI understanding (Sarvam, when the server has the key) ----

// Sends what was said ~1 s after it stops changing; returns the latest understanding and whether a call is out.
export function useUnderstand({ on, kind, said, missing, known }) {
  const [res, setRes] = useState(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const seq = useRef(0);
  useEffect(() => {
    if (!on || !said.trim()) { setBusy(false); return undefined; }
    const my = ++seq.current;
    setBusy(true);
    const id = setTimeout(async () => {
      try {
        const r = await fetch(`${import.meta.env.BASE_URL}api/coach`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ kind, said, missing, known }),
        });
        if (!r.ok) throw new Error(String(r.status));
        const j = await r.json();
        if (my === seq.current) { setRes(j); setFailed(false); }
      } catch { if (my === seq.current) setFailed(true); }
      if (my === seq.current) setBusy(false);
    }, 900);
    return () => clearTimeout(id);
  }, [on, said]); // eslint-disable-line react-hooks/exhaustive-deps
  return { res, busy, failed };
}

// Pregnancy visit: AI fills what the word lists missed. Numbers the rules already read win; AI adds signs
// the lists did not catch, and keeps every other complaint in record.other so nothing she says is dropped.
export function mergeAncAi(record, res) {
  if (!res) return record;
  const out = { ...record, symptoms: { ...record.symptoms } };
  for (const f of ['systolic', 'diastolic', 'weight', 'sugar']) if (!out[f] && res.vitals?.[f]) out[f] = res.vitals[f];
  for (const k of res.signs || []) if (!out.symptoms[k]?.present) out.symptoms[k] = { key: k, present: true, phrase: '', source: 'ai' };
  for (const k of res.denied || []) if (!out.symptoms[k]) out.symptoms[k] = { key: k, present: false, phrase: '', source: 'ai' };
  out.other = res.complaints || [];
  return out;
}

// Vaccine / BP-sugar visit: same idea on the care record (signs is a flat object of true values).
export function mergeCareAi(record, res) {
  if (!res) return record;
  const out = { ...record, signs: { ...record.signs } };
  for (const f of ['systolic', 'diastolic', 'sugar']) if (!out[f] && res.vitals?.[f]) out[f] = res.vitals[f];
  for (const k of res.signs || []) out.signs[k] = true;
  out.other = res.complaints || [];
  return out;
}
