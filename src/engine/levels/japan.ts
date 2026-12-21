// Niveau 6 — Japon 1991-2016 : krach, trappe à liquidité, πᵉ « collée », déflation par la dette, Abenomics.

import {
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
import { clamp, clamp01 } from '../math';
import { GLOBAL, lambdaMonthly } from '../params/global';
import { JAPAN as P } from '../params/japan';
import { genericAlerts, leanAgainstInflation, pricesFree, reached, standardPhillipsView, streak } from './common';
import type { LevelContext, LevelDef } from './types';

/** Indice boursier (✅ −60 % entre 1991 et 1993), base 1. */
const assetIndex = (t: number): number =>
  1 - P.assetDrop * clamp((t - P.crashStart + 1) / P.crashMonths, 0, 1);

function gapStar(ctx: LevelContext, levers: Record<string, number>, z: number): number {
  const pass = liquidityPass(ctx.lag('i', P.L), GLOBAL.iFloor, GLOBAL.iTrap);
  const qe = levers['qe'] ?? 0;
  const def = (levers['spending'] ?? 0) + (levers['bankRecap'] ?? 0) * P.bankRecapCost;
  return (
    rateChannel(ctx.lag('rE', P.L), P.rStar, pass, P.b) +
    P.c * def +
    P.qeDemand * Math.sqrt(qe) +
    (ctx.mods.liquidity ? P.liquidityCardDemand : 0) +
    P.wageDemand * (levers['wageIncrease'] ?? 0) +
    z -
    ctx.shortageDrag()
  );
}

export const japanLevel: LevelDef = {
  id: 'japan',
  title: 'Japon, 1991-2016',
  start: P.start,
  months: P.months,
  seed: P.seed,
  cardSlots: 3,
  cardPool: ['C5', 'C9', 'C4', 'C6'],
  lucasApplicable: true,
  usesSacrifice: false,
  sacrificeReference: null,
  historicalRef: 'japan',
  pop: P.pop,
  levers: [
    { id: 'policyRate', group: 'monetaire', badge: 'Taux · 0 %', kind: 'range', min: 0, max: 0.08, initial: P.i0 },
    { id: 'qe', group: 'monetaire', badge: 'QE · bilan', kind: 'range', min: 0, max: 1, initial: 0 },
    { id: 'forwardGuidance', group: 'monetaire', badge: 'Forward · guidance', kind: 'toggle', min: 0, max: 1, initial: 0 },
    { id: 'spending', group: 'budgetaire', badge: 'Keynes · relance', kind: 'range', min: -0.02, max: 0.08, initial: 0 },
    { id: 'wageIncrease', group: 'travail', badge: 'Salaires · partage VA', kind: 'range', min: 0, max: 1, initial: 0 },
    { id: 'structuralReform', group: 'structurel', badge: 'Abe · 3e flèche', kind: 'range', min: 0, max: 1, initial: 0 },
    { id: 'bankRecap', group: 'structurel', badge: 'Banques · fonds propres', kind: 'toggle', min: 0, max: 1, initial: 0 },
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
      gPot: P.gPot0,
      g: P.gPot0,
    },
    ext: { pressure: 0, surprise: 0, z: 0, asset: 1, bank: 1, recovered: 0, credit: 0.04, base: 1, iD: P.i0, gbu: 0, reformMonths: 0 },
  }),
  dynamics(ctx) {
    const s = ctx.draft;
    const m = s.macro;
    const prev = ctx.prev.macro;
    const L = s.levers;
    const e = s.ext;
    const t = ctx.tSim;
    m.i = L['policyRate'] ?? P.i0;
    const qe = L['qe'] ?? 0;
    const w = L['wageIncrease'] ?? 0;
    const reform = L['structuralReform'] ?? 0;

    // Krach et fonds propres bancaires (Fisher 1933, Minsky 1982 ✅ : désendettement, credit crunch).
    e['asset'] = assetIndex(t);
    e['recovered'] = (e['recovered'] ?? 0) + P.bankRecovery + (L['bankRecap'] ?? 0) * P.bankRecapSpeed;
    e['bank'] = clamp(1 - P.bankLink * (1 - (e['asset'] ?? 1)) + (e['recovered'] ?? 0), 0, 1);
    const zPrev = e['z'] ?? 0;
    const z = -P.zBank * (1 - (e['bank'] ?? 1));
    e['z'] = z;

    // Anticipations : adaptatives, « collées » à la hausse tant que les salaires ne suivent pas (✅ échec des Abenomics).
    const lambda = lambdaMonthly(GLOBAL.lambdaQuarter);
    const up = prev.pi > prev.piE;
    const lambdaEff = up ? lambda * (P.stickiness + (1 - P.stickiness) * w) : lambda;
    let piE = ctx.lucas ? prev.piE : prev.piE + lambdaEff * (prev.pi - prev.piE);
    const fg = (L['forwardGuidance'] ?? 0) === 1 || ctx.mods.forwardGuidance;
    if (fg) piE = anchorExpectation(piE, P.target, m.C, P.fgPull * (1 - P.fgWageShare + P.fgWageShare * w));
    piE = anchorExpectation(piE, P.target, m.C, P.anchorPull);

    // Demande et Phillips.
    const pressure = demandPressure(e['pressure'] ?? 0, gapStar(ctx, L, z), P.theta);
    const pressureAnt = demandPressure(e['pressure'] ?? 0, gapStar(ctx, ctx.prev.prevLevers, zPrev), P.theta);
    e['pressure'] = pressure;
    e['reformMonths'] = reform > 0 ? Math.min(24, (e['reformMonths'] ?? 0) + reform) : Math.max(0, (e['reformMonths'] ?? 0) - 1);
    const reformRamp = (e['reformMonths'] ?? 0) / 24;
    // Poussée salariale qui s'éteint quand les anticipations atteignent la cible (pas de spirale infinie).
    const wagePush = P.wagePi * w * clamp(1 - Math.max(0, piE) / P.target, 0, 1);
    const extraPi =
      wagePush -
      P.reformPi * reform * (1 - reformRamp) -
      (ctx.mods.productivity ? P.productivityCardPi : 0) +
      ctx.randomShock;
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
    m.uStar = P.uStar;
    m.u = clamp(out.u + P.wageU * w, 0.005, 0.3);
    m.piE = out.piE;
    // Rigidité nominale à la baisse : la déflation s'amortit sous le plancher.
    let piLat = out.pi;
    if (piLat < P.downwardFloor) piLat = P.downwardFloor + P.floorSoftness * (piLat - P.downwardFloor);
    const pi = ctx.realize(piLat);
    m.piCore = pi;
    if (ctx.freezeActive) ctx.popDelta(-P.freezePop);
    if (w > 0) ctx.popDelta(P.wagePop * w);
    if (reform > 0) ctx.popDelta(-P.reformPop * reform);

    // Taux, dette (la déflation alourdit d ✅), crédit, base monétaire (✅ ×3 entre 2010 et 2015).
    m.rE = realRateExAnte(m.i, m.piE);
    e['iD'] = (e['iD'] ?? P.i0) + P.debtRateSmoothing * (Math.max(0, m.i - P.qeDebtRate * qe) - (e['iD'] ?? P.i0));
    m.r = realRateExPost(e['iD'] ?? m.i, pi);
    const fade = clamp(t / P.gPotFadeMonths, 0, 1);
    m.gPot = P.gPot0 + (P.gPotLate - P.gPot0) * fade + P.reformG * reform * reformRamp;
    m.g = m.gPot + (m.gap - ctx.lag('gap', 12));
    m.def = (L['spending'] ?? 0) + (L['bankRecap'] ?? 0) * P.bankRecapCost - P.stabilizers * m.gap;
    m.debt = debtStep(prev.debt, e['iD'] ?? m.i, pi, m.g, m.def);
    e['credit'] =
      P.creditBase + P.creditBank * ((e['bank'] ?? 1) - 0.5) + P.qeCredit * Math.sqrt(qe) - 0.5 * Math.max(0, m.rE - P.rStar);
    e['base'] = (e['base'] ?? 1) * Math.exp((Math.log(3) / 60) * qe);

    // Crédibilité : en déflation, il faut un taux réel bas… impossible à i = 0 si πᵉ < 0, sauf QE / guidance.
    const lean = leanAgainstInflation(pi, P.target, m.rE, P.rStar, 0.02) + (pi < P.target ? P.qeCredibility * qe + (fg ? P.fgCredibility : 0) : 0);
    m.C = updateCredibility(m.C, clamp(lean, -1, 1), P.credSpeed, 0);

    // Badge Good / Bad / Ugly (Bordo & Filardo 2005 ✅).
    e['gbu'] =
      m.pi12 <= P.uglyPi && m.gap <= P.uglyGap ? 3 : m.pi12 < 0 && m.gap < 0 ? 2 : m.pi12 < 0 && m.g >= m.gPot ? 1 : 0;
  },
  evaluate(s) {
    const m = s.macro;
    const open = reached(s, P.winFrom.year, P.winFrom.month);
    const ok = open && m.pi12 >= P.winPi && m.piE > 0 && (s.ext['credit'] ?? 0) > 0 && m.debt <= P.winDebtMax && pricesFree(s);
    const win = streak(s, 'win', ok);
    const ugly = streak(s, 'ugly', (s.ext['gbu'] ?? 0) === 3);
    if (win >= P.winMonths) return { status: 'victory', cause: 'sortie_de_trappe' };
    if (m.debt >= P.loseDebt) return { status: 'defeat', cause: 'defaut_souverain' };
    if (ugly >= P.uglyMonths) return { status: 'defeat', cause: 'deflation_ugly' };
    return null;
  },
  alerts: (s) => {
    const out = genericAlerts(s, { uHigh: 0.045, debtHigh: 2.5 });
    if (s.macro.pi12 < 0) out.push({ code: 'deflation', severity: (s.ext['gbu'] ?? 0) === 3 ? 'critical' : 'warning', label: 'Déflation' });
    if (s.macro.i <= GLOBAL.iTrap) out.push({ code: 'trappe', severity: 'warning', label: 'Trappe à liquidité' });
    return out;
  },
  signals: (s) => ({
    frostLevel: clamp01(-s.macro.pi12 / 0.02 + (s.macro.piE < 0 ? 0.3 : 0)),
    constructionActivity: clamp01(0.5 + (s.ext['credit'] ?? 0) * 8),
    velocitySpeed: clamp01(0.3 + s.macro.pi12 * 5),
  }),
  phillips: (s) => standardPhillipsView(s, P.alpha, s.difficulty === 'normal' ? 'friedman' : 'lucas'),
};
