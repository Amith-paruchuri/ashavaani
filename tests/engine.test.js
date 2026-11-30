import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildRecord, parseVitals, applyCorrection, normalise } from '../src/lib/extract.js';
import { evaluate, answerFollowup } from '../src/lib/rules.js';

const sunitaWoman = 'दो दिन से सिर में बहुत दर्द है, पैर सूज गए हैं, आँखों के आगे धुंधला दिखता है';
const sunitaAsha = 'बीपी 150 बाय 100, दोनों पैरों में सूजन, वजन 62 किलो, बच्चा ठीक हिल रहा है';

test('parses BP in Devanagari, Hinglish and Hindi number words', () => {
  assert.deepEqual(parseVitals('BP 150 by 100'), { systolic: 150, diastolic: 100 });
  assert.deepEqual(parseVitals('बीपी १५० बाय १००'), { systolic: 150, diastolic: 100 });
  assert.deepEqual(parseVitals('bp 140/90 weight 58 kilo'), { systolic: 140, diastolic: 90, weight: 58 });
  assert.equal(normalise('ek sau pachaas by sau'), '150 by 100');
  assert.deepEqual(parseVitals('ek sau pachaas by sau'), { systolic: 150, diastolic: 100 });
});

test('Sunita visit: preeclampsia red alert with reasons', () => {
  const r = buildRecord({ womanText: sunitaWoman, ashaText: sunitaAsha });
  assert.equal(r.systolic, 150); assert.equal(r.weight, 62);
  assert.ok(r.symptoms.headache.present); assert.ok(r.symptoms.blurredVision.present);
  assert.ok(r.symptoms.fetalMovementNormal);
  assert.equal(r.symptoms.reducedFetalMovement, undefined);
  const e = evaluate(r);
  assert.equal(e.level, 'red');
  assert.equal(e.title.en, 'Possible preeclampsia');
  assert.ok(e.reasons.some((x) => x.id === 'bp-with-symptoms'));
});

test('negation: "khoon nahi aa raha" is not bleeding', () => {
  const r = buildRecord({ ashaText: 'BP 110 by 70, khoon nahi aa raha, bukhar nahi hai' });
  assert.equal(r.symptoms.bleeding.present, false);
  assert.equal(evaluate(r).level, 'green');
});

test('reduced fetal movement is red even though it contains "nahi"', () => {
  const r = buildRecord({ womanText: 'बच्चा कम हिल रहा है' });
  assert.equal(evaluate(r).level, 'red');
});

test('raised BP without symptoms is amber, with follow-up questions', () => {
  const r = buildRecord({ ashaText: 'BP 142 by 92' });
  const e = evaluate(r);
  assert.equal(e.level, 'amber');
  assert.ok(e.followups.length >= 3);
  const r2 = answerFollowup(r, 'epigastricPain', true);
  assert.equal(evaluate(r2).level, 'red');
});

test('impossible values are flagged and corrections apply', () => {
  const r = buildRecord({ ashaText: 'BP 1500 by 100' });
  assert.deepEqual(r.issues[0], { field: "systolic", value: 1500 });
  const fixed = applyCorrection(r, 'nahi, BP 140 by 100');
  assert.equal(fixed.systolic, 140); assert.equal(fixed.issues.length, 0);
});

test('severe BP alone is red', () => {
  assert.equal(evaluate(buildRecord({ ashaText: 'BP 164 by 112' })).level, 'red');
});

test('answering no to a follow-up moves to the next question', () => {
  let r = buildRecord({ ashaText: 'BP 150 by 100' });
  for (let i = 0; i < 4; i++) r = answerFollowup(r, evaluate(r).followups[0].key, false);
  assert.equal(evaluate(r).followups.length, 0);
});

test('English text (Sarvam translation of any Indian language) still triggers the danger rules', () => {
  const r = buildRecord({ womanText: 'My head is hurting for two days, my feet are swollen and my vision is blurry', ashaText: 'BP 150 by 100' });
  assert.equal(evaluate(r).level, 'red');
});

test('Sarvam Tamil translation: headache, swollen legs and blurry eyes are all found', () => {
  const r = buildRecord({ womanText: 'I have had a severe headache for 2 days, my legs are swollen, and my eyes appear blurry.' });
  assert.ok(r.symptoms.headache?.present && r.symptoms.swelling?.present && r.symptoms.blurredVision?.present);
});

import { buildCareRecord, evaluateCare } from '../src/lib/care.js';

