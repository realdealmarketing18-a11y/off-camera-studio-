export const MIN_AGE = 23;
export const MAX_AGE = 38;
export const DEFAULT_AGE = 27;

export function clampAge(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_AGE;
  return Math.min(MAX_AGE, Math.max(MIN_AGE, Math.round(value)));
}

export function adultAgePhrase(age: number, gender: string): string {
  const bracket = clampAge(age) >= 30 ? "Early 30s" : "Late 20s";
  if (gender === "Male") return `${bracket} adult man`;
  if (gender === "Trans") return `${bracket} adult trans woman`;
  if (gender === "Non-binary") return `${bracket} adult person`;
  return `${bracket} adult woman`;
}

export function adultAgeShort(age: number): string {
  return clampAge(age) >= 30 ? "early-30s" : "late-20s";
}
