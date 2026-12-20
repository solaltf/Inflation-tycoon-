// Niveau 5 — France 1983-1993 : désinflation compétitive (4 étapes de Mauroy), SME, effet boomerang, Geerolf.

import {
  adaptiveExpectation,
  aggregateInflation,
  aggregateSlope,
  anchorExpectation,
  debtStep,
  demandPressure,
  liquidityPass,
  rateChannel,
  okun,
  privateDebtStep,
  realExchangeStep,
  realRateExAnte,
  realRateExPost,
  tradablesInflation,
  updateCredibility,
} from '../core';
import { clamp, clamp01, toMonthly } from '../math';
import { GLOBAL, lambdaMonthly } from '../params/global';
import { FRANCE1983 as P } from '../params/france1983';
import { genericAlerts, leanAgainstInflation, pricesFree, standardPhillipsView, streak } from './common';
import type { LevelContext, LevelDef } from './types';

function gapStar(ctx: LevelContext, levers: Record<string, number>, privDebt: number): number {
  const pass = liquidityPass(ctx.lag('i', P.L), GLOBAL.iFloor, GLOBAL.iTrap);
  const def = (levers['spending'] ?? 0) - (ctx.mods.barre ? P.barreDeficitCut : 0);
  return (
    rateChannel(ctx.lag('rE', P.L), P.rStar, pass, P.b) +
    P.c * def -
    P.fPriv * Math.max(0, privDebt - P.privDebt0) -
    P.kP * Math.max(0, ctx.prev.macro.pi - P.target) -
    ctx.shortageDrag()
  );
}