test('child vaccine visit: a sick child is red, vaccines ticked off', () => {
  const r = buildCareRecord('imm', 'Penta-1, OPV-1 aur Rota-1 lag gaye. Bachcha doodh nahi pee raha, bahut sust hai.', 'Penta-1, OPV-1, Rota-1');
  assert.deepEqual(r.vaccines.map((v) => v.given), [true, true, true]);
  assert.equal(evaluateCare(r).level, 'red');
});

test('child vaccine visit: a missed dose is amber, "no fever" is not fever', () => {
  const r = buildCareRecord('imm', 'Penta-2 aur OPV-2 lag gaye, Rota-2 nahi laga. Bukhar nahi hai.', 'Penta-2, OPV-2, Rota-2');
  assert.deepEqual(r.vaccines.map((v) => v.given), [true, true, false]);
  assert.equal(r.signs.fever, undefined);
  assert.equal(evaluateCare(r).level, 'amber');
});

test('BP visit: very high BP with one-sided weakness is red; normal readings are green', () => {
  assert.equal(evaluateCare(buildCareRecord('ncd', 'BP 184 by 112, sir mein bahut dard, ek taraf kamzori lag rahi hai')).level, 'red');
  assert.equal(evaluateCare(buildCareRecord('ncd', 'BP 128 by 82, sugar 132, dawai roz le rahi hain')).level, 'green');
});

test('sugar visit: high sugar and stopped medicines is amber', () => {
  const r = buildCareRecord('ncd', 'Sugar 320, dawai band kar di thi');
  assert.equal(r.sugar, 320);
  assert.equal(evaluateCare(r).level, 'amber');
});

test('GDM: "sugar 2 ghante baad 152" in pregnancy is possible gestational diabetes', () => {
  const r = buildRecord({ womanText: 'बहुत प्यास लगती है', ashaText: 'बीपी 116 बाय 76, वजन 64 किलो, शुगर दो घंटे बाद 152' });
  assert.equal(r.sugar, 152);
  const e = evaluate(r);
  assert.equal(e.level, 'amber');
  assert.equal(e.title.en, 'Possible gestational diabetes (GDM)');
});

import { cleanOpinion, dropNormalSugar } from '../lib/ai.js';
test('AI opinion: bad levels become amber, junk and overflow are dropped', () => {
  const o = cleanOpinion('Sure! {"concerns":[{"level":"green","sign":"Pale","why":"x"},{"level":"red","sign":"Bleeding"},{},{"sign":"a"},{"sign":"b"},{"sign":"c"}]}');
  assert.equal(o.concerns.length, 4);
  assert.equal(o.concerns[0].level, 'amber');
  assert.equal(o.concerns[1].level, 'red');
  assert.deepEqual(cleanOpinion('not json'), { concerns: [] });
});

test('AI opinion: sugar concerns dropped unless a sugar is 140 or more', () => {
  const c = [{ sign: 'Rising BP', why: '' }, { sign: 'Borderline OGTT', why: '124 is close to 140' }];
  assert.equal(dropNormalSugar(c, 'week 26: BP 124/80, 2-hour OGTT sugar 124 mg/dL').length, 1);
  assert.equal(dropNormalSugar(c, 'शुगर दो घंटे बाद 152').length, 2);
  assert.equal(dropNormalSugar(c, 'BP 150 by 100').length, 1);
});

test('formatAbha groups 14 digits as 12-3456-7890-1234 and drops extras', async () => {
  const { formatAbha } = await import('../src/lib/store.js');
  assert.equal(formatAbha('00102433810009'), '00-1024-3381-0009');
  assert.equal(formatAbha('00 1024 3381 0009 99'), '00-1024-3381-0009');
  assert.equal(formatAbha('00102'), '00-102');
});

test('spokenDigits reads ABHA numbers said in Hindi, Hinglish or English', async () => {
  const { spokenDigits, formatAbha } = await import('../src/lib/store.js');
  assert.equal(spokenDigits('शून्य शून्य एक शून्य दो चार'), '001024');
  assert.equal(spokenDigits('zero zero ek do, 3381 nau'), '00123381' + '9');
  assert.equal(formatAbha(spokenDigits('00 1024 3381 0009')), '00-1024-3381-0009');
  assert.equal(spokenDigits('मेरा नंबर ०० एक'), '001');
});

