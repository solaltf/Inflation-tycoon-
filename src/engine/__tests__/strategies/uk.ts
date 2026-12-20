// Stratégie « cours » — Royaume-Uni : relance modérée avec norme salariale ẇ ≈ prod, taux relevés avec la dérive fordiste.

import { schedule, set } from './helpers';

export const ukCourse = schedule({
  '1958-01': [set('spending', 0.01), set('wageNorm', 0.5), set('productivity', 0.6)],
  '1962-01': [set('policyRate', 0.055)],
  '1964-01': [set('policyRate', 0.065)],
  '1965-07': [set('policyRate', 0.075)],
  '1967-01': [set('policyRate', 0.08)],
});

/** Variante sans norme salariale : la relance seule doit perdre. */
export const ukLazy = schedule({
  '1958-01': [set('spending', 0.01)],
  '1962-01': [set('policyRate', 0.055)],
  '1965-01': [set('policyRate', 0.06)],
  '1967-01': [set('policyRate', 0.065)],
});
