// Stratégie « cours » — France 1945 : reconstruction (O ↑, avec retard) + impôts ↑ + épargne ↑, sans relance (D ↓).

import { schedule, set } from './helpers';

export const france1945Course = schedule({
  '1945-01': [set('investment', 400), set('taxes', 1900), set('savingsCall', 400)],
  '1946-07': [set('investment', 200)],
  '1947-01': [set('investment', 0)],
});

/** Variante sans reconstruction (seulement D ↓) : l'écart ne se referme pas assez. */
export const france1945Lazy = schedule({
  '1945-01': [set('taxes', 1900), set('savingsCall', 400)],
});
