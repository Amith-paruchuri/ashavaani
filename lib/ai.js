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

// Visit coach: spots talk that is not about the visit and suggests the next questions to ask.
// Decision support for running the conversation only; it never decides risk (the fixed rules do).
const COACH = `You help an ASHA (community health worker in rural India) run a home visit by voice.
You get what was said so far in a visit (Hindi, Hinglish or English) and the checklist items not covered yet.
1) offTopic: quote short parts that are not about the health of the woman or child or the visit itself (household chores, prices, TV, gossip, other people's matters). Greetings are fine. If everything is relevant, return [].
2) questions: up to 3 short, kind questions the ASHA should ask next, most important first: first follow up any danger sign that was mentioned (for example headache: ask about blurred vision and BP), then the missing checklist items. Prefer yes/no questions or ones with a single number. Simple village Hindi in Devanagari, plus English.
Never diagnose, never give medicine advice.
Reply with JSON only: {"offTopic":[{"quote":"...","why":"one short English reason"}],"questions":[{"hi":"...","en":"..."}]}`;

export function cleanCoach(raw) {
  let j;
  try { j = typeof raw === 'string' ? JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1)) : raw; } catch { return { offTopic: [], questions: [] }; }
  const off = Array.isArray(j?.offTopic) ? j.offTopic : [];
  const qs = Array.isArray(j?.questions) ? j.questions : [];
  return {
    offTopic: off.filter((o) => o && o.quote).slice(0, 3).map((o) => ({ quote: clip(o.quote, 120), why: clip(o.why, 160) })),
    questions: qs.filter((q) => q && (q.hi || q.en)).slice(0, 3).map((q) => ({ hi: clip(q.hi || q.en, 160), en: clip(q.en || q.hi, 160) })),
  };
}

export async function visitCoach({ kind, said, missing }, key) {
  const user = `Visit type: ${clip(kind, 40)}\nWhat was said:\n${clip(said, 3000)}\n\nNot covered yet: ${clip((missing || []).join(', '), 400) || 'nothing'}`;
  const r = await fetch('https://api.sarvam.ai/v1/chat/completions', {
    method: 'POST',
    headers: { 'api-subscription-key': key, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'sarvam-105b', reasoning_effort: null, temperature: 0.2, max_tokens: 600,
      response_format: { type: 'json_object' },
      messages: [{ role: 'system', content: COACH }, { role: 'user', content: user }],
    }),
  });
  if (!r.ok) throw new Error(`Sarvam ${r.status}: ${(await r.text()).slice(0, 200)}`);
  const j = await r.json();
  return cleanCoach(j.choices?.[0]?.message?.content || '');
}
