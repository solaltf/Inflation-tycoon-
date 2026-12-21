// Tuto — Rome, 301-307 : bloquer les prix crée pénuries et marché noir (E11) ; seule la réforme monétaire rétablit la confiance.

import { clamp, clamp01 } from '../math';
import { ROME as P } from '../params/rome';
import { EngineError } from '../errors';
import { genericAlerts, pricesFree } from './common';
import type { LevelDef } from './types';

export const romeLevel: LevelDef = {
  id: 'rome',
  title: 'Rome, 301-307',
  start: P.start,
  months: P.months,
  seed: P.seed,
  cardSlots: 1,
  cardPool: ['C2'],
  lucasApplicable: false,
  usesSacrifice: false,
  sacrificeReference: null,
  historicalRef: 'rome',
  pop: P.pop,
  levers: [
    { id: 'reform', group: 'monetaire', badge: 'Constantin · or', kind: 'oneshot', min: 0, max: 1, initial: 0, availableFrom: P.reformFrom },
    { id: 'armyPay', group: 'budgetaire', badge: 'Armée · solde', kind: 'range', min: 0, max: 1, initial: P.armyPay0 },
    { id: 'priceFreeze', group: 'travail', badge: 'Dioclétien · 301', kind: 'toggle', min: 0, max: 1, initial: 0 },
    {
      id: 'structurel',
      group: 'structurel',
      badge: 'Structurel',
      kind: 'toggle',
      min: 0,
      max: 1,
      initial: 0,
      locked: true,
      lockedReason: 'Groupe Structurel verrouillé au tutoriel',
    },
  ],
  init: () => ({
    macro: { pi: P.piTeneur * (1 - P.teneur0) + P.piConf * (1 - P.conf0 / 100) + P.piArmy * P.armyPay0, piE: 0, S: P.S0, pop: P.pop0, u: 0.05, uStar: 0.05 },
    ext: { teneur: P.teneur0, conf: P.conf0, priceIndex: 100 },
  }),
  onTrigger(state, lever, emit) {
    if (lever !== 'reform') throw new EngineError('UNKNOWN_LEVER', lever);
    state.flags['reform'] = 1;
    state.flags['used_reform'] = 1;
    emit('reforme', 'Réforme de Constantin');
  },
  dynamics(ctx) {
    const s = ctx.draft;
    const e = s.ext;
    const m = s.macro;
    const army = s.levers['armyPay'] ?? P.armyPay0;
    let teneur = e['teneur'] ?? P.teneur0;
    teneur -= P.debase * army;
    if ((s.flags['reform'] ?? 0) === 1) {
      teneur += P.reformSpeed * (P.reformTeneur - teneur) * Math.max(0, 1 - army / P.reformArmyMax);
    }
    e['teneur'] = clamp(teneur, 0.05, 1);
    const conf = e['conf'] ?? P.conf0;
    const piLatent = P.piTeneur * (1 - (e['teneur'] ?? 0)) + P.piConf * (1 - conf / 100) + P.piArmy * army;
    const pi = ctx.realize(piLatent);
    const confTarget = 100 * (e['teneur'] ?? 0) - P.confInflation * 100 * Math.max(0, pi - 0.05) - m.S / 4;
    e['conf'] = clamp(conf + P.confSpeed * (confTarget - conf), 0, 100);
    e['priceIndex'] = 100 * Math.exp(m.logP);
    m.piE = pi;
    m.piCore = pi;
    m.u = 0.05;
    m.uStar = 0.05;
    if (army < P.armyRef) ctx.popDelta(-P.armyUnrest * (P.armyRef - army));
    if (ctx.freezeActive) ctx.popDelta(-P.freezePop);
  },
  evaluate(s) {
    const done = (s.flags['reform'] ?? 0) === 1;
    if (done && (s.ext['conf'] ?? 0) >= P.winConf && s.macro.S <= P.winS && pricesFree(s)) {
      return { status: 'victory', cause: 'confiance_retablie' };
    }
    return null;
  },
  alerts: (s) => {
    const out = genericAlerts(s, {});
    if ((s.ext['conf'] ?? 0) < 30) out.push({ code: 'defiance', severity: 'warning', label: 'Fuite devant la monnaie' });
    return out;
  },
  signals: (s) => ({
    shortageLevel: clamp01(s.macro.S / 100),
    velocitySpeed: clamp01(1 - (s.ext['conf'] ?? 0) / 100),
    constructionActivity: clamp01((s.ext['teneur'] ?? 0) * 0.8),
    factorySmoke: clamp01(0.3 + (s.flags['reform'] ?? 0) * 0.4),
  }),
  phillips: () => null,
};
