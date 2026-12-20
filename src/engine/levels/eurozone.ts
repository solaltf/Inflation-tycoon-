// Niveau 7 — Zone euro 2015-2023 : lowflation, Covid (PEPP, NGEU), choc d'offre importé, dilemme des spreads.

import {
  adaptiveExpectation,
  anchorExpectation,
  debtStep,
  demandPressure,
  liquidityPass,
  phillipsBlock,
  rateChannel,
  realRateExAnte,
  realRateExPost,
  updateCredibility,
} from '../core';
import { clamp, clamp01, monthIndex } from '../math';
import { GLOBAL, lambdaMonthly } from '../params/global';
import { EUROZONE as P } from '../params/eurozone';
import { genericAlerts, leanAgainstInflation, pricesFree, reached, standardPhillipsView, streak } from './common';
import type { LevelContext, LevelDef } from './types';

/** Choc d'offre scripté (dates ✅, amplitude ⚙️), interpolé linéairement. */
function supplyShock(year: number, month: number): number {
  const t = year * 12 + month;
  const pts = P.supplyPath;
  const first = pts[0];
  if (!first || t <= first[0] * 12 + first[1]) return first ? first[2] : 0;
  for (let k = 1; k < pts.length; k++) {
    const a = pts[k - 1];
    const b = pts[k];
    if (!a || !b) continue;
    const ta = a[0] * 12 + a[1];
    const tb = b[0] * 12 + b[1];
    if (t <= tb) return a[2] + ((b[2] - a[2]) * (t - ta)) / (tb - ta);
  }
  const last = pts[pts.length - 1];
  return last ? last[2] : 0;
}

function covidZ(tSim: number): number {
  const k = tSim - monthIndex(P.start.year, P.start.month, P.covidStart.year, P.covidStart.month);
  return k < 0 ? 0 : P.covidZ * Math.pow(P.covidDecay, k);
}

function spreadSouth(dS: number, i: number, qe: number, ltro: number, pepp: boolean): number {
  return Math.max(
    0,
    P.spread0 +
      P.spreadDebt * Math.max(0, dS - P.spreadDebtThreshold) +
      P.spreadRate * Math.max(0, i - P.spreadRateNeutral) * dS -
      P.spreadQe * qe -
      P.spreadLtro * ltro -
      (pepp ? P.spreadPepp : 0),
  );
}

function gapStar(ctx: LevelContext, levers: Record<string, number>, z: number): number {
  const pass = liquidityPass(ctx.lag('i', P.L), GLOBAL.iFloor, GLOBAL.iTrap);
  const def =
    (levers['spending'] ?? 0) +
    (levers['energyTransition'] ?? 0) * P.transitionDeficit +
    ((levers['energyCheque'] ?? 0) === 1 || ctx.mods.energyCheque ? P.chequeDeficit : 0);
  return (
    rateChannel(ctx.lag('rE', P.L), P.rStar, pass, P.b) +
    P.c * def +
    P.qeDemand * Math.sqrt(levers['qe'] ?? 0) +
    P.ltroDemand * (levers['ltro'] ?? 0) +
    (ctx.mods.liquidity ? P.peppDemand : 0) +
    z -
    ctx.shortageDrag()
  );
}

