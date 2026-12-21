// Stratégie « cours » — Allemagne : tenir jusqu'à Dawes (1924), arrêter l'émission, Rentenmark, puis Reichsmark-or.

import type { Strategy } from '../../game';
import { combine, schedule, set, trig } from './helpers';

/** Reichsmark-or dès que ses conditions sont réunies (Rentenmark + Dawes + prix stables). */
const reichsmarkWhenReady: Strategy = (s) =>
  (s.flags['rentenmark'] ?? 0) === 1 && (s.flags['reichsmark'] ?? 0) === 0 && (s.acc.streaks['stable'] ?? 0) >= 3
    ? [trig('reichsmark')]
    : [];

export const germanyCourse = combine(
  schedule({
    '1922-01': [set('austerity', 0.5), set('monetization', 0.7)],
    '1924-01': [trig('dawes'), set('monetization', 0.2), set('austerity', 0.2)],
    '1924-02': [trig('rentenmark')],
  }),
  reichsmarkWhenReady,
);

/** Variante sans Dawes (Rentenmark tenté sur un budget non assaini) : doit perdre. */
export const germanyLazy = combine(
  schedule({
    '1922-01': [set('austerity', 0.5), set('monetization', 0.7)],
    '1924-01': [set('monetization', 0.2)],
    '1924-02': [trig('rentenmark')],
  }),
  reichsmarkWhenReady,
);
