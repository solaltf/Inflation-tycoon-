// Stratégie « cours » — États-Unis : hausse forte des taux, maintien en 1982, détente en 1983, sacrifice accepté.

import { schedule, set } from './helpers';

export const usCourse = schedule({
  '1980-01': [set('policyRate', 0.19), set('spending', -0.01)],
  '1981-01': [set('policyRate', 0.18)],
  '1981-10': [set('policyRate', 0.15)],
  '1982-07': [set('policyRate', 0.12)],
  '1983-01': [set('policyRate', 0.09)],
});

/** Variante paresseuse : hausse timide (doit perdre — la victoire du cours est « tendue »). */
export const usLazy = schedule({
  '1980-01': [set('policyRate', 0.15)],
  '1982-01': [set('policyRate', 0.12)],
  '1983-01': [set('policyRate', 0.09)],
});
