// MedLens — paediatric and renal dose check.
// Every number in 20-doses.json is copied from the Dosage and Administration section of a named
// US product label, with the label's wording kept in the file so the screen can quote it.
// Nothing here is averaged, interpolated, or carried over from a similar drug: a drug with no
// verified entry simply is not in the list.

let data = null, ready = null;

export function loadDoses() {
  if (ready) return ready;
  ready = (async () => {
    const raw = await fetch('20-doses.json').then(r => r.json());
    data = raw;
    return (raw.rows || []).length;
  })();
  return ready;
}

export const doseMeta = () => (data && data.meta) || {};
export const doseRows = () => (data && data.rows) || [];
export const findDose = key => doseRows().find(r => r.key === key) || null;

/* Cockcroft-Gault. Adult formula only: it is not valid in children, so the app refuses to use
   it under 18 and asks for an eGFR from the lab instead. */
export function cockcroftGault({ age, weight, creatinine, female }) {
  if (!(age >= 18) || !(weight > 0) || !(creatinine > 0)) return null;
  const crcl = ((140 - age) * weight) / (72 * creatinine) * (female ? 0.85 : 1);
  return Math.round(crcl * 10) / 10;
}

const r1 = n => Math.round(n * 10) / 10;
const r2 = n => Math.round(n * 100) / 100;

export function calculate(row, { ageYears, weight, creatinine, egfr, female }) {
  const out = { steps: [], flags: [], renal: [] };
  const ageMonths = ageYears * 12;
  const perDose0 = row.basis === 'dose' ? row.mgkg * weight : (row.mgkg * weight) / row.doses_per_day;

  out.steps.push(`${row.mgkg} mg/kg ${row.basis === 'dose' ? 'per dose' : 'per day'} × ${r1(weight)} kg = ${r2(row.mgkg * weight)} mg ${row.basis === 'dose' ? 'per dose' : 'per day'}`);
  if (row.basis === 'day') out.steps.push(`${r2(row.mgkg * weight)} mg per day ÷ ${row.doses_per_day} dose(s) a day = ${r2(perDose0)} mg per dose`);

  let perDose = perDose0;
  let perDay = perDose0 * row.doses_per_day;
  let cappedBy = '';

  if (row.max_single_mg && perDose > row.max_single_mg) {
    perDose = row.max_single_mg;
    perDay = perDose * row.doses_per_day;
    cappedBy = 'adult maximum per dose';
    out.steps.push(`Capped at the adult maximum: ${row.max_single_mg} mg per dose`);
  }

  const dailyLimit = Math.min(
    row.max_daily_mg || Infinity,
    row.max_mgkg_day ? row.max_mgkg_day * weight : Infinity
  );
  if (isFinite(dailyLimit) && perDay > dailyLimit) {
    perDay = dailyLimit;
    perDose = perDay / row.doses_per_day;
    cappedBy = cappedBy ? cappedBy + ' and the daily maximum' : 'daily maximum';
    out.steps.push(`Capped at the daily maximum: ${r2(dailyLimit)} mg per day${row.max_mgkg_day ? ` (${row.max_mgkg_day} mg/kg/day × ${r1(weight)} kg` + (row.max_daily_mg ? `, never above ${row.max_daily_mg} mg` : '') + ')' : ''}`);
  }

  out.perDose = r2(perDose);
  out.perDay = r2(perDay);
  out.cappedBy = cappedBy;
  out.frequency = row.frequency;
  out.regimen = row.regimen;

  if (ageMonths < row.age_min_months || ageMonths > row.age_max_months) {
    out.flags.push(`Age ${r1(ageYears)} years is outside the age band this labelled regimen covers (${row.age_min_months / 12} to ${row.age_max_months / 12} years).`);
  }
  if (weight < 2) out.flags.push('Weight under 2 kg: the label regimens here are not written for this weight. Check the neonatal reference.');
  if (weight > 120) out.flags.push('Weight over 120 kg: adult maximums apply, and mg/kg figures above that point stop meaning much.');
  if (cappedBy) out.flags.push(`The calculated dose was above ${cappedBy}, so it was reduced to the ceiling.`);

  const crcl = cockcroftGault({ age: ageYears, weight, creatinine, female });
  out.crcl = crcl;
  const renalValue = crcl != null ? crcl : (egfr > 0 ? egfr : null);
  out.renalValue = renalValue;
  out.renalMetric = crcl != null ? 'CrCl (Cockcroft-Gault)' : (egfr > 0 ? 'eGFR entered' : '');

  for (const rule of row.renal || []) {
    const hit = rule.metric === 'any'
      ? true
      : (renalValue != null && (rule.min == null || renalValue >= rule.min) && (rule.max == null || renalValue < rule.max));
    if (hit) out.renal.push(rule.action);
  }
  if (row.renal && row.renal.length && renalValue == null) {
    out.renal.push('This drug has a renal rule, but no creatinine or eGFR was entered, so it could not be checked.');
  }
  if (ageYears < 18 && creatinine > 0 && !(egfr > 0)) {
    out.flags.push('Under 18: Cockcroft-Gault is an adult formula and was not used. Enter the eGFR from the lab report if the renal rule matters.');
  }
  return out;
}
