// Utilitaires numériques purs.

export const clamp = (x: number, lo: number, hi: number): number => (x < lo ? lo : x > hi ? hi : x);

export const clamp01 = (x: number): number => clamp(x, 0, 1);

/** Taux annuel → mensuel : x_m = (1 + x)^(1/12) − 1 (specs §1). Borné à x > −1. */
export const toMonthly = (x: number): number => Math.pow(1 + Math.max(x, -0.99), 1 / 12) - 1;

/** Taux mensuel → annuel : (1 + x_m)^12 − 1. */
export const toAnnual = (xm: number): number => Math.pow(1 + Math.max(xm, -0.99), 12) - 1;

/** Remplace NaN/±Infinity par une valeur de repli (garde-fou de robustesse). */
export const finite = (x: number, fallback = 0): number => (Number.isFinite(x) ? x : fallback);

export const sign = (x: number): number => (x > 0 ? 1 : x < 0 ? -1 : 0);

/** Date (année, mois 0-11) après n mois. */
export function addMonths(year: number, month: number, n: number): { year: number; month: number } {
  const total = year * 12 + month + n;
  return { year: Math.floor(total / 12), month: ((total % 12) + 12) % 12 };
}

/** Index t d'une date (année, mois 0-11) pour un niveau commençant à (y0, m0). */
export const monthIndex = (y0: number, m0: number, year: number, month: number): number =>
  (year - y0) * 12 + (month - m0);
