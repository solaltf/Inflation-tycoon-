// Stratégie « cours » — France 1983 : les 4 étapes de Mauroy dans l'ordre, sans dévaluation.

import { schedule, set } from './helpers';

export const france1983Course = schedule({
  '1983-03': [set('policyRate', 0.14)], // (1) politique monétaire plus restrictive
  '1983-06': [set('spending', 0.0)], // (2) budget moins expansionniste
  '1983-09': [set('wageIndexation', 0.4)], // (3) désindexation des salaires
  '1984-01': [set('competition', 1)], // (4) structurel : concurrence, flexibilité des prix
  '1986-01': [set('policyRate', 0.09)],
  '1987-01': [set('policyRate', 0.065)],
  '1989-01': [set('policyRate', 0.0625)],
});

/** Variante sans désindexation (3 étapes sur 4) : doit perdre. */
export const france1983Lazy = schedule({
  '1983-03': [set('policyRate', 0.14)],
  '1983-06': [set('spending', 0.0)],
  '1984-01': [set('competition', 1)],
  '1986-01': [set('policyRate', 0.09)],
  '1987-01': [set('policyRate', 0.065)],
  '1989-01': [set('policyRate', 0.06)],
});
