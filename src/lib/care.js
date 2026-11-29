// Child vaccine visits and BP / sugar follow-ups: parse what the ASHA says, then fixed rules decide red, amber or green.
// Same idea as the pregnancy engine: deterministic, every alert names its reason, never a diagnosis, always refer.
import { normalise, parseVitals, clauses } from './extract.js';
import { NEGATION, SYMPTOM_BY_KEY } from './lexicon.js';

// Signs the ASHA might report. Each regex covers Hinglish, Devanagari and English (Sarvam translates other languages).
export const CARE_SIGNS = {
  // WHO / IMNCI general danger signs in a sick child, plus fever.
  notFeeding: { en: 'Not feeding', hi: 'दूध नहीं पी रहा', re: /((doodh|dudh|दूध|feed|khana|खाना).{0,12}(nahi|nahin|नहीं|band|बंद|na)\s*(pee|pi|पी|le|ले|kha|खा))|not (feeding|drinking|breastfeeding)|stopped (feeding|drinking)/i },
  vomitsAll: { en: 'Vomits everything', hi: 'सब कुछ उल्टी', re: /((sab|har|सब|हर).{0,10}(ulti|उल्टी))|vomit\w* everything/i },
  convulsions: { en: 'Fits / convulsions', hi: 'झटके / दौरा', re: SYMPTOM_BY_KEY.convulsions.re },
  lethargic: { en: 'Very drowsy or unconscious', hi: 'बहुत सुस्त / बेहोश', re: /(bahut sust|बहुत सुस्त|sust|सुस्त|behosh|बेहोश|uth nahi|jag nahi|lethargic|unconscious|very drowsy|limp)/i },
  fastBreathing: { en: 'Fast or difficult breathing', hi: 'साँस तेज़ / तकलीफ़', re: /((saa?ns?|साँस|सांस)\s*(tez|तेज़?|phool|फूल|ki takleef|की तकलीफ))|fast breathing|difficult(y)? (in )?breathing|breathless|short(ness)? of breath/i },
  fever: { en: 'Fever', hi: 'बुखार', re: SYMPTOM_BY_KEY.fever.re },
  // Emergency signs in an adult with high BP or diabetes.
  chestPain: { en: 'Chest pain', hi: 'सीने में दर्द', re: /((seene|सीने|chhati|chhaati|छाती).{0,6}(me|mein|में)?\s*(dard|दर्द))|chest pain/i },
  oneSideWeak: { en: 'Weakness on one side', hi: 'एक तरफ़ कमज़ोरी', re: /((ek|एक)\s*(taraf|तरफ़?|side).{0,12}(kamzori|कमज़ोरी|कमजोरी|sunn|सुन्न))|lakwa|लकवा|weakness (on|in) one side|one.sided weakness|face droop/i },
  slurred: { en: 'Slurred speech', hi: 'बोलने में तकलीफ़', re: /(bol nahi pa|बोल नहीं पा|zubaan ladkhada|ज़ुबान लड़खड़ा|ladkhada|slurred)/i },
  faint: { en: 'Fainting or confusion', hi: 'बेहोशी / उलझन', re: /(behosh|बेहोश|gir gay|गिर गय|faint|confus|unconscious)/i },
  severeHeadache: { en: 'Severe headache', hi: 'तेज़ सिर दर्द', re: /((bahut|बहुत|tez|तेज़?)\s*(sar|sir|सर|सिर)?\s*(me|mein|में)?\s*(dard|दर्द))|severe headache/i },
  offMeds: { en: 'Stopped medicines', hi: 'दवा बंद', re: /((dawai|dawa|दवाई|दवा|goli|गोली|medicine).{0,14}(band|बंद|chhod|छोड़|nahi le|नहीं ले))|stopped (the )?(medicine|tablets)/i },
};

const SUGAR_RE = /(?:sugar|shugar|शुगर|glucose|ग्लूकोज़?)\D{0,12}(\d{2,3})/i;

// A sign counts only if it's said in a clause without a "no"/"not", like the pregnancy engine.
function found(text, re) {
  return clauses(text).some((c) => re.test(c) && !NEGATION.test(c.replace(re, '')));
}

// Vaccine names as the ASHA says them: "Penta-1", "penta ek", "MR 1", "Rota", "DPT booster".
const vaccineKey = (name) => name.toLowerCase().split(/[\s-]/)[0];
const VACC_RE = { penta: /penta|पेंटा/i, opv: /opv|polio|पोलियो|ओपीवी/i, rota: /rota|रोटा/i, mr: /\bmr\b|measles|एमआर|खसरा/i, dpt: /dpt|डीपीटी/i, bcg: /bcg|बीसीजी/i, ipv: /ipv/i, pcv: /pcv/i };

