// Niveau 4 — États-Unis 1980-1983 : désinflation Volcker, délai des taux, tracteurs, Mexique 1982.

import {
  adaptiveExpectation,
  anchorExpectation,
  debtStep,
  demandPressure,
  liquidityPass,
  rateChannel,
  phillipsBlock,
  realRateExAnte,
  realRateExPost,
  updateCredibility,
} from '../core';
import { clamp01 } from '../math';
import { GLOBAL, VOLCKER_SACRIFICE, lambdaMonthly } from '../params/global';
import { US as P } from '../params/us';
import { genericAlerts, leanAgainstInflation, pricesFree, standardPhillipsView, streak } from './common';
import type { LevelContext, LevelDef } from './types';

function gapStar(ctx: LevelContext, levers: Record<string, number>, z: number): number {
  const rELag = ctx.lag('rE', P.L);
  const pass = liquidityPass(ctx.lag('i', P.L), GLOBAL.iFloor, GLOBAL.iTrap);
  const def = (levers['spending'] ?? 0) + (levers['productivity'] ?? 0) * P.productivityCost;
  return (
    rateChannel(rELag, P.rStar, pass, P.b) +
    P.c * def -
    P.kP * Math.max(0, ctx.prev.macro.pi - P.target) +
    z -
    ctx.shortageDrag()
  );
}

