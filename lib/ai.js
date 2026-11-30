// AI second opinion on a visit, using Sarvam's chat model with the same SARVAM_API_KEY.
// The fixed rules stay the floor: the AI can only add concerns for the ASHA to check, never clear a rule's alert.

const SYSTEM = `You are a cautious maternal and child health assistant supporting an ASHA (community health worker) in rural India.
You get her visit notes (possibly Hindi, Hinglish or translated) and what fixed danger-sign rules already found.
Using MoHFW, IMNCI and WHO guidance, list only ADDITIONAL concerns the rules did not already name: danger signs, worrying combinations or trends, or something she should ask or measure next.
Sugar values are 2-hour 75 g OGTT unless stated otherwise: 140 mg/dL or more means possible GDM; below 140 is normal, so never raise it as a concern. Do not treat them as fasting values.
Each past reading is tagged with its own week: keep values with the week they were taken.
Never say a woman or child is fine, never cancel or soften a rule's alert, never give a diagnosis or drug doses.
"red" = refer to hospital today; "amber" = recheck soon or tell the ANM/MO.
Reply with JSON only: {"concerns":[{"level":"red"|"amber","sign":"short English phrase","why":"one plain sentence","ask":"one short question or check for the ASHA, or empty"}]}.
At most 4 concerns. If nothing to add, return {"concerns":[]}.`;

const clip = (s, n) => String(s || '').slice(0, n);

// The model overcalls normal sugar even when told not to, so this rule is enforced in code:
// with no 2-hour sugar of 140 or more in the notes, sugar concerns are dropped.
const SUGAR_NUM = /(?:sugar|shugar|शुगर|glucose|ogtt)\D{0,30}?(\d{2,3})/gi;
const SUGAR_WORD = /sugar|glucose|ogtt|gdm|diabet|glyc/i;
export function dropNormalSugar(concerns, notes) {
  const highSugar = [...String(notes || '').matchAll(SUGAR_NUM)].some((m) => Number(m[1]) >= 140);
  return highSugar ? concerns : concerns.filter((c) => !SUGAR_WORD.test(`${c.sign} ${c.why}`));
}

export function cleanOpinion(raw) {
  let j;
  try { j = typeof raw === 'string' ? JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1)) : raw; } catch { return { concerns: [] }; }
  const list = Array.isArray(j?.concerns) ? j.concerns : [];
  return {
    concerns: list.filter((c) => c && c.sign).slice(0, 4).map((c) => ({
      level: c.level === 'red' ? 'red' : 'amber',
      sign: clip(c.sign, 90), why: clip(c.why, 220), ask: clip(c.ask, 160),
    })),
  };
}

export async function secondOpinion({ kind, notes, found }, key) {
  const user = `Visit type: ${clip(kind, 40)}\nNotes:\n${clip(notes, 3000)}\n\nRules already found: ${clip(found, 800) || 'nothing'}`;
  const r = await fetch('https://api.sarvam.ai/v1/chat/completions', {
    method: 'POST',
    headers: { 'api-subscription-key': key, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'sarvam-105b',
      reasoning_effort: null,
      temperature: 0.1,
      max_tokens: 700,
      response_format: { type: 'json_object' },
      messages: [{ role: 'system', content: SYSTEM }, { role: 'user', content: user }],
    }),
  });
  if (!r.ok) throw new Error(`Sarvam ${r.status}: ${(await r.text()).slice(0, 200)}`);
  const j = await r.json();
  const { concerns } = cleanOpinion(j.choices?.[0]?.message?.content || '');
  return { concerns: dropNormalSugar(concerns, notes) };
}

// Visit understanding + coach: reads everything said in a visit, however it was said, and returns
// (1) numbers, (2) which known danger signs were reported or denied, (3) EVERY other health complaint,
// (4) talk that is not about health, (5) the next questions to ask. The fixed rules still decide the alert level.
const COACH = `You help an ASHA (community health worker in rural India) during a home visit.
You get everything said so far (Hindi, Hinglish or English, often messy speech-to-text), the visit type,
a list of known signs (key: meaning) and the checklist items not covered yet.
Return JSON only:
{"vitals":{"systolic":n|null,"diastolic":n|null,"weight":n|null,"sugar":n|null,"weeks":n|null},
 "signs":["known keys reported as present"],
 "denied":["known keys she clearly says she does not have"],
 "complaints":[{"en":"short English label","hi":"short Hindi label","detail":"duration or detail said about THIS complaint only (e.g. एक हफ़्ते से), in her words; never copy another complaint's duration; empty if not said"}],
 "offTopic":[{"quote":"...","why":"one short English reason"}],
 "questions":[{"hi":"...","en":"..."}]}
Rules:
- vitals: only numbers clearly said (BP "150 by 100" = 150/100; Hindi number words count). Otherwise null.
- signs/denied: map colloquial words and synonyms to the known keys. Use only keys from the list.
- complaints: EVERY other health complaint, symptom or worry mentioned that is not one of the known signs, for the woman, the child or anyone being visited: trouble sleeping, back pain, burning urine, cough, itching, weakness, constipation, sadness, worry, pain anywhere, and so on. Any health matter counts, even if unrelated to pregnancy. Never drop one.
- offTopic: only parts not about anyone's health, care, food, medicines or the visit (prices, TV, gossip, chores). Health complaints are NEVER off-topic. If everything is relevant, return [].
- questions: up to 3 short, kind questions, most important first: follow up any danger sign; then explore each new complaint (for example, trouble sleeping: since when, worry or sadness, breathless when lying down, waking to pass urine); then missing checklist items. Prefer yes/no or single-number questions. Simple village Hindi in Devanagari plus English.
- Never diagnose, never give medicine advice.`;