export function buildCareRecord(type, text, due = '') {
  const t = normalise(text);
  const signs = {};
  const keys = type === 'imm' ? ['notFeeding', 'vomitsAll', 'convulsions', 'lethargic', 'fastBreathing', 'fever'] : ['chestPain', 'oneSideWeak', 'slurred', 'faint', 'severeHeadache', 'fastBreathing', 'offMeds'];
  for (const k of keys) if (found(t, CARE_SIGNS[k].re)) signs[k] = true;
  const rec = { type, text, signs };
  if (type === 'imm') {
    // shortcut: a due vaccine counts as given when named in a clause without "nahi"; a pilot should confirm each dose by voice.
    const list = due.split(/,\s*/).filter(Boolean);
    rec.vaccines = list.map((name) => {
      const re = VACC_RE[vaccineKey(name)] || new RegExp(vaccineKey(name), 'i');
      return { name, given: found(t, re) };
    });
  } else {
    const v = parseVitals(t);
    if (v.systolic) { rec.systolic = v.systolic; rec.diastolic = v.diastolic; }
    const s = t.match(SUGAR_RE);
    if (s) rec.sugar = Number(s[1]);
  }
  return rec;
}

const LEVELS = ['green', 'amber', 'red'];
const worst = (a, b) => (LEVELS.indexOf(a) >= LEVELS.indexOf(b) ? a : b);

// Cut-offs to be reviewed by a clinician before any pilot. Amber matches NP-NCD screening (BP 140/90, random sugar 140).
export const NCD_LIMITS = { bpRed: [180, 110], bpAmber: [140, 90], sugarRedHigh: 400, sugarRedLow: 70, sugarAmber: 140 };

export function evaluateCare(rec) {
  const reasons = [];
  let level = 'green';
  const add = (lvl, en, hi) => { level = worst(level, lvl); reasons.push({ level: lvl, en, hi }); };
  const sign = (k) => CARE_SIGNS[k];

  if (rec.type === 'imm') {
    for (const k of ['notFeeding', 'vomitsAll', 'convulsions', 'lethargic', 'fastBreathing']) if (rec.signs[k]) add('red', `${sign(k).en}: a danger sign in a child`, `${sign(k).hi}: बच्चे में खतरे का संकेत`);
    if (rec.signs.fever) add('amber', 'Fever: check again tomorrow; refer if it lasts or the child gets worse', 'बुखार: कल फिर देखिए');
    const pending = rec.vaccines.filter((v) => !v.given).map((v) => v.name);
    if (pending.length && level === 'green') add('amber', `Still due: ${pending.join(', ')}`, `बाकी टीके: ${pending.join(', ')}`);
  } else {
    const { systolic: s, diastolic: d, sugar } = rec;
    const L = NCD_LIMITS;
    for (const k of ['chestPain', 'oneSideWeak', 'slurred', 'faint']) if (rec.signs[k]) add('red', `${sign(k).en}: possible heart attack or stroke sign`, `${sign(k).hi}: दिल या लकवे का संकेत हो सकता है`);
    if (s && (s >= L.bpRed[0] || d >= L.bpRed[1])) add('red', `BP ${s}/${d} is very high`, `BP ${s}/${d} बहुत ज़्यादा`);
    else if (s && (s >= L.bpAmber[0] || d >= L.bpAmber[1])) add('amber', `BP ${s}/${d} is high`, `BP ${s}/${d} ज़्यादा`);
    if (sugar && (sugar >= L.sugarRedHigh || sugar <= L.sugarRedLow)) add('red', `Sugar ${sugar} is dangerously ${sugar <= L.sugarRedLow ? 'low' : 'high'}`, `शुगर ${sugar} खतरनाक`);
    else if (sugar && sugar >= L.sugarAmber) add('amber', `Sugar ${sugar} is high`, `शुगर ${sugar} ज़्यादा`);
    if (rec.signs.severeHeadache && level !== 'green') add('amber', 'Severe headache with high readings', 'तेज़ सिर दर्द');
    if (rec.signs.offMeds) add('amber', 'Has stopped the medicines', 'दवा बंद कर दी है');
  }
  return { level, reasons, action: CARE_ACTION[rec.type][level] };
}

export const CARE_ACTION = {
  imm: {
    red: { en: 'Take the child to the health centre today. Call 108 if the child has fits or cannot wake.', hi: 'बच्चे को आज ही स्वास्थ्य केंद्र ले जाइए। झटके या बेहोशी हो तो 108 पर कॉल कीजिए।' },
    amber: { en: 'Visit again in 1 to 2 days; finish the due vaccines at the next session.', hi: '1-2 दिन में फिर देखिए; बाकी टीके अगले सत्र में लगवाइए।' },
    green: { en: 'All due vaccines given. Next dose at the scheduled session.', hi: 'सब टीके लग गए। अगला टीका तय सत्र में।' },
  },
  ncd: {
    red: { en: 'Send to hospital today. Call 108 for chest pain or stroke signs.', hi: 'आज ही अस्पताल भेजिए। सीने में दर्द या लकवे के संकेत पर 108 पर कॉल कीजिए।' },
    amber: { en: 'Refer to the PHC or CHO this week for a check and medicine review.', hi: 'इस हफ़्ते PHC या CHO के पास जाँच के लिए भेजिए।' },
    green: { en: 'Readings in range. Keep taking the medicines; next check next month.', hi: 'रीडिंग ठीक है। दवा जारी रखिए; अगली जाँच अगले महीने।' },
  },
};
