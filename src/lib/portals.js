// Visit data shaped like the fields of the national registers. Format previews only:
// these portals have no public API, so live submission needs a State NHM integration.
import { PATIENTS, HOUSES } from './store.js';
import { presentSymptoms } from './extract.js';
import { SYMPTOM_BY_KEY } from './lexicon.js';

export function ancRows(visits) {
  return Object.entries(visits).map(([id, v]) => {
    const p = PATIENTS.find((x) => x.id === id);
    return {
      'Beneficiary': p.name,
      'Village': p.village,
      'Visit date': new Date(v.at).toLocaleDateString('en-IN'),
      'Weeks of pregnancy': v.record.weeks || p.weeks,
      'BP (mmHg)': v.record.systolic ? `${v.record.systolic}/${v.record.diastolic}` : '',
      'Weight (kg)': v.record.weight || '',
      'Danger signs': presentSymptoms(v.record).map((s) => SYMPTOM_BY_KEY[s.key].en).join('; '),
      'Risk level': v.level.toUpperCase(),
      'Referred': v.level === 'red' ? 'Yes, FRU' : 'No',
    };
  });
}

const dueOf = (type) => HOUSES.flatMap((h) => h.care.filter((c) => c.type === type).map((c) => ({ Household: h.family, Person: c.who, Due: c.due })));
export const uwinRows = () => dueOf('imm');
export const ncdRows = () => dueOf('ncd');
