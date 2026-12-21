// Niveau 6 — Japon 1991-2016 (trappe à liquidité, déflation par la dette). ✅ = cours-inflation.md §4.4 ; ⚙️ = calibrage.

export const JAPAN = {
  start: { year: 1991, month: 0 }, // ✅ krach 1991
  months: 312, // ⚙️ jusqu'à déc. 2016 (✅ repère 2016)
  seed: 1991, // ⚙️

  // État initial
  pi0: 0.025, // ⚙️
  piE0: 0.02, // ⚙️
  u0: 0.025, // ⚙️
  uStar: 0.025, // ⚙️
  i0: 0.06, // ⚙️
  C0: 0.5, // ⚙️
  pop0: 60, // ⚙️
  debt0: 0.75, // ✅ dette publique 75 % du PIB (1992)

  // Krach (✅ Nikkei −60 % entre 1991 et 1993)
  crashStart: 1, // ✅ T+1 mois (fiche du niveau)
  crashMonths: 36, // ✅ 1991-1993
  assetDrop: 0.6, // ✅ −60 %
  bankLink: 0.8, // ⚙️ part de la chute d'actifs reportée sur les fonds propres bancaires
  bankRecovery: 0.0012, // ⚙️ reconstitution mensuelle naturelle des fonds propres
  bankRecapSpeed: 0.006, // ⚙️ levier « Banques · recapitalisation »
  bankRecapCost: 0.01, // ⚙️ déficit
  zBank: 0.08, // ⚙️ credit crunch : perte de demande quand les fonds propres manquent

  // Phillips / demande
  alpha: 0.5, // ✅ ordre de grandeur : pente ≈ 0,5
  kappa: 0.4, // ⚙️
  theta: 0.12, // ⚙️
  b: 1.0, // ⚙️
  rStar: 0.01, // ⚙️
  c: 0.3, // ⚙️
  L: 9, // ⚙️
  stabilizers: 0.3, // ⚙️
  gPot0: 0.03, // ⚙️
  gPotLate: 0.01, // ⚙️ (✅ croissance 1 % en 2016, repère)
  gPotFadeMonths: 120, // ⚙️
  debtRateSmoothing: 1 / 60, // ⚙️
  target: 0.02, // ⚙️ (« bonne » inflation : 2 % ✅ BCE ; cible retenue pour l'ancrage)
  anchorPull: 0.01, // ⚙️
  credSpeed: 0.02, // ⚙️
  stickiness: 0.3, // ⚙️ part de λ à la hausse quand les salaires ne suivent pas (πᵉ « collé »)
  downwardFloor: -0.015, // ⚙️ rigidité nominale à la baisse (salaires)
  floorSoftness: 0.3, // ⚙️

  // Leviers
  qeDemand: 0.025, // ⚙️ effet de demande du QE à fond (rendement décroissant : √QE)
  qeCredit: 0.03, // ⚙️ effet sur le crédit
  qeDebtRate: 0.01, // ⚙️ baisse du taux apparent de la dette
  qeCredibility: 0.2, // ⚙️ le QE aide la crédibilité quand π < cible
  fgCredibility: 0.3, // ⚙️
  fgPull: 0.05, // ⚙️ rappel mensuel de πᵉ vers la cible (forward guidance)
  fgWageShare: 0.7, // ⚙️ part de l'efficacité de la guidance conditionnée aux salaires (✅ échec : salaires réels)
  wagePi: 0.012, // ⚙️ coûts salariaux (hausse de π à fond)
  wageDemand: 0.01, // ⚙️ consommation (✅ canal salaire-consommation, idée)
  wagePop: 0.2, // ⚙️
  wageU: 0.004, // ⚙️ chômage (coût du travail)
  reformG: 0.005, // ⚙️ croissance potentielle
  reformPi: 0.006, // ⚙️ « bonne » déflation (Bordo & Filardo ✅ concept) : piège
  reformPop: 0.2, // ⚙️
  productivityCardPi: 0.01, // ⚙️ carte C4
  liquidityCardDemand: 0.01, // ⚙️ carte C5
  freezePop: 0.5, // ⚙️
  creditBase: -0.02, // ⚙️ crédit réel (croissance annuelle) hors fonds propres
  creditBank: 0.06, // ⚙️

  // Fin de partie
  winFrom: { year: 1998, month: 0 }, // ⚙️ fenêtre de victoire
  winPi: 0.01, // ⚙️
  winMonths: 12, // ⚙️
  winDebtMax: 3.0, // ⚙️
  loseDebt: 3.5, // ⚙️
  uglyPi: -0.02, // ⚙️
  uglyGap: -0.03, // ⚙️
  uglyMonths: 12, // ⚙️

  pop: { anchor: 60, recovery: 0.04, aPi: 4, piTolerance: 0.04, aU: 1.5, uTolerance: 0.045, aS: 8 }, // ⚙️
} as const;
