// Niveau 2 — France 1945-1948 : écart inflationniste (E10, Keynes 1936 tel que cité en cours) et canal
// salaire-consommation (Marczewski 1977). Tant que l'offre est contrainte, la demande ne nourrit que les prix.

import { adaptiveExpectation } from '../core';
import { clamp, clamp01, toAnnual } from '../math';
import { GLOBAL, lambdaMonthly } from '../params/global';
import { FRANCE1945 as P } from '../params/france1945';
import { genericAlerts, pricesFree, streak } from './common';
import type { LevelDef } from './types';

export const france1945Level: LevelDef = {
  id: 'france1945',
  title: 'France, 1945-1948',
  start: P.start,
  months: P.months,
  seed: P.seed,
  cardSlots: 2,
  cardPool: ['C6', 'C2'],
  lucasApplicable: false,
  usesSacrifice: false,
  sacrificeReference: null,
  historicalRef: 'france1945',
  pop: P.pop,
  levers: [
    { id: 'forcedSaving', group: 'monetaire', badge: 'Épargne · forcée', kind: 'toggle', min: 0, max: 1, initial: 0 },
    { id: 'spending', group: 'budgetaire', badge: 'Keynes · relance', kind: 'range', min: 0, max: P.spendingMax, initial: 0 },
    { id: 'taxes', group: 'budgetaire', badge: 'Keynes · fiscalité', kind: 'range', min: P.T0, max: P.taxMax, initial: P.T0 },
    { id: 'savingsCall', group: 'budgetaire', badge: 'Appel · épargne', kind: 'range', min: 0, max: P.callMax, initial: 0 },
    { id: 'wageFreeze', group: 'travail', badge: 'Marczewski · salaires', kind: 'toggle', min: 0, max: 1, initial: 0 },
    { id: 'investment', group: 'structurel', badge: 'Reconstruction · offre', kind: 'range', min: 0, max: P.investMax, initial: 0 },
    { id: 'priceFreeze', group: 'structurel', badge: 'Rationnement · tickets', kind: 'toggle', min: 0, max: 1, initial: 0 },
  ],
  init: () => {
    const O = P.Q0 - P.G0;
    const D = P.Q0 - P.T0 - P.S0;
    return {
      macro: { pi: 0, piE: P.piE0, pop: P.pop0, u: 0.05, uStar: 0.05, gap: (D - O) / O },
      ext: { Q: P.Q0, O, D, gapAbs: D - O, gapRatio: (D - O) / O, sRate: P.S0 / P.Q0, erosion: 0, I: 0, G: P.G0, T: P.T0, S: P.S0, priceIndex: 100 },
    };
  },
  dynamics(ctx) {
    const s = ctx.draft;
    const m = s.macro;
    const e = s.ext;
    const L = s.levers;
    const piPrev = ctx.prev.macro.pi;

    // Capacité : la reconstruction n'ajoute de l'offre qu'avec retard (✅ effets productifs différés).
    const Q = (e['Q'] ?? P.Q0) + (P.investReturn * ctx.lagExt('I', P.investLag)) / 12;
    const I = L['investment'] ?? 0;
    const G = P.G0 + (L['spending'] ?? 0) + I;
    const T = ((L['taxes'] ?? P.T0) / P.Q0) * Q;

    // Épargne : désir de consommer (dérive vers le plancher) + fuite devant la monnaie + appel à l'épargne.
    let sRate = e['sRate'] ?? P.S0 / P.Q0;
    sRate += P.sSpeed * (P.sFloor / P.Q0 - sRate);
    e['sRate'] = sRate;
    const callEff = Math.exp(-Math.max(0, piPrev) / P.callEffScale);
    const sEff = Math.max(0, sRate - P.sFlight * Math.max(0, piPrev) * (P.S0 / P.Q0)) + ((L['savingsCall'] ?? 0) / P.Q0) * callEff;
    const S = sEff * Q;

    // E10 : O = Y − G ; D = Y − T − S ; écart = D − O (✅).
    const O = Q - G;
    const D = Q - T - S;
    const gapAbs = D - O;
    const gapRatio = gapAbs / Math.max(O, 1);
    const forced = (L['forcedSaving'] ?? 0) === 1 ? P.forcedShare * Math.max(0, gapRatio) : 0;

    // Ajustement par les prix, progressif ; l'érosion du pouvoir d'achat referme l'écart tant que les revenus ne rattrapent pas.
    const erosion = e['erosion'] ?? 0;
    const gEff = gapRatio - forced - erosion;
    const piMLatent = gEff >= 0 ? P.phiP * gEff : P.phiP * P.phiDown * gEff;
    const pi = ctx.realize(toAnnual(piMLatent));
    const piM = m.piM;
    // Canal salaire-consommation (Marczewski) : les revenus rattrapent les prix ⇒ l'écart renaît.
    const catchUp = P.wageCatchUp * ((L['wageFreeze'] ?? 0) === 1 ? P.wageFreezeFactor : 1);
    e['erosion'] = clamp(erosion * (1 - catchUp) + piM, -0.5, 2);

    e['Q'] = Q;
    e['I'] = I;
    e['G'] = G;
    e['T'] = T;
    e['S'] = S;
    e['O'] = O;
    e['D'] = D;
    e['gapAbs'] = gapAbs;
    e['gapRatio'] = gapRatio;
    e['priceIndex'] = 100 * Math.exp(m.logP);

    m.gap = gapRatio;
    m.piE = adaptiveExpectation(ctx.prev.macro.piE, pi, lambdaMonthly(GLOBAL.lambdaQuarter));
    m.piCore = pi;
    m.u = 0.05;
    m.uStar = 0.05;
    m.def = (G - T) / Q;

    // Popularité : coûts des leviers.
    ctx.popDelta(-P.taxPop * (((L['taxes'] ?? P.T0) - P.T0) / (P.taxMax - P.T0)));
    if ((L['forcedSaving'] ?? 0) === 1) ctx.popDelta(-P.forcedPop);
    if ((L['wageFreeze'] ?? 0) === 1) ctx.popDelta(-P.wageFreezePop);
    ctx.popDelta(-P.callPop * ((L['savingsCall'] ?? 0) / P.callMax));
    if (ctx.freezeActive) ctx.popDelta(-P.rationPop);
  },
  evaluate(s) {
    const e = s.ext;
    const ok =
      (e['gapAbs'] ?? Infinity) <= P.winGapShare * (e['O'] ?? 0) && s.macro.pi12 <= P.winPi && pricesFree(s);
    const win = streak(s, 'objectif', ok);
    const flambee = streak(s, 'flambee', s.macro.pi >= P.losePi);
    if (win >= P.winMonths && s.macro.pop >= P.winPop) return { status: 'victory', cause: 'ecart_resorbe' };
    if (flambee >= P.loseMonths) return { status: 'defeat', cause: 'flambee_des_prix' };
    return null;
  },
  alerts: (s) => {
    const out = genericAlerts(s, {});
    const g = s.ext['gapRatio'] ?? 0;
    if (s.macro.pi >= 0.4) out.push({ code: 'flambee', severity: 'critical', label: 'Flambée des prix' });
    else if (g > 0.15) out.push({ code: 'ecart', severity: 'warning', label: 'Écart inflationniste' });
    return out;
  },
  signals: (s) => ({
    constructionActivity: clamp01((s.levers['investment'] ?? 0) / P.investMax),
    shortageLevel: clamp01(Math.max(s.macro.S / 100, (s.ext['gapRatio'] ?? 0) / 0.4)),
    marczewskiLoopIntensity: clamp01((s.ext['erosion'] ?? 0) / 0.3),
    protestLevel: clamp01(1 - s.macro.pop / 100),
    factorySmoke: clamp01(((s.ext['Q'] ?? P.Q0) - P.Q0) / 1500),
  }),
  phillips: () => null,
};
