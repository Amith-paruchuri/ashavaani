// Local symptom words (Hindi, Hinglish, Devanagari) mapped to standard clinical terms.
// Each entry: key, English label, Hindi label, and regex patterns that match spoken phrases.
// Chrome's hi-IN recognition mostly returns Devanagari, so every pattern covers both scripts.

export const SYMPTOMS = [
  {
    key: 'headache', en: 'Headache', hi: 'सिर दर्द',
    re: /(sar|sir|सर|सिर)\s*(me|mein|में|मे)?\s*(bahut|बहुत|tez|तेज़?|bhaari|भारी)?\s*(dard|दर्द)|headache|head (is )?(hurting|aching|pain)/i,
  },
  {
    key: 'blurredVision', en: 'Blurred vision', hi: 'धुंधला दिखना',
    re: /(dhundh?a?la|dhundhla|धुंधला|धुँधला|धुंधलापन|andhera|अंधेरा|अँधेरा|blurr?(ed|y)?|kam dikh|कम दिख)/i,
  },
  {
    key: 'swelling', en: 'Swelling', hi: 'सूजन',
    re: /(soo?jan|sujan|सूजन|सुजन|sooj|सूज|soj|swell|swoll)/i,
  },
  {
    key: 'dizziness', en: 'Dizziness', hi: 'चक्कर',
    re: /(chakk?ar|चक्कर|dizz)/i,
  },
  {
    key: 'epigastricPain', en: 'Upper stomach pain', hi: 'पेट के ऊपर दर्द',
    re: /(pet ke upar|पेट के ऊपर|पेट में ऊपर|ऊपर पेट|chhati ke neeche|छाती के नीचे|upper (stomach|abdomen|abdominal)|(stomach|abdomen|abdominal) pain)/i,
  },
  {
    key: 'bleeding', en: 'Vaginal bleeding', hi: 'खून आना',
    re: /(khoo?n|खून|ख़ून|rakt|रक्त|bleed)/i,
  },
  {
    key: 'fluidLeak', en: 'Leaking fluid', hi: 'पानी जाना',
    re: /((paani|pani|पानी)\s*(ja|aa|gir|nikal|jaa|जा|आ|गिर|निकल))|leak/i,
  },
  {
    key: 'reducedFetalMovement', en: 'Reduced fetal movement', hi: 'बच्चा कम हिलना',
    re: /((bach?ch?a|बच्चा|बच्चे|baby).{0,15}(kam|कम|nahi|nahin|नहीं|नही)\s*(hil|हिल|ghoom|घूम))|((halchal|हलचल|harkat|हरकत).{0,10}(kam|कम|nahi|नहीं|band|बंद))|(baby.{0,20}(moving|kick)\w* (less|very little))|((less|reduced|no) (fetal |baby )?movement)/i,
  },
  {
    key: 'highFever', en: 'High fever', hi: 'तेज़ बुखार',
    re: /(tez|तेज|तेज़|bahut|बहुत|high)\s*(bukh?aa?r|बुखार|बुख़ार|fever)/i,
  },
  {
    key: 'fever', en: 'Fever', hi: 'बुखार',
    re: /(bukh?aa?r|बुखार|बुख़ार|fever)/i,
  },
  {
    key: 'breathless', en: 'Breathlessness', hi: 'साँस फूलना',
    re: /((saa?ns?|साँस|सांस)\s*(phool|फूल|nahi|नहीं|लेने में|lene me|ki takleef|की तकलीफ))|breathless|short(ness)? of breath/i,
  },
  {
    key: 'convulsions', en: 'Convulsions', hi: 'दौरा / झटके',
    re: /(daura|दौरा|dauraa|jhatk|झटक|mirgi|मिर्गी|behosh|बेहोश|fits?\b|convuls|seizure)/i,
  },
  {
    key: 'vomiting', en: 'Vomiting', hi: 'उल्टी',
    re: /(ulti|उल्टी|उलटी|vomit)/i,
  },
  {
    key: 'lessUrine', en: 'Reduced urine', hi: 'पेशाब कम',
    re: /(peshab|pesaab|पेशाब).{0,10}(kam|कम)/i,
  },
];

// Where the swelling is. Face or hands matter clinically; feet alone is common.
export const SWELLING_SITES = [
  { key: 'face', hi: 'चेहरा', re: /(chehr|चेहर|मुँह|मुंह|muh|aankh ke neeche|face)/i },
  { key: 'hands', hi: 'हाथ', re: /(haath|हाथ|hand|ungli|उंगली)/i },
  { key: 'feet', hi: 'पैर', re: /(pair|pairon|पैर|पैरों|पांव|पाँव|feet|foot|leg)/i },
];

export const FETAL_NORMAL = /(bach?ch?a|बच्चा|बच्चे|baby).{0,14}(theek|thik|ठीक|achha|acha|अच्छा|sahi|सही).{0,8}(hil|हिल|ghoom|घूम)/i;

export const NEGATION = /(nahi|nahin|नहीं|नही|na hai|no\b|not\b)/i;
export const YES = /(haan|haa|han\b|हाँ|हां|हा\b|ji\b|जी|sahi|सही|theek|ठीक|yes|ok)/i;
export const NO = /(nahi|nahin|नहीं|नही|galat|गलत|no\b)/i;

export const SYMPTOM_BY_KEY = Object.fromEntries(SYMPTOMS.map((s) => [s.key, s]));