const num = (v, lo, hi) => { const n = Number(v); return Number.isFinite(n) && n >= lo && n <= hi ? Math.round(n * 10) / 10 : null; };

// The model sometimes hands one complaint another's duration ("दो दिन से" from the headache on the sleep complaint).
// A duration is kept only if, in what was said, it sits nearer this complaint than any other.
const DURATION = /(?:\d+|एक|दो|तीन|चार|पांच|पाँच|छह|सात|आठ|कुछ|ek|do|teen|char|paanch|kuch)\s*(?:दिनों|दिन|हफ़्तों|हफ्तों|हफ़्ते|हफ्ते|महीनों|महीने|साल|घंटे|dino|din|hafton|hafte|mahine|saal|ghante|days?|weeks?|months?|hours?)(?:\s*(?:से|se))?/gi;
const STOP = new Set(['में', 'से', 'है', 'हैं', 'को', 'की', 'का', 'के', 'करते', 'समय', 'होती', 'होता', 'नहीं', 'आती', 'आता', 'आना', 'बहुत', 'and', 'the', 'pain', 'with']);
export function fixDurations(complaints, said) {
  const text = String(said || '').toLowerCase();
  const at = (c) => {
    // the label's main word (its first real word, Hindi then English), so "कमर दर्द" is not found at the headache's "दर्द"
    const first = (t) => String(t || '').toLowerCase().split(/[\s,()/-]+/).find((w) => w.length >= 3 && !STOP.has(w));
    for (const w of [first(c.hi), first(c.en)]) { if (w && text.includes(w)) return text.indexOf(w); }
    return null;
  };
  const pos = complaints.map(at);
  const spans = [...text.matchAll(DURATION)].map((m) => ({ s: m[0].trim(), mid: m.index + m[0].length / 2 }));
  return complaints.map((c, i) => {
    if (pos[i] === null) return c;
    const hasDur = c.detail && new RegExp(DURATION.source, 'i').test(c.detail);
    const mine = spans.filter((d) => {
      let best = -1, bd = Infinity;
      pos.forEach((p, j) => { if (p !== null && Math.abs(p - d.mid) < bd) { bd = Math.abs(p - d.mid); best = j; } });
      return best === i;
    }).sort((a, b) => Math.abs(a.mid - pos[i]) - Math.abs(b.mid - pos[i]));
    if (hasDur) return { ...c, detail: mine.length ? mine[0].s : '' };
    return mine.length ? { ...c, detail: mine[0].s } : c; // the model missed a duration said right beside it
  });
}

export function cleanCoach(raw, knownKeys = null, said = '') {
  let j;
  const empty = { vitals: {}, signs: [], denied: [], complaints: [], offTopic: [], questions: [] };
  try { j = typeof raw === 'string' ? JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1)) : raw; } catch { return empty; }
  if (!j || typeof j !== 'object') return empty;
  const arr = (x) => (Array.isArray(x) ? x : []);
  const okKey = (k) => typeof k === 'string' && (!knownKeys || knownKeys.includes(k));
  const v = j.vitals || {};
  const vitals = {
    systolic: num(v.systolic, 60, 260), diastolic: num(v.diastolic, 30, 160),
    weight: num(v.weight, 25, 200), sugar: num(v.sugar, 30, 700), weeks: num(v.weeks, 1, 45),
  };
  if (!vitals.systolic || !vitals.diastolic) { vitals.systolic = null; vitals.diastolic = null; }
  return {
    vitals,
    signs: [...new Set(arr(j.signs).filter(okKey))],
    denied: [...new Set(arr(j.denied).filter(okKey))],
    complaints: fixDurations(arr(j.complaints).filter((c) => c && (c.en || c.hi)).slice(0, 8).map((c) => ({ en: clip(c.en || c.hi, 60), hi: clip(c.hi || c.en, 60), detail: clip(c.detail, 80) })), said),
    offTopic: arr(j.offTopic).filter((o) => o && o.quote).slice(0, 3).map((o) => ({ quote: clip(o.quote, 120), why: clip(o.why, 160) })),
    questions: arr(j.questions).filter((q) => q && (q.hi || q.en)).slice(0, 3).map((q) => ({ hi: clip(q.hi || q.en, 160), en: clip(q.en || q.hi, 160) })),
  };
}

export async function visitCoach({ kind, said, missing, known }, key) {
  const knownList = Array.isArray(known) ? known.slice(0, 30).map((k) => `${clip(k.key, 30)}: ${clip(k.en, 60)}`).join('; ') : '';
  const user = `Visit type: ${clip(kind, 40)}\nKnown signs: ${knownList || 'none'}\nNot covered yet: ${clip((missing || []).join(', '), 400) || 'nothing'}\n\nWhat was said:\n${clip(said, 3000)}`;
  const r = await fetch('https://api.sarvam.ai/v1/chat/completions', {
    method: 'POST',
    headers: { 'api-subscription-key': key, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'sarvam-105b', reasoning_effort: null, temperature: 0.1, max_tokens: 900,
      response_format: { type: 'json_object' },
      messages: [{ role: 'system', content: COACH }, { role: 'user', content: user }],
    }),
  });
  if (!r.ok) throw new Error(`Sarvam ${r.status}: ${(await r.text()).slice(0, 200)}`);
  const j = await r.json();
  return cleanCoach(j.choices?.[0]?.message?.content || '', Array.isArray(known) ? known.map((k) => k.key) : null, said);
}
