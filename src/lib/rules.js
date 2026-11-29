// Deterministic danger-sign engine for antenatal home visits.
// The AI never decides the alert level: these fixed rules do, so every alert is explainable.
// Clinical decision support only. Alerts say "sambhavit" (possible) and advise referral, not treatment.

const has = (r, key) => Boolean(r.symptoms?.[key]?.present);
const answered = (r, key) => r.symptoms?.[key] !== undefined;

const severeBP = (r) => (r.systolic >= 160) || (r.diastolic >= 110);
const raisedBP = (r) => (r.systolic >= 140) || (r.diastolic >= 90);
const faceOrHandSwelling = (r) => has(r, 'swelling') && (r.symptoms.swelling.sites || []).some((s) => s === 'face' || s === 'hands');
const feetOnlySwelling = (r) => has(r, 'swelling') && !faceOrHandSwelling(r);

const bpText = (r) => `BP ${r.systolic}/${r.diastolic}`;

// Each rule: id, level, condition, what triggered it (Hindi and English), suspected condition.
export const RULES = [
  {
    id: 'severe-bp', level: 'red', condition: 'preeclampsia',
    when: severeBP,
    why: (r) => ({ hi: `${bpText(r)} बहुत ज़्यादा है`, en: `${bpText(r)} is severely raised` }),
  },
  {
    id: 'bp-with-symptoms', level: 'red', condition: 'preeclampsia',
    when: (r) => raisedBP(r) && (has(r, 'headache') || has(r, 'blurredVision') || has(r, 'epigastricPain') || faceOrHandSwelling(r)),
    why: (r) => {
      const s = [
        has(r, 'headache') && ['सिर दर्द', 'headache'],
        has(r, 'blurredVision') && ['धुंधला दिखना', 'blurred vision'],
        has(r, 'epigastricPain') && ['पेट के ऊपर दर्द', 'upper stomach pain'],
        faceOrHandSwelling(r) && ['चेहरे/हाथ पर सूजन', 'face or hand swelling'],
      ].filter(Boolean);
      return { hi: `${bpText(r)} + ${s.map((x) => x[0]).join(' + ')}`, en: `${bpText(r)} with ${s.map((x) => x[1]).join(', ')}` };
    },
  },
  { id: 'bleeding', level: 'red', condition: 'bleeding', when: (r) => has(r, 'bleeding'), why: () => ({ hi: 'खून आना', en: 'Vaginal bleeding' }) },
  { id: 'convulsions', level: 'red', condition: 'eclampsia', when: (r) => has(r, 'convulsions'), why: () => ({ hi: 'दौरा / झटके', en: 'Convulsions' }) },
  { id: 'fluid', level: 'red', condition: 'membranes', when: (r) => has(r, 'fluidLeak'), why: () => ({ hi: 'पानी जाना', en: 'Leaking fluid' }) },
  { id: 'fetal', level: 'red', condition: 'fetal', when: (r) => has(r, 'reducedFetalMovement'), why: () => ({ hi: 'बच्चा कम हिल रहा है', en: 'Reduced fetal movement' }) },
  { id: 'breath', level: 'red', condition: 'breath', when: (r) => has(r, 'breathless'), why: () => ({ hi: 'साँस फूलना', en: 'Breathlessness' }) },
  { id: 'high-fever', level: 'red', condition: 'infection', when: (r) => has(r, 'highFever'), why: () => ({ hi: 'तेज़ बुखार', en: 'High fever' }) },
  {
    id: 'raised-bp', level: 'amber', condition: 'hypertension',
    when: (r) => raisedBP(r) && !severeBP(r),
    why: (r) => ({ hi: `${bpText(r)} बढ़ा हुआ है`, en: `${bpText(r)} is raised` }),
  },
  // National GDM guideline (MoHFW, DIPSI): 75 g OGTT, 2-hour plasma glucose of 140 mg/dL or more.
  {
    id: 'gdm', level: 'amber', condition: 'gdm',
    when: (r) => r.sugar >= 140,
    why: (r) => ({ hi: `शुगर ${r.sugar} (2 घंटे, 75 ग्राम OGTT) 140 या ज़्यादा: MO को भेजिए`, en: `Sugar ${r.sugar} at 2 hours (75 g OGTT) is 140 or more: refer to the medical officer` }),
  },
  { id: 'feet-swelling', level: 'amber', condition: 'oedema', when: feetOnlySwelling, why: () => ({ hi: 'पैरों में सूजन', en: 'Swelling of feet' }) },
  { id: 'fever', level: 'amber', condition: 'infection', when: (r) => has(r, 'fever'), why: () => ({ hi: 'बुखार', en: 'Fever' }) },
];

