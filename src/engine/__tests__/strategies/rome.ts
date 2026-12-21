// Stratégie « cours » — Rome : (1) bloquer les prix (Édit du maximum, 301) et voir la pénurie ; (2) lever l'édit ;
// (3) réforme monétaire de Constantin (306) avec une solde contenue.

import { schedule, set, trig } from './helpers';

export const romeCourse = schedule({
  '301-01': [set('priceFreeze', 1)],
  '301-04': [set('priceFreeze', 0)],
  '302-01': [set('armyPay', 0.3)],
  '306-01': [trig('reform')],
});

/** Variante : réforme sans contenir la solde (doit perdre). */
export const romeLazy = schedule({
  '301-01': [set('priceFreeze', 1)],
  '301-04': [set('priceFreeze', 0)],
  '306-01': [trig('reform')],
});
