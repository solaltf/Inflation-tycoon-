// Niveau 7 — Zone euro 2015-2023 (lowflation, Covid, choc d'offre). ✅ = cours-inflation.md §2.3, §4.4-4.5 ; 📈 = lecture graphique ; ⚙️ = calibrage.

export const EUROZONE = {
  start: { year: 2015, month: 0 }, // ⚙️
  months: 108, // ⚙️ jusqu'à déc. 2023
  seed: 2015, // ⚙️

  // État initial
  pi0: 0.001, // 📈 zone € 2015 ≈ 0,1 % (illustration 10)
  piCore0: 0.006, // ⚙️
  piE0: 0.005, // ⚙️
  i0: 0, // ✅ taux nul (lowflation, trappe)
  u0: 0.1, // ⚙️
  uStar: 0.09, // ⚙️
  C0: 0.6, // ⚙️
  pop0: 55, // ⚙️
  debtNorth0: 0.6, // ⚙️ bloc N
  debtSouth0: 1.1, // ⚙️ bloc S

  // Phillips / demande
  alpha: 0.5, // ✅ ordre de grandeur : pente ≈ 0,5
  kappa: 0.4, // ⚙️
  theta: 0.15, // ⚙️
  b: 1.0, // ⚙️
  rStar: 0.01, // ⚙️
  c: 0.4, // ⚙️
  L: 9, // ⚙️
  target: 0.02, // ✅ cible BCE 2 %
  anchorPull: 0.02, // ⚙️
  credSpeed: 0.03, // ⚙️
  stabilizers: 0.3, // ⚙️
  gPot: 0.012, // ⚙️
  debtRateSmoothing: 1 / 60, // ⚙️

  // Chocs (dates ✅ : repli 2020, rebond 2021, pic 2022 ; amplitudes ⚙️)
  covidStart: { year: 2020, month: 2 }, // ✅ mars 2020 (TLTRO 12 mars)
  covidZ: -0.12, // ⚙️
  covidDecay: 0.92, // ⚙️ par mois
  supplyPath: [
    // [année, mois (0-11), s annualisé] — interpolation linéaire ⚙️
    [2019, 11, 0],
    [2020, 5, -0.01],
    [2021, 0, 0],
    [2021, 11, 0.03],
    [2022, 5, 0.06],
    [2022, 11, 0.045],
    [2023, 11, 0.01],
  ] as const,
  secondRoundBase: 0.15, // ⚙️ effets de second tour du choc d'offre sur la sous-jacente
  secondRoundIndexation: 0.4, // ⚙️ supplément si les salaires sont indexés
  secondRoundLag: 6, // ⚙️

  // Spread souverain (E13)
  spread0: 0.01, // ⚙️ σ0
  spreadDebt: 0.02, // ⚙️ σ1
  spreadDebtThreshold: 1.0, // ⚙️
  spreadRate: 0.36, // ⚙️ σ2
  spreadRateNeutral: 0.01, // ⚙️
  spreadQe: 0.012, // ⚙️ baisse du spread par le QE à fond
  spreadLtro: 0.004, // ⚙️
  spreadPepp: 0.01, // ⚙️ carte C5

  // Leviers
  qeDemand: 0.012, // ⚙️ (√QE)
  qePop: 0.1, // ⚙️ (✅ idée : le soutien des BC profite surtout aux détenteurs de patrimoine)
  ltroDemand: 0.008, // ⚙️
  peppDemand: 0.015, // ⚙️ carte C5
  fgPull: 0.03, // ⚙️ carte C9
  chequePop: 0.8, // ⚙️ chèque énergie (✅ 100 €, 5,8 M de ménages)
  chequeDeficit: 0.003, // ⚙️
  indexPop: 0.5, // ⚙️
  valueChainCut: 0.4, // ⚙️ part du choc d'offre évitée (Boyer ✅ idée)
  valueChainRamp: 18, // ⚙️
  transitionCut: 0.3, // ⚙️ (Couppey-Soubeyran ✅ idée)
  transitionRamp: 24, // ⚙️
  transitionDeficit: 0.005, // ⚙️
  hartzPi: 0.008, // ⚙️ carte C12 : modération salariale (piège en lowflation)
  hartzU: 0.005, // ⚙️
  freezePop: 0.2, // ⚙️
  freezeDeficit: 0.004, // ⚙️

  // Fin de partie
  winFrom: { year: 2022, month: 0 }, // ⚙️
  winCoreLow: 0.015, // ⚙️ « autour de 2 % » (✅ cible)
  winCoreHigh: 0.025, // ⚙️
  winMonths: 12, // ⚙️
  winGap: -0.02, // ⚙️
  winSpread: 0.03, // ⚙️
  winPop: 25, // ⚙️
  loseSpread: 0.06, // ⚙️
  loseGap: -0.05, // ⚙️
  loseGapMonths: 6, // ⚙️
  losePi: 0.2, // ⚙️

  pop: { anchor: 55, recovery: 0.04, aPi: 12, piTolerance: 0.03, aU: 1.0, uTolerance: 0.1, aS: 8 }, // ⚙️
} as const;
