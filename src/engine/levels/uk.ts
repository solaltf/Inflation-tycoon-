// Niveau 3 — Royaume-Uni 1958-1968 : courbe de Phillips des salaires, spirale salaires-prix, change fixe.

import {
  adaptiveExpectation,
  aggregateInflation,
  aggregateSlope,
  debtStep,
  demandPressure,
  liquidityPass,
  rateChannel,
  okun,
  realExchangeStep,
  realRateExAnte,
  realRateExPost,
  tradablesInflation,
  updateCredibility,
  wagePhillips,
} from '../core';
import { clamp, clamp01 } from '../math';
import { GLOBAL, lambdaMonthly } from '../params/global';
import { UK as P } from '../params/uk';
import { genericAlerts, leanAgainstInflation, pricesFree, streak } from './common';
import type { LevelContext, LevelDef } from './types';
import { sampleShortRun } from '../signals';
import type { GameState } from '../types';

const zAt = (t: number): number => (P.zMax * Math.max(0, t)) / P.months;

function gapStar(ctx: LevelContext, levers: Record<string, number>, z: number): number {
  const pass = liquidityPass(ctx.lag('i', P.L), GLOBAL.iFloor, GLOBAL.iTrap);
  const def = (levers['spending'] ?? 0) + (levers['productivity'] ?? 0) * P.productivityCost;
  return rateChannel(ctx.lag('rE', P.L), P.rStar, pass, P.b) + P.c * def + z - ctx.shortageDrag();
}

/** Coefficient de spirale ι × pass-through effectif (spirale active si ≥ 1, E4). */
const spiralIndex = (s: GameState): number => (s.ext['iota'] ?? P.iota0) * (s.ext['chi'] ?? P.passThrough);