export const eurozoneLevel: LevelDef = {
  id: 'eurozone',
  title: 'Zone euro, 2015-2023',
  start: P.start,
  months: P.months,
  seed: P.seed,
  cardSlots: 3,
  cardPool: ['C5', 'C9', 'C10', 'C12', 'C1', 'C6'],
  lucasApplicable: true,
  usesSacrifice: false,
  sacrificeReference: null,
  historicalRef: 'eurozone',
  pop: P.pop,
  levers: [
    { id: 'policyRate', group: 'monetaire', badge: 'Taux · BCE', kind: 'range', min: 0, max: 0.06, initial: P.i0 },
    { id: 'ltro', group: 'monetaire', badge: 'LTRO · 3 ans', kind: 'range', min: 0, max: 1, initial: 0 },
    { id: 'qe', group: 'monetaire', badge: 'QE · bilan', kind: 'range', min: 0, max: 1, initial: 0 },
    { id: 'spending', group: 'budgetaire', badge: 'NGEU · relance', kind: 'range', min: -0.02, max: 0.06, initial: 0 },
    { id: 'energyCheque', group: 'budgetaire', badge: 'Chèque · énergie', kind: 'toggle', min: 0, max: 1, initial: 0 },
    { id: 'wageIndexation', group: 'travail', badge: 'Salaires · indexés', kind: 'range', min: 0, max: 1, initial: 0.2 },
    { id: 'valueChains', group: 'structurel', badge: 'Boyer · chaînes', kind: 'toggle', min: 0, max: 1, initial: 0 },
    { id: 'energyTransition', group: 'structurel', badge: 'Couppey · transition', kind: 'toggle', min: 0, max: 1, initial: 0 },
    { id: 'priceFreeze', group: 'budgetaire', badge: 'Bouclier · tarifaire', kind: 'toggle', min: 0, max: 1, initial: 0 },
  ],
  init: () => ({
    macro: {
      pi: P.pi0,
      piCore: P.piCore0,
      piE: P.piE0,
      u: P.u0,
      uStar: P.uStar,
      i: P.i0,
      C: P.C0,
      pop: P.pop0,
      debt: P.debtSouth0,
      gPot: P.gPot,
      g: P.gPot,
      gap: (P.uStar - P.u0) / P.kappa,
    },
    ext: {
      pressure: (P.uStar - P.u0) / P.kappa,
      surprise: 0,
      z: 0,
      dN: P.debtNorth0,
      dS: P.debtSouth0,
      spread: spreadSouth(P.debtSouth0, P.i0, 0, 0, false),
      iD: 0.02,
      vcMonths: 0,
      etMonths: 0,
      sRaw: 0,
      sEff: 0,
    },
  }),
  dynamics(ctx) {
    const s = ctx.draft;
    const m = s.macro;
    const prev = ctx.prev.macro;
    const L = s.levers;
    const e = s.ext;
    m.i = L['policyRate'] ?? P.i0;
    const qe = L['qe'] ?? 0;
    const ltro = L['ltro'] ?? 0;
    const wIdx = L['wageIndexation'] ?? 0;

    // Choc d'offre importé ; seuls les leviers structurels le réduisent, lentement.
    e['vcMonths'] = (L['valueChains'] ?? 0) === 1 ? (e['vcMonths'] ?? 0) + 1 : Math.max(0, (e['vcMonths'] ?? 0) - 1);
    e['etMonths'] = (L['energyTransition'] ?? 0) === 1 ? (e['etMonths'] ?? 0) + 1 : Math.max(0, (e['etMonths'] ?? 0) - 1);
    const sRaw = supplyShock(ctx.year, ctx.month);
    e['sRaw'] = sRaw;
    const cut =
      P.valueChainCut * clamp((e['vcMonths'] ?? 0) / P.valueChainRamp, 0, 1) +
      P.transitionCut * clamp((e['etMonths'] ?? 0) / P.transitionRamp, 0, 1);
    m.s = (sRaw > 0 ? sRaw * (1 - clamp(cut, 0, 0.8)) : sRaw) + ctx.randomShock;

    // Anticipations : elles suivent la sous-jacente (✅ Lagarde : ne réagir que si l'inflation durable se reflète
    // dans la sous-jacente) ; le choc d'offre n'y entre que par les effets de second tour. Ancrage ; guidance (C9).
    const piEAd = ctx.lucas ? prev.piE : adaptiveExpectation(prev.piE, prev.piCore, lambdaMonthly(GLOBAL.lambdaQuarter));
    let piE = anchorExpectation(piEAd, P.target, m.C, P.anchorPull);
    if (ctx.mods.forwardGuidance) piE = anchorExpectation(piE, P.target, m.C, P.fgPull);

    // Demande (Covid : repli 2020 ✅), sous-jacente (Phillips + effets de second tour), inflation totale.
    const zPrev = e['z'] ?? 0;
    const z = covidZ(ctx.tSim);
    e['z'] = z;
    const pressure = demandPressure(e['pressure'] ?? 0, gapStar(ctx, L, z), P.theta);
    const pressureAnt = demandPressure(e['pressure'] ?? 0, gapStar(ctx, ctx.prev.prevLevers, zPrev), P.theta);
    e['pressure'] = pressure;
    e['sEff'] = m.s;
    const sLag = ctx.lagExt('sEff', P.secondRoundLag);
    const secondRound = (P.secondRoundBase + P.secondRoundIndexation * wIdx) * Math.max(0, sLag);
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
      s: secondRound,
      extraPi: -(ctx.mods.hartz ? P.hartzPi : 0),
    });
    e['surprise'] = out.surprise;
    m.gap = out.gap;
    m.uStar = P.uStar;
    m.u = clamp(out.u + (ctx.mods.hartz ? P.hartzU : 0), 0.02, 0.3);
    m.piE = out.piE;
    const core = out.pi;
    const pi = ctx.realize(core + m.s);
    m.piCore = core;

    // Popularité : leviers.
    if (qe > 0) ctx.popDelta(-P.qePop * qe);
    if ((L['energyCheque'] ?? 0) === 1 || ctx.mods.energyCheque) ctx.popDelta(P.chequePop);
    if (wIdx > 0) ctx.popDelta(P.indexPop * wIdx * clamp(pi / 0.05, 0, 1));
    if (ctx.freezeActive) ctx.popDelta(-P.freezePop);

    // Spread et dettes des deux blocs (E12, E13).
    m.rE = realRateExAnte(m.i, m.piE);
    e['iD'] = (e['iD'] ?? 0.02) + P.debtRateSmoothing * (m.i - (e['iD'] ?? 0.02));
    e['spread'] = spreadSouth(e['dS'] ?? P.debtSouth0, m.i, qe, ltro, ctx.mods.liquidity);
    const iDS = (e['iD'] ?? 0.02) + (e['spread'] ?? 0);
    m.r = realRateExPost(iDS, pi);
    m.g = P.gPot + (m.gap - ctx.lag('gap', 12));
    m.def =
      (L['spending'] ?? 0) +
      (L['energyTransition'] ?? 0) * P.transitionDeficit +
      ((L['energyCheque'] ?? 0) === 1 || ctx.mods.energyCheque ? P.chequeDeficit : 0) +
      (ctx.freezeActive ? P.freezeDeficit : 0) -
      P.stabilizers * m.gap;
    e['dS'] = debtStep(e['dS'] ?? P.debtSouth0, iDS, pi, m.g, m.def);
    e['dN'] = debtStep(e['dN'] ?? P.debtNorth0, e['iD'] ?? 0.02, pi, m.g, m.def * 0.5);
    m.debt = e['dS'] ?? P.debtSouth0;
    m.C = updateCredibility(m.C, leanAgainstInflation(core, P.target, m.rE, P.rStar, 0.03), P.credSpeed, 0);
  },
  evaluate(s) {
    const m = s.macro;
    const open = reached(s, P.winFrom.year, P.winFrom.month);
    const ok =
      open &&
      m.piCore >= P.winCoreLow &&
      m.piCore <= P.winCoreHigh &&
      m.gap >= P.winGap &&
      (s.ext['spread'] ?? 1) <= P.winSpread &&
      m.pop >= P.winPop &&
      pricesFree(s);
    const win = streak(s, 'win', ok);
    const deep = streak(s, 'recession', m.gap <= P.loseGap);
    if (win >= P.winMonths) return { status: 'victory', cause: 'cible_tenue' };
    if ((s.ext['spread'] ?? 0) >= P.loseSpread) return { status: 'defeat', cause: 'crise_des_spreads' };
    if (deep >= P.loseGapMonths) return { status: 'defeat', cause: 'recession_profonde' };
    if (m.pi12 >= P.losePi) return { status: 'defeat', cause: 'hyperinflation' };
    return null;
  },
  alerts: (s) => {
    const out = genericAlerts(s, { piHigh: 0.05, uHigh: 0.11 });
    if ((s.ext['spread'] ?? 0) > 0.04) out.push({ code: 'spread', severity: 'critical', label: 'Spreads qui divergent' });
    if (s.macro.s > 0.03) out.push({ code: 'choc_offre', severity: 'warning', label: "Choc d'offre importé" });
    return out;
  },
  signals: (s) => ({
    factorySmoke: clamp01(0.5 + s.macro.gap * 8 - s.macro.s * 4),
    shortageLevel: clamp01(s.macro.S / 100 + Math.max(0, s.macro.s) * 5),
    marczewskiLoopIntensity: clamp01((s.levers['wageIndexation'] ?? 0) * Math.max(0, s.macro.pi) / 0.06),
  }),
  phillips: (s) => standardPhillipsView(s, P.alpha, s.difficulty === 'normal' ? 'friedman' : 'lucas'),
};