export const france1983Level: LevelDef = {
  id: 'france1983',
  title: 'France, 1983-1993',
  start: P.start,
  months: P.months,
  seed: P.seed,
  cardSlots: 3,
  cardPool: ['C8', 'C11', 'C6'],
  lucasApplicable: true,
  usesSacrifice: true,
  sacrificeReference: null,
  historicalRef: 'france1983',
  pop: P.pop,
  levers: [
    { id: 'policyRate', group: 'monetaire', badge: 'Mauroy · monétaire', kind: 'range', min: 0.04, max: 0.2, initial: P.i0 },
    { id: 'spending', group: 'budgetaire', badge: 'Mauroy · budget', kind: 'range', min: -0.03, max: 0.05, initial: P.spending0 },
    { id: 'wageIndexation', group: 'travail', badge: 'Mauroy · désindex.', kind: 'range', min: P.deindexMin, max: 1, initial: P.iota0 },
    { id: 'competition', group: 'structurel', badge: 'Mauroy · concurrence', kind: 'range', min: 0, max: 1, initial: 0 },
    { id: 'geerolfView', group: 'structurel', badge: 'Geerolf · taux réel', kind: 'toggle', min: 0, max: 1, initial: 0 },
    { id: 'devaluation', group: 'monetaire', badge: 'Dévaluation · externe', kind: 'oneshot', min: 0, max: 1, initial: 0 },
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
      gPot: P.gPot,
      g: P.gPot,
    },
    ext: { pressure: 0, surprise: 0, piL: P.pi0, q: 1, B: P.B0, nonPrice: 0, privDebt: P.privDebt0, compMonths: 0, iota: P.iota0, iD: P.i0 },
  }),
  onTrigger(state, lever, emit) {
    if (lever === 'devaluation') {
      // ✅ SME : pas de dévaluation externe possible. Tentative = sortie du SME = défaite (fiche du niveau).
      state.flags['devaluationAttempt'] = 1;
      state.flags['used_devaluation'] = 1;
      emit('sortie_sme', 'Sortie du SME');
    }
  },
  dynamics(ctx) {
    const s = ctx.draft;
    const m = s.macro;
    const prev = ctx.prev.macro;
    const L = s.levers;
    const e = s.ext;
    m.i = L['policyRate'] ?? P.i0;

    // Indexation (E4) : levier de désindexation, carte C8 (permanente).
    const iota = clamp((L['wageIndexation'] ?? P.iota0) - (ctx.mods.deindex ? 0.3 : 0), P.deindexMin - 0.1, 1);
    e['iota'] = iota;
    ctx.popDelta((-P.deindexPop * Math.max(0, P.iota0 - iota)) / (P.iota0 - P.deindexMin));

    // Anticipations + ancrage (crédibilité gagnée par une politique monétaire ET budgétaire cohérentes).
    const piEAd = ctx.lucas ? prev.piE : adaptiveExpectation(prev.piE, prev.pi, lambdaMonthly(GLOBAL.lambdaQuarter));
    let piE = anchorExpectation(piEAd, P.target, m.C, P.anchorPull);

    // Demande, emploi.
    const pressure = demandPressure(e['pressure'] ?? 0, gapStar(ctx, L, e['privDebt'] ?? P.privDebt0), P.theta);
    const pressureAnt = demandPressure(e['pressure'] ?? 0, gapStar(ctx, ctx.prev.prevLevers, e['privDebt'] ?? P.privDebt0), P.theta);
    e['pressure'] = pressure;
    let gap = pressure;
    if (ctx.lucas) {
      e['surprise'] = GLOBAL.lucasSurprisePersistence * (e['surprise'] ?? 0) + (pressure - pressureAnt);
      gap = e['surprise'] ?? 0;
      piE += (P.alpha * P.kappa * pressureAnt) / 12;
    }
    const comp = L['competition'] ?? 0;
    e['compMonths'] = comp > 0 ? Math.min(P.competitionRamp, (e['compMonths'] ?? 0) + comp) : Math.max(0, (e['compMonths'] ?? 0) - 1);
    const compRamp = (e['compMonths'] ?? 0) / P.competitionRamp;
    m.gap = gap;
    m.uStar = P.uStar;
    m.u = clamp(okun(P.uStar, P.kappa, gap) + P.competitionU * comp * (1 - compRamp), 0.01, 0.3);
    m.piE = piE;
    if (comp > 0) ctx.popDelta(-P.competitionPop * comp);

    // Prix : inertie indexée (E4), Phillips (E2) pour les non-échangeables, échangeables en change fixe (E14).
    // La concurrence abaisse le niveau des prix pendant sa montée en charge (effet transitoire sur π).
    // Salaires désindexés : ils suivent la norme annoncée, crue à proportion de la crédibilité C.
    const norm = m.C * P.target + (1 - m.C) * piE;
    const piDom =
      iota * prev.pi + (1 - iota) * norm - P.alpha * (m.u - P.uStar) + m.s - P.competitionEffect * comp * (1 - compRamp) + ctx.randomShock;
    const piT = tradablesInflation(piDom, GLOBAL.kappaTFixed, P.piStar, 0);
    const target = aggregateInflation(piDom, piT, GLOBAL.omegaT);
    e['piL'] = (e['piL'] ?? P.pi0) + P.priceSpeed * (target - (e['piL'] ?? P.pi0));
    const pi = ctx.realize(e['piL'] ?? target);
    m.piCore = pi;
    if (ctx.freezeActive) ctx.popDelta(-P.freezePop);

    // Change réel (e fixe dans le SME) et solde commercial retardé.
    e['q'] = realExchangeStep(e['q'] ?? 1, 0, P.piStar, pi);
    const profits = P.profitBase + P.profitDeindex * (P.iota0 - iota) + P.profitCompetition * compRamp;
    const nonPriceTarget = P.bNonPrice * Math.max(0, profits - P.profitBase) * 100;
    e['nonPrice'] = (e['nonPrice'] ?? 0) + P.bNonPriceSpeed * (nonPriceTarget - (e['nonPrice'] ?? 0));
    // Relance ⇒ demande d'importations et glissement vers les non-échangeables (Ilzetzki et al. 2019 ✅).
    const bTarget =
      P.B0 +
      P.bTheta * ((e['q'] ?? 1) - 1) * 100 -
      P.bMu * m.gap * 100 -
      P.bImport * ((L['spending'] ?? 0) - P.spending0) * 100 +
      (e['nonPrice'] ?? 0);
    e['B'] = (e['B'] ?? P.B0) + P.bSpeed * (bTarget - (e['B'] ?? P.B0));

    // Dette des entreprises (Fisher 1933 ✅ : la désinflation alourdit la dette réelle).
    e['privDebt'] = privateDebtStep(e['privDebt'] ?? P.privDebt0, m.i, pi, toMonthly(profits));

    // Taux réels, dette publique, crédibilité.
    m.rE = realRateExAnte(m.i, m.piE);
    e['iD'] = (e['iD'] ?? P.i0) + P.debtRateSmoothing * (m.i - (e['iD'] ?? P.i0));
    m.r = realRateExPost(e['iD'] ?? m.i, pi);
    m.g = P.gPot + (m.gap - ctx.lag('gap', 12));
    m.def = (L['spending'] ?? 0) - P.stabilizers * m.gap;
    m.debt = debtStep(prev.debt, e['iD'] ?? m.i, pi, m.g, m.def);
    const budgetOk = (L['spending'] ?? 0) <= P.credMaxDeficit;
    const lean = leanAgainstInflation(pi, P.target, m.rE, P.rStar, 0.03);
    m.C = updateCredibility(m.C, budgetOk ? lean : Math.min(lean, -0.2), P.credSpeed, 0);
    if (ctx.freezeActive) m.C = clamp01(m.C - 0.01);
  },
  evaluate(s) {
    const m = s.macro;
    if ((s.flags['devaluationAttempt'] ?? 0) === 1) return { status: 'defeat', cause: 'sortie_du_sme' };
    const ok = (s.ext['B'] ?? -99) >= P.winB && m.pi12 <= P.winPi && m.u <= P.winU && pricesFree(s);
    const win = streak(s, 'win', ok);
    const slack = streak(s, 'slack', m.u >= P.loseU);
    if (win >= P.winStreak) return { status: 'victory', cause: 'desinflation_competitive' };
    if (slack >= P.loseUMonths) return { status: 'defeat', cause: 'chomage_massif' };
    if ((s.ext['privDebt'] ?? 0) >= P.privDebtDefeat) return { status: 'defeat', cause: 'faillites_en_chaine' };
    return null;
  },
  alerts: (s) => {
    const out = genericAlerts(s, { piHigh: 0.1, uHigh: 0.11 });
    if ((s.ext['privDebt'] ?? 0) > 1.3) out.push({ code: 'boomerang', severity: 'critical', label: 'Dette des entreprises' });
    if ((s.ext['B'] ?? 0) < -20) out.push({ code: 'solde', severity: 'warning', label: 'Déficit commercial' });
    return out;
  },
  signals: (s) => ({
    marczewskiLoopIntensity: clamp01((s.ext['iota'] ?? P.iota0) * Math.max(0, s.macro.pi) / 0.08),
    constructionActivity: clamp01(0.5 + ((s.ext['B'] ?? P.B0) + 15) / 40),
  }),
  phillips: (s) => {
    const flexible = (s.levers['geerolfView'] ?? 0) === 1;
    const kT = flexible ? GLOBAL.kappaTFlex : GLOBAL.kappaTFixed;
    const slope = aggregateSlope(P.alpha, GLOBAL.omegaT, kT);
    const lucas = s.difficulty !== 'normal';
    return standardPhillipsView(s, slope, lucas ? 'lucas' : flexible ? 'geerolf-flexible' : 'geerolf-fixe', {
      regime: flexible ? 'flexible' : 'fixe',
      kappaT: kT,
      aggregateSlope: slope,
    });
  },
};
