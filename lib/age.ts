// One place for the age rule. Every model is a fictional adult aged 23–45.
// The floor stays at 23 on purpose: below that, image models drift toward teenage faces.
export const MIN_AGE = 23;
export const MAX_AGE = 45;
export const DEFAULT_AGE = 27;

export function clampAge(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_AGE;
  return Math.min(MAX_AGE, Math.max(MIN_AGE, Math.round(value)));
}

/** "mid-20s" · "late-20s" · "early-30s" · "mid-30s" · "late-30s" · "early-40s" · "mid-40s" */
export function adultAgeShort(age: number): string {
  const a = clampAge(age);
  const decade = Math.floor(a / 10) * 10;
  const unit = a % 10;
  const part = decade === 20 ? (unit <= 5 ? "mid" : "late") : unit <= 3 ? "early" : unit <= 6 ? "mid" : "late";
  return `${part}-${decade}s`;
}

export function adultAgePhrase(age: number, gender: string): string {
  const short = adultAgeShort(age).replace("-", " ");
  const bracket = short.charAt(0).toUpperCase() + short.slice(1);
  if (gender === "Male") return `${bracket} adult man`;
  if (gender === "Trans") return `${bracket} adult trans woman`;
  if (gender === "Non-binary") return `${bracket} adult person`;
  return `${bracket} adult woman`;
}
