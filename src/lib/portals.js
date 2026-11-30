// Visit data shaped like the fields of the national registers. Format previews only:
// these portals have no public API, so live submission needs a State NHM integration.
import { PATIENTS, HOUSES, abhaOf } from './store.js';
import { presentSymptoms } from './extract.js';
import { SYMPTOM_BY_KEY } from './lexicon.js';

export function ancRows(visits) {
  return Object.entries(visits).map(([id, v]) => {
    const p = PATIENTS.find((x) => x.id === id);
    return {
      'Beneficiary': p.name,
      'ABHA number': abhaOf(p) || 'Not linked',
      'Village': p.village,
      'Visit date': new Date(v.at).toLocaleDateString('en-IN'),
      'Weeks of pregnancy': v.record.weeks || p.weeks,
      'BP (mmHg)': v.record.systolic ? `${v.record.systolic}/${v.record.diastolic}` : '',
      'Weight (kg)': v.record.weight || '',
      'Sugar, OGTT 2 h (mg/dL)': v.record.sugar || '',
      'Danger signs': presentSymptoms(v.record).map((s) => SYMPTOM_BY_KEY[s.key].en).join('; '),
      'Other complaints': (v.record.other || []).map((c) => c.en).join('; '),
      'Risk level': v.level.toUpperCase(),
      'Referred': v.level === 'red' ? 'Yes, FRU' : 'No',
    };
  });
}

// Every child or elder due on the beat, with the result once visited.
const rowsOf = (type, care = {}) => HOUSES.flatMap((h) => h.care.map((c, i) => [c, care[`${h.id}:${i}`]]).filter(([c]) => c.type === type).map(([c, v]) => {
  const row = { Household: h.family, Person: c.who, Due: c.due };
  if (!v) return { ...row, Status: 'Not visited' };
  const r = v.record;
  if (type === 'imm') row['Given'] = r.vaccines.filter((x) => x.given).map((x) => x.name).join(', ');
  else { row['BP (mmHg)'] = r.systolic ? `${r.systolic}/${r.diastolic}` : ''; row['Sugar (mg/dL)'] = r.sugar || ''; }
  return { ...row, 'Visit date': new Date(v.at).toLocaleDateString('en-IN'), 'Risk level': v.level.toUpperCase(), Referred: v.level === 'red' ? 'Yes' : 'No' };
}));
export const uwinRows = (care) => rowsOf('imm', care);
export const ncdRows = (care) => rowsOf('ncd', care);
