// Niveau 5 — France 1983-1993 (désinflation compétitive). ✅ = cours-inflation.md §4.3 ; cours-phillips.md §3.2 ; ⚙️ = calibrage.

export const FRANCE1983 = {
  start: { year: 1983, month: 0 }, // ✅ Mauroy 1983
  months: 132, // ⚙️ jusqu'à déc. 1993 (✅ excédent en 1993)
  seed: 1983, // ⚙️

  // État initial
  pi0: 0.12, // ⚙️ (≈ 13,5 % en 1980 ✅, légèrement réduit)
  piE0: 0.1, // ⚙️
  u0: 0.08, // ⚙️ (aucun chiffre de chômage français dans le cours)
  uStar: 0.08, // ⚙️
  i0: 0.12, // ⚙️
  C0: 0.3, // ⚙️
  pop0: 50, // ⚙️
  debt0: 0.25, // ⚙️
  B0: -14.3, // ✅ solde commercial 1982 : −14,3 Mds€ (illustration 18)
  iota0: 0.9, // ⚙️ (specs E4)
  privDebt0: 1.0, // ⚙️ indice de dette réelle des entreprises

  // Prix (E2 + E4 + E14, change fixe SME ✅)
  alpha: 0.5, // ✅ ordre de grandeur : pente ≈ 0,5
  priceSpeed: 0.1, // ⚙️
  piStar: 0.035, // ⚙️ inflation des partenaires du SME (aucun chiffre retenu du cours)
  target: 0.03, // ⚙️
  anchorPull: 0.05, // ⚙️
  credSpeed: 0.08, // ⚙️
  credMaxDeficit: 0.02, // ⚙️ crédibilité seulement si le budget est « moins expansionniste »

  // Demande
  kappa: 0.4, // ⚙️
  theta: 0.15, // ⚙️
  b: 1.0, // ⚙️
  rStar: 0.03, // ⚙️
  c: 0.5, // ⚙️
  kP: 0.1, // ⚙️ (Pigou ✅ concept)
  L: 9, // ⚙️
  fPriv: 0.08, // ⚙️ désendettement privé (Fisher 1933 ✅ concept)
  stabilizers: 0.3, // ⚙️
  gPot: 0.02, // ⚙️
  debtRateSmoothing: 1 / 60, // ⚙️

  // Entreprises : profits et dette (effet boomerang ✅)
  profitBase: 0.012, // ⚙️ profits annuels / dette (base)
  profitDeindex: 0.05, // ⚙️ profits supplémentaires quand ι baisse (partage de la VA)
  profitCompetition: 0.01, // ⚙️
  privDebtDefeat: 1.6, // ⚙️ faillites en chaîne

  // Solde commercial (E14 ; dégradation 1983-91 puis amélioration ✅)
  bTheta: 0.4, // ⚙️ points de solde par % de q
  bImport: 2.0, // ⚙️ points de solde par point de déficit discrétionnaire au-delà du niveau initial
  spending0: 0.03, // ⚙️ déficit primaire discrétionnaire initial (relance 1981-82)
  bMu: 0.6, // ⚙️ points de solde par point d'écart de production
  bSpeed: 1 / 24, // ⚙️ ajustement lent (effet retardé ✅)
  bNonPrice: 4.5, // ⚙️ compétitivité hors-prix accumulée (investissement ✅ +9,6 % en 1988, concept)
  bNonPriceSpeed: 0.02, // ⚙️

  // Leviers
  deindexMin: 0.2, // ⚙️
  deindexPop: 0.45, // ⚙️ coût mensuel à désindexation maximale
  competitionEffect: 0.02, // ⚙️ baisse de π pendant la montée en charge
  competitionRamp: 24, // ⚙️
  competitionPop: 0.2, // ⚙️
  competitionU: 0.005, // ⚙️ hausse temporaire du chômage (restructurations)
  barreDeficitCut: 0.01, // ⚙️ carte C11 (rigueur)
  freezePop: 0.5, // ⚙️

  // Fin de partie
  winB: 0, // ✅ « excédentaire en 1993 »
  winPi: 0.03, // ✅ « < 3 % depuis 1986 » (seuil retenu)
  winU: 0.12, // ⚙️
  winStreak: 3, // ⚙️
  loseU: 0.14, // ⚙️
  loseUMonths: 12, // ⚙️

  pop: { anchor: 50, recovery: 0.04, aPi: 4, piTolerance: 0.05, aU: 0.5, uTolerance: 0.09, aS: 8 }, // ⚙️
} as const;