export const usLevel: LevelDef = {
  id: 'us',
  title: 'États-Unis, 1980-1983',
  start: P.start,
  months: P.months,
  seed: P.seed,
  cardSlots: 2,
  cardPool: ['C1', 'C6'],
  lucasApplicable: true,
  usesSacrifice: true,
  sacrificeReference: { ...VOLCKER_SACRIFICE },
  historicalRef: 'us',
  pop: P.pop,
  levers: [
    { id: 'policyRate', group: 'monetaire', badge: 'Volcker · 1979', kind: 'range', min: 0, max: 0.22, initial: P.i0 },
    { id: 'rule', group: 'monetaire', badge: 'Kydland · règle', kind: 'toggle', min: 0, max: 1, initial: 0 },
    { id: 'spending', group: 'budgetaire', badge: 'Keynes · relance', kind: 'range', min: -0.03, max: 0.06, initial: 0 },
    { id: 'wageNorm', group: 'travail', badge: 'Négociation · salaires', kind: 'range', min: 0, max: 1, initial: 0 },
    { id: 'productivity', group: 'structurel', badge: 'Offre · productivité', kind: 'toggle', min: 0, max: 1, initial: 0 },
    { id: 'priceFreeze', group: 'structurel', badge: 'Blocage · prix', kind: 'toggle', min: 0, max: 1, initial: 0 },
  ],
  init: () => ({
    macro: {
      pi: P.pi0,
      piE: P.piE0,
      u: P.u0,
      uStar: P.uStar,
      i: P.i0,
      C: P.C0,
      pop: P.pop0,
      debt: P.debt0,
      s: P.s0,
      gPot: P.gPot,
      g: P.gPot,
    },
    ext: { pressure: 0, surprise: 0, z: 0, iD: P.i0, mexicoLeft: 0, tractorCooldown: 0, highRateMonths: 0, wageEff: 1, prodMonths: 0 },
  }),
  dynamics(ctx) {
    const s = ctx.draft;
    const m = s.macro;
    const prev = ctx.prev.macro;
    const L = s.levers;
    const e = s.ext;

    m.i = L['policyRate'] ?? P.i0;
    const rule = (L['rule'] ?? 0) === 1 || ctx.mods.credibleRule ? 1 : 0;

    // Anticipations (E1) + ancrage par la crédibilité.
    const lambda = lambdaMonthly(GLOBAL.lambdaQuarter);
    const piEAdaptive = ctx.lucas ? prev.piE : adaptiveExpectation(prev.piE, prev.pi, lambda);
    const piE = anchorExpectation(piEAdaptive, P.target, m.C, P.anchorPull * (1 + P.ruleAnchorBoost * rule));

    // Chocs : Mexique 1982 (✅ date), choc pétrolier résiduel.
    const zPrev = e['z'] ?? 0;
    if ((e['mexicoLeft'] ?? 0) > 0) e['mexicoLeft'] = (e['mexicoLeft'] ?? 0) - 1;
    const z = (e['mexicoLeft'] ?? 0) > 0 ? P.mexicoZ : 0;
    e['z'] = z;

    e['prodMonths'] = (L['productivity'] ?? 0) === 1 ? (e['prodMonths'] ?? 0) + 1 : 0;
    const prodOn = (e['prodMonths'] ?? 0) >= P.productivityLag ? 1 : 0;
    m.s = prev.s * P.sDecay - P.productivityS * prodOn / 12 + ctx.randomShock;

    // Norme salariale : efficacité qui s'érode.
    const wn = L['wageNorm'] ?? 0;
    e['wageEff'] = wn > 0 ? Math.max(0, (e['wageEff'] ?? 1) - P.wageNormErosion * wn) : Math.min(1, (e['wageEff'] ?? 1) + P.wageNormErosion);
    const extraPi = -P.wageNormEffect * wn * (e['wageEff'] ?? 1);
    if (wn > 0) ctx.popDelta(-P.wageNormPop * wn);

    // Demande (E6) et bloc Phillips (E2 / E2′).
    const pressure = demandPressure(e['pressure'] ?? 0, gapStar(ctx, L, z), P.theta);
    const pressureAnt = demandPressure(e['pressure'] ?? 0, gapStar(ctx, ctx.prev.prevLevers, zPrev), P.theta);
    e['pressure'] = pressure;
    const out = phillipsBlock({
      lucas: ctx.lucas,
      pressure,
      pressureAnticipated: pressureAnt,
      prevSurprise: e['surprise'] ?? 0,
      surprisePersistence: GLOBAL.lucasSurprisePersistence,
      uStar: P.uStar,
      kappa: P.kappa,
      alpha: P.alpha,
      piE,
      s: m.s,
      extraPi,
    });
    e['surprise'] = out.surprise;
    m.gap = out.gap;
    m.u = out.u;
    m.uStar = P.uStar;
    m.piE = out.piE;
    const pi = ctx.realize(out.pi);
    m.piCore = pi - m.s;

    // Taux réels : ex ante (demande future) / ex post (dette).
    m.rE = realRateExAnte(m.i, m.piE);
    e['iD'] = (e['iD'] ?? P.i0) + P.debtRateSmoothing * (m.i - (e['iD'] ?? P.i0));
    m.r = realRateExPost(e['iD'] ?? m.i, pi);

    // Dette (E12).
    const gap12 = ctx.lag('gap', 12);
    m.g = P.gPot + (m.gap - gap12);
    m.def = (L['spending'] ?? 0) + (L['productivity'] ?? 0) * P.productivityCost + P.stabilizers * -m.gap;
    m.debt = debtStep(prev.debt, e['iD'] ?? m.i, pi, m.g, m.def);

    // Crédibilité.
    const lean = leanAgainstInflation(pi, P.target, m.rE, P.rStar, P.leanScale);
    m.C = updateCredibility(m.C, lean, P.credSpeed, P.ruleBoost * rule);
    if (ctx.freezeActive) m.C = clamp01(m.C - P.freezeConfidenceLoss);

    // Tracteurs devant la Fed (✅ C Street NW, Eccles Building).
    e['highRateMonths'] = m.i >= P.tractorRate ? (e['highRateMonths'] ?? 0) + 1 : 0;
    if ((e['tractorCooldown'] ?? 0) > 0) e['tractorCooldown'] = (e['tractorCooldown'] ?? 0) - 1;
    if ((e['highRateMonths'] ?? 0) >= P.tractorMonths && (e['tractorCooldown'] ?? 0) === 0) {
      ctx.popDelta(-P.tractorPop);
      e['tractorCooldown'] = P.tractorCooldown;
      ctx.event('tracteurs', 'Tracteurs devant la Fed');
    }
    // Effet domino : Mexique 1982 (✅).
    if (ctx.year === P.mexicoYear && ctx.month === 7 && (s.flags['mexico'] ?? 0) === 0) {
      let sum = 0;
      for (let k = 1; k <= 12; k++) sum += ctx.lag('i', k);
      if (sum / 12 >= P.mexicoRateAvg) {
        s.flags['mexico'] = 1;
        e['mexicoLeft'] = P.mexicoMonths;
        ctx.popDelta(-P.mexicoPop);
        ctx.event('mexique', 'Mexique 1982');
      }
    }
  },
  evaluate(s) {
    const m = s.macro;
    const win = streak(s, 'win', m.pi12 <= P.winPi && m.pop >= P.winPop && pricesFree(s));
    const hot = streak(s, 'hot', m.pi12 > P.losePi);
    if (win >= P.winStreak) return { status: 'victory', cause: 'desinflation' };
    if (hot >= P.losePiMonths) return { status: 'defeat', cause: 'anticipations_perdues' };
    if (m.u >= P.loseU) return { status: 'defeat', cause: 'chomage_massif' };
    return null;
  },
  alerts: (s) => genericAlerts(s, { piHigh: 0.12, uHigh: 0.09 }),
  signals: (s) => ({
    protestLevel: clamp01(1 - s.macro.pop / 100 + ((s.ext['highRateMonths'] ?? 0) >= P.tractorMonths ? 0.3 : 0)),
    constructionActivity: clamp01(0.6 - (s.macro.i - 0.08) * 4),
  }),
  phillips: (s) => standardPhillipsView(s, P.alpha, s.difficulty === 'normal' ? 'friedman' : 'lucas'),
};
