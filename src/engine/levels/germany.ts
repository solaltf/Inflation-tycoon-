// Niveau 1 — Allemagne 1922-1924 : M·V = P·T, fuite devant la monnaie, Dawes → Rentenmark → Reichsmark-or.

import { quantityTheory } from '../core';
import { EngineError } from '../errors';
import { clamp, clamp01, toAnnual, toMonthly } from '../math';
import { GERMANY as P } from '../params/germany';
import { genericAlerts, pricesFree, streak } from './common';
import type { LevelDef } from './types';
import type { GameState } from '../types';

function rentenmark(state: GameState, emit: (code: string, label: string) => void): void {
  if ((state.flags['rentenmark'] ?? 0) === 1) return;
  const def = state.ext['def'] ?? 1;
  if (def > P.rentenmarkMaxDeficit) {
    // Monnaie « gagée fictivement » ✅ : sans budget assaini, elle ne tient pas.
    state.macro.C = clamp01(state.macro.C - P.rentenmarkFailC);
    state.macro.pop = clamp(state.macro.pop - P.rentenmarkFailPop, 0, 100);
    emit('rentenmark_echec', 'Rentenmark rejeté');
    return;
  }
  state.flags['rentenmark'] = 1;
  state.flags['used_rentenmark'] = 1;
  state.ext['lnV'] = 0;
  state.ext['piEM'] = 0.01;
  state.ext['mon'] = 1;
  state.macro.C = clamp01(state.macro.C + P.rentenmarkCredibility);
  emit('rentenmark', 'Rentenmark');
}

