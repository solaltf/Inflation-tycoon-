// Niveau 4 — États-Unis 1980-1983 (Volcker). ✅ = docs/cours-inflation.md §4.3 [D §3.1.3.3] ; ⚙️ = calibrage.

export const US = {
  start: { year: 1980, month: 0 }, // ⚙️ jeu dès janv. 1980 pour partir du chiffre ✅ T1 1980
  months: 48, // ⚙️ jusqu'à déc. 1983 (✅ repère T4 1983)
  seed: 1979, // ⚙️

  // État initial
  pi0: 0.143, // ✅ 14,3 % (T1 1980)
  piE0: 0.12, // ⚙️
  u0: 0.06, // ✅ 6 % (fin 1979)
  uStar: 0.06, // ⚙️ chômage structurel du niveau
  i0: 0.12, // ⚙️
  C0: 0.2, // ⚙️
  pop0: 55, // ⚙️
  debt0: 0.3, // ⚙️ (aucun chiffre de dette américaine dans le cours)
  s0: 0.023, // ⚙️ résidu du 2e choc pétrolier (✅ ×3 en 1979), décroissant
  sDecay: 0.96, // ⚙️ par mois

  // Phillips / demande
  alpha: 1.0, // ⚙️ (specs : 1,0 avant 1980 ; voir §7)
  kappa: 0.6, // ⚙️ (≈ 7,8 / 12,5 : rapport des écarts cumulés ✅)
  L: 9, // ⚙️ retard de transmission des taux (6-12)
  theta: 0.15, // ⚙️ ajustement mensuel de la demande
  b: 1.0, // ⚙️ sensibilité au taux réel ex ante
  rStar: 0.02, // ⚙️ taux réel neutre
  c: 0.5, // ⚙️ effet du déficit primaire discrétionnaire
  kP: 0.1, // ⚙️ encaisses réelles (Pigou 1941, Patinkin 1948 ✅ concept)
  stabilizers: 0.3, // ⚙️ ς
  gPot: 0.025, // ⚙️
  debtRateSmoothing: 1 / 60, // ⚙️ taux apparent de la dette (moyenne lissée)
  target: 0.03, // ⚙️ cible d'ancrage (cohérente avec 3,3 % ✅ T4 1983)

  // Crédibilité
  anchorPull: 0.03, // ⚙️ rappel mensuel vers la cible × C
  credSpeed: 0.05, // ⚙️
  leanScale: 0.04, // ⚙️
  ruleBoost: 1.0, // ⚙️ règle annoncée (Kydland & Prescott ✅ idée)
  ruleAnchorBoost: 0.5, // ⚙️

  // Leviers secondaires
  wageNormEffect: 0.015, // ⚙️ baisse de π (annuelle) d'une norme salariale à fond
  wageNormPop: 0.6, // ⚙️ coût mensuel de popularité
  wageNormErosion: 0.04, // ⚙️ érosion mensuelle de l'efficacité
  productivityS: 0.006, // ⚙️ baisse du choc d'offre après délai
  productivityLag: 12, // ⚙️
  productivityCost: 0.01, // ⚙️ déficit
  freezeConfidenceLoss: 0.01, // ⚙️ perte mensuelle de C sous blocage

  // Événements
  tractorRate: 0.15, // ⚙️ seuil de taux pour la manifestation de tracteurs (✅ événement : C Street NW, Eccles Building)
  tractorMonths: 3, // ⚙️
  tractorPop: 3, // ⚙️
  tractorCooldown: 12, // ⚙️
  mexicoYear: 1982, // ✅ Mexique 1982
  mexicoRateAvg: 0.13, // ⚙️
  mexicoZ: -0.01, // ⚙️ choc de demande
  mexicoMonths: 6, // ⚙️
  mexicoPop: 3, // ⚙️

  // Fin de partie
  winPi: 0.04, // ⚙️ (cible 3-4 %, cohérente avec 3,3 % ✅)
  winStreak: 3, // ⚙️
  winPop: 15, // ⚙️ « sans tomber à 0 % »
  losePi: 0.18, // ⚙️
  losePiMonths: 6, // ⚙️
  loseU: 0.14, // ⚙️

  pop: { anchor: 50, recovery: 0.04, aPi: 5, piTolerance: 0.04, aU: 0.6, uTolerance: 0.07, aS: 8 }, // ⚙️
} as const;
