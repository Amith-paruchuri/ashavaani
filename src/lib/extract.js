// Turns spoken Hindi / Hinglish transcripts into a structured antenatal visit record.
// Pure functions, no network, no keys: this is the core that must always work.
import { SYMPTOMS, SWELLING_SITES, FETAL_NORMAL, NEGATION } from './lexicon.js';

const DEV_DIGITS = { '०': 0, '१': 1, '२': 2, '३': 3, '४': 4, '५': 5, '६': 6, '७': 7, '८': 8, '९': 9 };

// Hindi number words that commonly appear in BP and weight readings.
const NUM_WORDS = {
  ek: 1, एक: 1, do: 2, दो: 2, teen: 3, तीन: 3, chaar: 4, char: 4, चार: 4, paanch: 5, पांच: 5, पाँच: 5,
  das: 10, dus: 10, दस: 10, bees: 20, बीस: 20, tees: 30, तीस: 30, chaalis: 40, chalis: 40, चालीस: 40,
  pachaas: 50, pachas: 50, पचास: 50, saath: 60, sath: 60, साठ: 60, sattar: 70, सत्तर: 70,
  assi: 80, अस्सी: 80, nabbe: 90, nabbe: 90, नब्बे: 90,
};
const HUNDRED = /^(sau|सौ)$/i;

export function normaliseDigits(text) {
  return text.replace(/[०-९]/g, (d) => String(DEV_DIGITS[d]));
}

// "ek sau pachaas" -> "150", "sau" -> "100". Leaves other words alone.
export function wordsToNumbers(text) {
  const tokens = text.split(/(\s+)/);
  const out = [];
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i].toLowerCase();
    if (HUNDRED.test(t)) {
      // Was the previous word a multiplier like "ek" or "do"?
      let base = 100;
      const prevIdx = out.length - 2;
      if (prevIdx >= 0 && NUM_WORDS[out[prevIdx]?.toLowerCase()] && NUM_WORDS[out[prevIdx].toLowerCase()] < 10) {
        base = NUM_WORDS[out[prevIdx].toLowerCase()] * 100;
        out.splice(prevIdx, 2);
      }
      // Is the next word a tens value, e.g. "sau pachaas"?
      const next = tokens[i + 2]?.toLowerCase();
      if (next && NUM_WORDS[next] && NUM_WORDS[next] >= 10) {
        out.push(String(base + NUM_WORDS[next]));
        i += 2;
      } else {
        out.push(String(base));
      }
      continue;
    }
    out.push(tokens[i]);
  }
  return out.join('');
}

export function normalise(text) {
  return wordsToNumbers(normaliseDigits(text || '')).replace(/\s+/g, ' ').trim();
}

const BP_RE = /(\d{2,4})\s*(?:\/|by|bye|बाय|बाई|upar|ऊपर|over|ओवर|bata|बटा|on|पर)\s*(\d{2,4})/i;
const WEIGHT_RE = /(\d{2,3}(?:\.\d)?)\s*(?:kilo|kg|किलो|केजी|kilogram)/i;
const WEEKS_RE = /(\d{1,2})\s*(?:hafte|hafta|हफ्ते|हफ़्ते|हफ्ता|week)/i;
const SUGAR_RE = /(?:sugar|shugar|शुगर|glucose|ग्लूकोज़?|ogtt)\D{0,16}(\d{2,3})/i;
const MONTHS_RE = /(\d)\s*(?:mahine|mahina|महीने|महीना|month)/i;

export function parseVitals(text) {
  const t = normalise(text);
  const v = {};
  const bp = t.match(BP_RE);
  if (bp) { v.systolic = Number(bp[1]); v.diastolic = Number(bp[2]); }
  const w = t.match(WEIGHT_RE);
  if (w) v.weight = Number(w[1]);
  // Blood sugar; in pregnancy this is the 2-hour value of the 75 g OGTT ("sugar 2 ghante baad 152").
  const sg = t.replace(/2\s*(?:ghante|घंटे|घण्टे|hours?|hrs?)/gi, ' ').match(SUGAR_RE);
  if (sg) v.sugar = Number(sg[1]);
  const wk = t.match(WEEKS_RE);
  if (wk) v.weeks = Number(wk[1]);
  else {
    const m = t.match(MONTHS_RE);
    if (m) v.weeks = Math.round(Number(m[1]) * 4.3);
  }
  return v;
}

// Split speech into short clauses so "khoon nahi aa raha" negates only bleeding.
export const CLAUSE_SPLIT = /[,.।|!?]|\s(?:aur|और|lekin|लेकिन|par|पर|magar|मगर|but|and)\s/i;
export function clauses(text) {
  return normalise(text)
    .split(CLAUSE_SPLIT)
    .map((c) => c.trim())
    .filter(Boolean);
}

// Returns symptom findings with the original spoken phrase kept next to the standard term.
export function parseSymptoms(text, source) {
  const found = {};
  for (const clause of clauses(text)) {
    const negated = NEGATION.test(clause);
    for (const s of SYMPTOMS) {
      const m = clause.match(s.re);
      if (!m) continue;
      // Reduced fetal movement already contains "nahi"; never treat it as negated.
      const present = s.key === 'reducedFetalMovement' ? true : !negated;
      if (s.key === 'fever' && found.highFever) continue;
      found[s.key] = { key: s.key, present, phrase: clause, source };
    }
    if (FETAL_NORMAL.test(clause)) found.fetalMovementNormal = { key: 'fetalMovementNormal', present: true, phrase: clause, source };
  }
  if (found.highFever) delete found.fever;
  // Swelling location: collect every site mentioned in the swelling clause.
  if (found.swelling?.present) {
    found.swelling.sites = SWELLING_SITES.filter((s) => s.re.test(found.swelling.phrase)).map((s) => s.key);
  }
  return found;
}

export const LIMITS = {
  systolic: [60, 260], diastolic: [30, 160], weight: [25, 150], weeks: [4, 44],
};

// Flags values that cannot be real, so the app asks again instead of saving them.
export function checkPlausibility(v) {
  const issues = [];
  for (const [k, [lo, hi]] of Object.entries(LIMITS)) {
    if (v[k] != null && (v[k] < lo || v[k] > hi)) issues.push({ field: k, value: v[k] });
  }
  if (v.systolic && v.diastolic && v.diastolic >= v.systolic) issues.push({ field: 'diastolic', value: v.diastolic });
  return issues;
}

// Merge the woman's words and the ASHA's findings into one record.
export function buildRecord({ womanText = '', ashaText = '', base = {} }) {
  const vitals = { ...parseVitals(womanText), ...parseVitals(ashaText) };
  const symptoms = { ...parseSymptoms(womanText, 'mahila'), ...mergeAsha(parseSymptoms(ashaText, 'asha')) };
  return { ...base, ...vitals, symptoms, issues: checkPlausibility(vitals), womanText, ashaText };
}

// ASHA's observation wins over the woman's report when both mention the same sign.
function mergeAsha(asha) { return asha; }

// Voice correction: "Nahi, BP 140 by 100" updates only what was spoken.
export function applyCorrection(record, text) {
  const v = parseVitals(text);
  const s = parseSymptoms(text, 'asha');
  const next = { ...record, ...v, symptoms: { ...record.symptoms, ...s } };
  next.issues = checkPlausibility(next);
  return next;
}

export function presentSymptoms(record) {
  return Object.values(record.symptoms || {}).filter((s) => s.present && s.key !== 'fetalMovementNormal');
}