export const germanyLevel: LevelDef = {
  id: 'germany',
  title: 'Allemagne, 1922-1924',
  start: P.start,
  months: P.months,
  seed: P.seed,
  cardSlots: 1,
  cardPool: ['C3', 'C7', 'C2'],
  lucasApplicable: false,
  usesSacrifice: false,
  sacrificeReference: null,
  historicalRef: 'germany',
  pop: P.pop,
  levers: [
    { id: 'policyRate', group: 'monetaire', badge: 'Taux · escompte', kind: 'range', min: 0, max: 0.9, initial: 0.05 },
    { id: 'monetization', group: 'monetaire', badge: 'Fisher · M·V', kind: 'range', min: 0, max: 1, initial: 1 },
    { id: 'rentenmark', group: 'monetaire', badge: 'Rentenmark · gage', kind: 'oneshot', min: 0, max: 1, initial: 0 },
    { id: 'reichsmark', group: 'monetaire', badge: 'Reichsmark · or', kind: 'oneshot', min: 0, max: 1, initial: 0 },
    { id: 'dawes', group: 'budgetaire', badge: 'Dawes · 1924', kind: 'oneshot', min: 0, max: 1, initial: 0, availableFrom: P.dawesFrom },
    { id: 'austerity', group: 'budgetaire', badge: 'Austérité · budget', kind: 'range', min: 0, max: 1, initial: 0 },
    { id: 'wageIndexation', group: 'travail', badge: 'Salaires · indexés', kind: 'toggle', min: 0, max: 1, initial: 0 },
    { id: 'ownersConfidence', group: 'structurel', badge: 'Confiance · possédants', kind: 'toggle', min: 0, max: 1, initial: 0 },
    { id: 'priceFreeze', group: 'structurel', badge: 'Blocage · prix', kind: 'toggle', min: 0, max: 1, initial: 0 },
  ],
  init: () => ({
    macro: { pi: toAnnual(P.piM0), piM: P.piM0, piE: toAnnual(P.piEM0), C: P.C0, pop: P.pop0, u: P.u0, uStar: P.u0, i: 0.05 },
    ext: {
      piEM: P.piEM0,
      lnV: P.nu * P.piEM0,
      lnM: 0,
      mon: P.mon0,
      def: (P.reparations + P.otherSpending) * (1 + P.tanzi * P.piM0) - 1,
      rep: P.reparations,
      priceIndex: 100,
    },
  }),
  onTrigger(state, lever, emit) {
    if (lever === 'dawes') {
      state.flags['dawes'] = 1;
      state.flags['used_dawes'] = 1;
      emit('dawes', 'Plan Dawes');
      return;
    }
    if (lever === 'rentenmark') return rentenmark(state, emit);
    if (lever === 'reichsmark') {
      const ok =
        (state.flags['rentenmark'] ?? 0) === 1 &&
        (state.flags['dawes'] ?? 0) === 1 &&
        (state.acc.streaks['stable'] ?? 0) >= P.reichsmarkStableMonths;
      if (!ok) throw new EngineError('PRECONDITION_FAILED', 'Reichsmark-or : Rentenmark, Dawes et prix stables requis');
      state.flags['reichsmark'] = 1;
      state.flags['used_reichsmark'] = 1;
      state.macro.C = Math.max(state.macro.C, 0.9);
      state.ext['piEM'] = 0;
      emit('reichsmark', 'Reichsmark-or');
      return;
    }
    throw new EngineError('UNKNOWN_LEVER', lever);
  },
  onCard(state, card, emit) {
    if (card === 'C7') rentenmark(state, emit);
  },
  dynamics(ctx) {
    const s = ctx.draft;
    const m = s.macro;
    const e = s.ext;
    const L = s.levers;
    const prevPiM = ctx.prev.macro.piM;
    const piEM = e['piEM'] ?? P.piEM0;

    // Budget : réparations (✅ 80 % des recettes), érosion des recettes par l'inflation, austérité.
    const rep = (s.flags['dawes'] ?? 0) === 1 || ctx.mods.dawes ? P.reparationsDawes : P.reparations;
    e['rep'] = rep;
    const austerity = L['austerity'] ?? 0;
    const def = (rep + P.otherSpending) * (1 + P.tanzi * Math.max(0, prevPiM)) - 1 - P.austerityCut * austerity;
    e['def'] = def;

    // Monnaie (E9) : création monétaire (monétisation du déficit + crédit), vitesse (fuite devant la monnaie).
    const chi = L['monetization'] ?? 1;
    const muGov = P.kM * chi * Math.max(0, def);
    const iM = toMonthly(L['policyRate'] ?? 0.05);
    const muPriv = P.credit * Math.max(0, piEM - iM) * (e['mon'] ?? P.mon0);
    const nu = P.nu * (1 - P.ownersCut * (L['ownersConfidence'] ?? 0));
    const lnV = e['lnV'] ?? 0;
    const lnVNext = lnV + P.velocitySpeed * (nu * Math.max(0, piEM) - lnV);
    e['lnV'] = lnVNext;
    e['lnM'] = (e['lnM'] ?? 0) + muGov + muPriv;
    const wagePush = (L['wageIndexation'] ?? 0) * P.wageCostPush * Math.max(0, piEM);
    const piMLatent = Math.expm1(quantityTheory(muGov + muPriv, lnVNext - lnV, 0)) + wagePush;
    const piM = ctx.realizeMonthly(piMLatent);

    // Anticipations (rapides) ; ancrage par la nouvelle monnaie.
    let piENext = piEM + P.lambdaG * (piM - piEM);
    if ((s.flags['rentenmark'] ?? 0) === 1) piENext += P.anchorPull * m.C * (0 - piENext);
    e['piEM'] = piENext;
    e['mon'] = Math.exp(-P.demonetXi * Math.max(0, piM - P.demonetThreshold));
    e['priceIndex'] = 100 * Math.exp(m.logP);

    m.piE = toAnnual(piENext);
    m.piCore = m.pi;
    m.i = L['policyRate'] ?? 0.05;
    m.u = P.u0;
    m.uStar = P.u0;
    m.def = def;
    if ((s.flags['reichsmark'] ?? 0) === 1) m.C = Math.max(m.C, 0.9);

    // Popularité : coûts des leviers.
    ctx.popDelta(-P.austerityPop * austerity);
    ctx.popDelta(-P.unpaidPop * (1 - chi) * Math.max(0, def));
    ctx.popDelta(-P.ownersPop * (L['ownersConfidence'] ?? 0));
    ctx.popDelta(-P.ratePop * (L['policyRate'] ?? 0));
    if ((L['wageIndexation'] ?? 0) === 1 && piM > 0.05) ctx.popDelta(P.wagePop);
  },
  evaluate(s) {
    const piM = s.macro.piM;
    const stable = streak(s, 'stable', piM <= P.stablePiM && pricesFree(s));
    const hyper = streak(s, 'hyper', piM > P.losePiM);
    if ((s.flags['reichsmark'] ?? 0) === 1 && stable >= P.winMonths && s.macro.pop >= P.winPop) {
      return { status: 'victory', cause: 'reichsmark_or' };
    }
    if ((s.ext['mon'] ?? 1) < P.loseMon) return { status: 'defeat', cause: 'demonetisation_troc' };
    if (hyper >= P.losePiMonths) return { status: 'defeat', cause: 'hyperinflation' };
    return null;
  },
  alerts: (s) => {
    const out = genericAlerts(s, {});
    if (s.macro.piM > 0.5) out.push({ code: 'hyperinflation', severity: 'critical', label: 'La monnaie brûle' });
    else if (s.macro.piM > 0.1) out.push({ code: 'fuite_monnaie', severity: 'warning', label: 'Fuite devant la monnaie' });
    if ((s.ext['mon'] ?? 1) < 0.4) out.push({ code: 'troc', severity: 'critical', label: 'Retour au troc' });
    return out;
  },
  signals: (s) => ({
    velocitySpeed: clamp01((s.ext['lnV'] ?? 0) / 3),
    factorySmoke: clamp01(0.4 + (s.flags['reichsmark'] ?? 0) * 0.4),
    protestLevel: clamp01(1 - s.macro.pop / 100),
    marczewskiLoopIntensity: clamp01(s.macro.piM / 0.5),
  }),
  phillips: () => null,
};
