/** CKD-EPI 2021 creatinine-based eGFR (mL/min/1.73m²) — simplified for assessment */
export function computeEgfr(
  creatinineMgDl: number,
  age: number,
  sex: "M" | "F"
): number {
  const isFemale = sex === "F";
  const kappa = isFemale ? 0.7 : 0.9;
  const alpha = isFemale ? -0.241 : -0.302;
  const sexFactor = isFemale ? 1.012 : 1;

  const crRatio = creatinineMgDl / kappa;
  const minTerm = Math.min(crRatio, 1) ** alpha;
  const maxTerm = Math.max(crRatio, 1) ** -1.2;
  const ageTerm = 0.9938 ** age;

  const egfr = 142 * minTerm * maxTerm * ageTerm * sexFactor;
  return Math.round(egfr);
}

export function ckdStageFromEgfr(egfr: number): string {
  if (egfr >= 90) return "G1 (normal/high)";
  if (egfr >= 60) return "G2 (mild decrease)";
  if (egfr >= 45) return "G3a (mild-moderate)";
  if (egfr >= 30) return "G3b (moderate-severe)";
  if (egfr >= 15) return "G4 (severe)";
  return "G5 (kidney failure)";
}

/** CHA₂DS₂-VASc for AF stroke risk */
export function computeCha2ds2Vasc(p: {
  age: number;
  sex: "M" | "F";
  chf: boolean;
  hypertension: boolean;
  diabetes: boolean;
  stroke_tia_thromboembolism: boolean;
  vascular_disease: boolean;
}): number {
  let score = 0;
  if (p.chf) score += 1;
  if (p.hypertension) score += 1;
  if (p.age >= 75) score += 2;
  else if (p.age >= 65) score += 1;
  if (p.diabetes) score += 1;
  if (p.stroke_tia_thromboembolism) score += 2;
  if (p.vascular_disease) score += 1;
  if (p.sex === "F") score += 1;
  return score;
}

export function parseCreatinine(labs: Record<string, string | number>): number | null {
  const cr = labs.Cr ?? labs.cr ?? labs.creatinine;
  if (cr === undefined) return null;
  return typeof cr === "number" ? cr : parseFloat(String(cr));
}

export function parseEgfr(labs: Record<string, string | number>): number | null {
  const egfr = labs.eGFR ?? labs.egfr ?? labs.EGFR;
  if (egfr === undefined) return null;
  return typeof egfr === "number" ? egfr : parseFloat(String(egfr));
}

export function parsePotassium(labs: Record<string, string | number>): number | null {
  const k = labs.K ?? labs["K+"] ?? labs.potassium;
  if (k === undefined) return null;
  return typeof k === "number" ? k : parseFloat(String(k));
}