const CONDITION_TITLE = {
  preeclampsia: { hi: 'संभावित प्रीएक्लेम्पसिया', en: 'Possible preeclampsia' },
  eclampsia: { hi: 'संभावित एक्लेम्पसिया', en: 'Possible eclampsia' },
  bleeding: { hi: 'गर्भावस्था में खून आना', en: 'Bleeding in pregnancy' },
  membranes: { hi: 'संभावित पानी की थैली फटना', en: 'Possible rupture of membranes' },
  fetal: { hi: 'बच्चे की हलचल कम', en: 'Reduced fetal movement' },
  breath: { hi: 'साँस की तकलीफ़', en: 'Breathing difficulty' },
  infection: { hi: 'संभावित संक्रमण', en: 'Possible infection' },
  hypertension: { hi: 'BP बढ़ा हुआ', en: 'Raised blood pressure' },
  oedema: { hi: 'पैरों में सूजन', en: 'Swelling of feet' },
  gdm: { hi: 'संभावित गर्भकालीन मधुमेह (GDM)', en: 'Possible gestational diabetes (GDM)' },
};

// Follow-up questions the ASHA should ask, each tied to a symptom it confirms or rules out.
export const FOLLOWUPS = {
  hypertension: [
    { key: 'blurredVision', hi: 'क्या आँखों के आगे धुंधला दिखता है?', en: 'Is her vision blurred?' },
    { key: 'epigastricPain', hi: 'क्या पेट के ऊपर दर्द है?', en: 'Does she have upper stomach pain?' },
    { key: 'faceSwelling', hi: 'क्या चेहरे या हाथों पर सूजन है?', en: 'Is her face or are her hands swollen?' },
    { key: 'headache', hi: 'क्या सिर में तेज़ दर्द है?', en: 'Does she have a severe headache?' },
  ],
};

export function evaluate(record) {
  const hits = RULES.filter((rule) => {
    if (rule.level === 'amber' && rule.id === 'raised-bp' && RULES.some((x) => x.level === 'red' && x.condition === 'preeclampsia' && x.when(record))) return false;
    return rule.when(record);
  });
  const level = hits.some((h) => h.level === 'red') ? 'red' : hits.length ? 'amber' : 'green';
  const top = hits.find((h) => h.level === level);
  const title = top ? CONDITION_TITLE[top.condition] : { hi: 'कोई खतरे का संकेत नहीं मिला', en: 'No danger sign found' };
  return {
    level,
    title,
    reasons: hits.map((h) => ({ id: h.id, level: h.level, ...h.why(record) })),
    followups: pendingFollowups(record),
  };
}

// Ask only the questions not already answered, and only when BP is raised.
export function pendingFollowups(record) {
  if (!raisedBP(record)) return [];
  return FOLLOWUPS.hypertension.filter((q) => {
    if (q.key === 'faceSwelling') return !faceOrHandSwelling(record) && !('faceSwelling' in (record.answered || {}));
    return !answered(record, q.key);
  });
}

// Record a yes/no answer to a follow-up question, then re-run the rules.
export function answerFollowup(record, key, yes) {
  const next = { ...record, symptoms: { ...record.symptoms }, answered: { ...(record.answered || {}), [key]: yes } };
  if (key === 'faceSwelling') {
    const prev = next.symptoms.swelling || { key: 'swelling', phrase: 'follow-up', source: 'asha', sites: [] };
    if (yes) next.symptoms.swelling = { ...prev, present: true, sites: [...new Set([...(prev.sites || []), 'face'])] };
  } else {
    next.symptoms[key] = { key, present: yes, phrase: yes ? 'हाँ (follow-up)' : 'नहीं (follow-up)', source: 'asha' };
  }
  return next;
}

export const ACTION = {
  red: { hi: 'आज ही FRU भेजिए और 108 पर कॉल कीजिए।', en: 'Refer to FRU today and call 108.' },
  amber: { hi: '2 से 3 दिन में दोबारा जाँच कीजिए।', en: 'Recheck in 2 to 3 days.' },
  green: { hi: 'अगली नियमित जाँच पर मिलिए।', en: 'Continue routine antenatal visits.' },
};
