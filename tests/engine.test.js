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