test('cleanCoach keeps at most 3 questions and quotes, and survives junk', async () => {
  const { cleanCoach } = await import('../lib/ai.js');
  const r = cleanCoach('ok {"offTopic":[{"quote":"sabzi mehngi hai","why":"prices"},{"why":"no quote"}],"questions":[{"hi":"क्या धुंधला दिखता है?","en":"Blurred vision?"},{"en":"BP?"},{},{"hi":"a"},{"hi":"b"}]}');
  assert.equal(r.offTopic.length, 1);
  assert.equal(r.questions.length, 3);
  assert.equal(r.questions[1].hi, 'BP?');
  assert.deepEqual(cleanCoach('not json').questions, []);
});

test('visit checklist ticks what was said and flags off-topic talk', async () => {
  const { checklist, looksOffTopic } = await import('../src/lib/coach.js');
  const rec = buildRecord({ womanText: sunitaWoman, ashaText: sunitaAsha });
  const items = checklist('anc', rec, sunitaWoman + sunitaAsha, { weeks: 34 });
  const left = items.filter((i) => !i.done).map((i) => i.key);
  assert.deepEqual(left, ['bleeding']);
  const chatter = 'aaj bazaar mein sabzi bahut mehngi thi aur TV par serial dekha';
  const offItems = checklist('anc', buildRecord({ ashaText: chatter }), chatter, { weeks: 34 });
  assert.equal(looksOffTopic(chatter, offItems), true);
  assert.equal(looksOffTopic(sunitaAsha, items), false);
  const ncd = checklist('ncd', {}, '', null, 'BP check, on amlodipine').map((i) => i.key);
  assert.deepEqual(ncd, ['bp', 'meds', 'symptoms']);
});

test('AI understanding: keeps every complaint, maps signs, never overrides numbers the rules read', async () => {
  const { cleanCoach } = await import('../lib/ai.js');
  const { mergeAncAi } = await import('../src/lib/coach.js');
  const res = cleanCoach(JSON.stringify({
    vitals: { systolic: 999, diastolic: 80, weight: 61 },
    signs: ['dizziness', 'madeUp'], denied: ['bleeding'],
    complaints: [{ en: 'Trouble sleeping', hi: 'नींद नहीं आना', detail: '3 days' }],
  }), ['dizziness', 'bleeding']);
  assert.equal(res.vitals.systolic, null); // 999 is impossible, so the BP pair is dropped
  assert.deepEqual(res.signs, ['dizziness']);
  const rec = buildRecord({ ashaText: 'बीपी 150 बाय 100, वजन 62 किलो', womanText: 'मेरे को नींद नहीं आ रहा है' });
  const merged = mergeAncAi(rec, res);
  assert.equal(merged.systolic, 150);
  assert.equal(merged.weight, 62);
  assert.equal(merged.symptoms.dizziness.present, true);
  assert.equal(merged.symptoms.bleeding.present, false);
  assert.equal(merged.other[0].en, 'Trouble sleeping');
});

test('a complaint keeps only the duration said next to it', async () => {
  const { fixDurations } = await import('../lib/ai.js');
  const said = 'दो दिन से सिर में बहुत दर्द है, पेशाब करते समय जलन होती है, तीन दिन से';
  const out = fixDurations([
    { en: 'Headache', hi: 'सिर में दर्द', detail: 'दो दिन से' },
    { en: 'Burning urine', hi: 'पेशाब करते समय जलन', detail: 'दो दिन से' },
    { en: 'Back pain', hi: 'कमर दर्द', detail: 'दो दिन से' },
  ], said);
  assert.equal(out[0].detail, 'दो दिन से');
  assert.equal(out[1].detail, 'तीन दिन से');
  assert.equal(out[2].detail, 'दो दिन से'); // not mentioned at all: left as the model gave it
  const sleep = fixDurations([{ en: 'Headache', hi: 'सिर में दर्द', detail: 'दो दिन से' }, { en: 'Insomnia', hi: 'नींद नहीं आना', detail: 'दो दिन से' }],
    'दो दिन से सिर में बहुत दर्द है, पैर सूज गए हैं, और रात को नींद नहीं आती');
  assert.equal(sleep[1].detail, ''); // no duration was said for sleep
  const missed = fixDurations([{ en: 'Headache', hi: 'सिर में दर्द', detail: 'दो दिन से' }, { en: 'Burning urine', hi: 'पेशाब में जलन', detail: 'पेशाब करते समय' }], said);
  assert.equal(missed[1].detail, 'तीन दिन से'); // filled from what she said next to it
});
