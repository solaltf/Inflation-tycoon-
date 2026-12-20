// Stratégie « cours » — zone euro : LTRO/PEPP en 2020, patience en 2021 (Lagarde), resserrement graduel 2022-23, leviers structurels.

import { schedule, set } from './helpers';

export const eurozoneCourse = schedule({
  '2015-03': [set('qe', 0.6)], // lowflation : QE
  '2020-03': [set('ltro', 1), set('qe', 1), set('spending', 0.03)], // PEPP / TLTRO, NGEU
  '2020-06': [set('valueChains', 1), set('energyTransition', 1)], // Boyer, Couppey-Soubeyran
  '2021-06': [set('qe', 0.6)],
  '2022-01': [set('qe', 0.3), set('spending', 0.01), set('energyCheque', 1)],
  '2022-07': [set('policyRate', 0.0075), set('ltro', 0.5)],
  '2022-10': [set('policyRate', 0.02)],
  '2023-01': [set('policyRate', 0.03), set('qe', 0)],
  '2023-05': [set('policyRate', 0.035)],
});

/** Variante « taux d'abord » : resserrement brutal dès 2021, sans leviers structurels (doit perdre). */
export const eurozoneHawk = schedule({
  '2015-03': [set('qe', 0.6)],
  '2020-03': [set('ltro', 1), set('qe', 1), set('spending', 0.03)],
  '2021-06': [set('policyRate', 0.03), set('qe', 0)],
  '2022-01': [set('policyRate', 0.05)],
});