export const ukLevel: LevelDef = {
  id: 'uk',
  title: 'Royaume-Uni, 1958-1968',
  start: P.start,
  months: P.months,
  seed: P.seed,
  cardSlots: 2,
  cardPool: ['C6', 'C1'],
  lucasApplicable: true,
  usesSacrifice: false,
  sacrificeReference: null,
  historicalRef: 'uk',
  pop: P.pop,
  levers: [
    { id: 'policyRate', group: 'monetaire', badge: 'Taux · bancaire', kind: 'range', min: 0.02, max: 0.12, initial: P.i0 },
    { id: 'spending', group: 'budgetaire', badge: 'Keynes · relance', kind: 'range', min: -0.03, max: 0.04, initial: 0 },
    { id: 'wageNorm', group: 'travail', badge: 'Négociation · salaires', kind: 'range', min: 0, max: 1, initial: 0 },
    { id: 'productivity', group: 'structurel', badge: 'Productivité · investissement', kind: 'range', min: 0, max: 1, initial: 0 },
    { id: 'priceFreeze', group: 'structurel', badge: 'Blocage · prix', kind: 'toggle', min: 0, max: 1, initial: 0 },
  ],
  init: () => ({
    macro: {
      pi: P.pi0,
      piE: P.pi0,
      u: P.u0,
      uStar: P.nairu,
      i: P.i0,
      C: P.C0,
      pop: P.pop0,
      debt: P.debt0,
      gPot: P.gPot,
      g: P.gPot,
    },
    ext: {
      pressure: 0,
      surprise: 0,
      uBase: P.uBase0,
      iota: P.iota0,
      chi: P.passThrough,
      piL: P.pi0,
      wage: wagePhillips(P.u0, P.wageA, P.wageB, P.wageC),
      prod: P.prod0,
      prodMonths: 0,
      wageEff: 1,
      q: 1,
      B: 0,
      iD: P.i0,
    },
  }),
  dynamics(ctx) {
    const s = ctx.draft;
    const m = s.macro;
    const prev = ctx.prev.macro;
    const L = s.levers;
    const e = s.ext;
    m.i = L['policyRate'] ?? P.i0;

    // Anticipations (affichage et taux réel ex ante) : adaptatives (E1).
    m.piE = ctx.lucas ? prev.pi : adaptiveExpectation(prev.piE, prev.pi, lambdaMonthly(GLOBAL.lambdaQuarter));

    // Demande et emploi (E6, E7 avec hystérèse).
    const z = zAt(ctx.tSim);
    const pressure = demandPressure(e['pressure'] ?? 0, gapStar(ctx, L, z), P.theta);
    const pressureAnt = demandPressure(e['pressure'] ?? 0, gapStar(ctx, ctx.prev.prevLevers, zAt(ctx.tSim - 1)), P.theta);
    e['pressure'] = pressure;
    let gap = pressure;
    if (ctx.lucas) {
      e['surprise'] = GLOBAL.lucasSurprisePersistence * (e['surprise'] ?? 0) + (pressure - pressureAnt);
      gap = e['surprise'] ?? 0;
    }
    e['uBase'] = (e['uBase'] ?? P.uBase0) + P.hysteresis * (prev.u - (e['uBase'] ?? P.uBase0));
    m.gap = gap;
    m.u = clamp(okun(e['uBase'] ?? P.uBase0, P.kappa, gap), 0.005, 0.3);
    m.uStar = P.nairu;

    // Indexation (E4) : le rapport de force monte quand le chômage est bas.
    const iota = e['iota'] ?? P.iota0;
    e['iota'] = clamp(m.u < P.iotaThresholdU ? iota + P.iotaDriftUp : iota - P.iotaDriftDown, P.iota0 - 0.2, P.iotaMax);
    e['chi'] = P.passThrough * (1.2 - 0.4 * m.C);

    // Norme salariale (rendement décroissant) et productivité (montée en charge lente).
    const wn = L['wageNorm'] ?? 0;
    const eff = e['wageEff'] ?? 1;
    e['wageEff'] = clamp(eff - P.wageNormErosion * wn + P.wageNormRecovery * (1 - wn) * (1 - eff), 0, 1);
    if (wn > 0) ctx.popDelta(-P.wageNormPop * wn);
    const pl = L['productivity'] ?? 0;
    e['prodMonths'] = pl > 0 ? (e['prodMonths'] ?? 0) + pl : Math.max(0, (e['prodMonths'] ?? 0) - 1);
    e['prod'] = P.prod0 + P.productivityGain * Math.min(1, (e['prodMonths'] ?? 0) / P.productivityRamp);

    // Salaires (E3 + E4) puis prix (coûts salariaux unitaires + marge), échangeables en change fixe (E14).
    const wage =
      wagePhillips(m.u, P.wageA, P.wageB, P.wageC) +
      (e['iota'] ?? iota) * (e['chi'] ?? P.passThrough) * prev.pi -
      P.wageNormEffect * wn * eff +
      ctx.randomShock;
    e['wage'] = wage;
    const piDom = wage - (e['prod'] ?? P.prod0) + P.margin;
    const piT = tradablesInflation(piDom, GLOBAL.kappaTFixed, P.piStar, 0);
    const target = aggregateInflation(piDom, piT, GLOBAL.omegaT);
    e['piL'] = (e['piL'] ?? P.pi0) + P.priceSpeed * (target - (e['piL'] ?? P.pi0));
    const pi = ctx.realize(e['piL'] ?? target);
    m.piCore = pi;
    if (ctx.freezeActive) ctx.popDelta(-P.freezePop);

    // Change réel (q = e·P*/P, e fixe) et solde extérieur.
    e['q'] = realExchangeStep(e['q'] ?? 1, 0, P.piStar, pi);
    e['B'] = P.bTheta * ((e['q'] ?? 1) - 1) * 100 - P.bMu * m.gap * 100;
    if ((e['B'] ?? 0) < P.bCrisis) {
      ctx.popDelta(-P.bCrisisPop);
      m.C = clamp01(m.C - 0.005);
    }

    // Taux réels, dette.
    m.rE = realRateExAnte(m.i, m.piE);
    e['iD'] = (e['iD'] ?? P.i0) + P.debtRateSmoothing * (m.i - (e['iD'] ?? P.i0));
    m.r = realRateExPost(e['iD'] ?? m.i, pi);
    m.g = P.gPot + (m.gap - ctx.lag('gap', 12));
    m.def = (L['spending'] ?? 0) + pl * P.productivityCost - P.stabilizers * m.gap;
    m.debt = debtStep(prev.debt, e['iD'] ?? m.i, pi, m.g, m.def);
    m.C = updateCredibility(m.C, leanAgainstInflation(pi, P.piStar, m.rE, P.rStar, 0.04), 0.03, 0);
  },
  evaluate(s) {
    const m = s.macro;
    const ok = m.u <= P.winU && m.pi12 <= P.winPi && spiralIndex(s) < 1 && pricesFree(s);
    const win = streak(s, 'win', ok);
    const hot = streak(s, 'hot', m.pi12 >= P.losePi);
    const slack = streak(s, 'slack', m.u >= P.loseU);
    if (hot >= P.losePiMonths) return { status: 'defeat', cause: 'spirale_salaires_prix' };
    if (slack >= P.loseUMonths) return { status: 'defeat', cause: 'armee_de_reserve' };
    if (s.t >= P.months && win >= P.winMonths) return { status: 'victory', cause: 'arbitrage_tenu' };
    return null;
  },
  alerts: (s) => {
    const out = genericAlerts(s, { piHigh: 0.07, uHigh: 0.06 });
    if ((s.ext['B'] ?? 0) < P.bCrisis) out.push({ code: 'livre', severity: 'warning', label: 'Livre sous pression' });
    if (spiralIndex(s) >= 0.9) out.push({ code: 'spirale', severity: 'critical', label: 'Spirale salaires-prix' });
    return out;
  },
  signals: (s) => ({
    marczewskiLoopIntensity: clamp01(spiralIndex(s)),
    factorySmoke: clamp01(0.5 + s.macro.gap * 10),
  }),
  phillips: (s) => {
    // Courbe des salaires convertie en prix : π(u) = f(u) − prod + marge (à indexation constante, affichage).
    const pts = [];
    for (let k = 0; k < 9; k++) {
      const u = 0.015 + (0.06 * k) / 8;
      pts.push({ u, pi: wagePhillips(u, P.wageA, P.wageB, P.wageC) - (s.ext['prod'] ?? P.prod0) + P.margin });
    }
    const lucas = s.difficulty !== 'normal';
    return {
      available: true,
      mode: lucas ? 'lucas' : 'salaires',
      shortRun: lucas ? sampleShortRun(s.macro.piE, 1e6, P.nairu, 0, P.nairu, P.nairu) : pts,
      slope: aggregateSlope(1, GLOBAL.omegaT, GLOBAL.kappaTFixed),
      longRunU: P.nairu,
      nairu: P.nairu,
      nawru: P.nawru,
      geerolf: { regime: 'fixe', kappaT: GLOBAL.kappaTFixed, aggregateSlope: aggregateSlope(1, GLOBAL.omegaT, GLOBAL.kappaTFixed) },
    };
  },
};
