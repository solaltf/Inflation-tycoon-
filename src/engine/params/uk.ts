// Niveau 3 — Royaume-Uni 1958-1968. ✅ = docs/cours-phillips.md §1.2 et cours-inflation.md §2.2 ; ⚙️ = calibrage.

export const UK = {
  start: { year: 1958, month: 0 }, // ⚙️ (✅ Phillips 1958)
  months: 132, // ⚙️ jusqu'à déc. 1968
  seed: 1958, // ⚙️

  // État initial
  pi0: 0.034, // ✅ moyenne OCDE R.-U. 1953-59 : 3,4 % (illustration 5)
  u0: 0.045, // ⚙️
  i0: 0.05, // ⚙️
  C0: 0.5, // ⚙️
  pop0: 55, // ⚙️
  debt0: 0.5, // ⚙️ (aucun chiffre dans le cours)
  iota0: 0.8, // ⚙️ indexation initiale (specs E4)

  // Courbe de Phillips des salaires (E3) : ẇ = a·u^(−b) − c
  wageA: 0.0025026, // ⚙️ calé pour ẇ = 2,6 % à u = 3,5 % (✅ exemple du cours)
  wageB: 1, // ⚙️
  wageC: 0.0455, // ⚙️ calé pour ẇ = 0 au NAWRU = 5,5 % (📈 courbe coupant l'axe vers 5-6 %)
  nawru: 0.055, // 📈 illustration 1 (5-6 %) — valeur retenue ⚙️
  nairu: 0.035, // ✅ exemple du cours : ẇ = productivité à 3,5 %
  prod0: 0.026, // ✅ exemple du cours : productivité 2,6 %
  margin: 0.0364, // ⚙️ marge (E3) : π initial cohérent avec 3,4 % ✅ à u = 4,5 %
  passThrough: 0.5, // ⚙️ part de l'inflation passée répercutée dans les salaires (× ι)
  priceSpeed: 0.1, // ⚙️ ajustement mensuel des prix
  iotaDriftUp: 0.004, // ⚙️ hausse mensuelle de ι quand u < seuil (rapport de force)
  iotaDriftDown: 0.002, // ⚙️
  iotaThresholdU: 0.035, // ⚙️
  iotaMax: 1.0, // ⚙️

  // Demande / emploi
  uBase0: 0.045, // ⚙️ chômage à écart nul (départ)
  hysteresis: 0.004, // ⚙️ (✅ « NAIRU endogène » néo-keynésien)
  kappa: 0.4, // ⚙️
  theta: 0.15, // ⚙️
  b: 0.8, // ⚙️
  rStar: 0.02, // ⚙️
  c: 0.5, // ⚙️
  L: 9, // ⚙️
  zMax: 0.03, // ⚙️ dérive de la demande du compromis fordiste (✅ concept Boyer & Mistral 1978)
  stabilizers: 0.3, // ⚙️
  gPot: 0.03, // ⚙️
  debtRateSmoothing: 1 / 60, // ⚙️

  // Change fixe (Bretton Woods ✅)
  piStar: 0.031, // ✅ moyenne OCDE « Ensemble » 1960-68 : 3,1 % (illustration 5)
  bTheta: 0.5, // ⚙️ sensibilité du solde à q
  bMu: 0.3, // ⚙️ sensibilité du solde à l'écart de production
  bCrisis: -2.0, // ⚙️ seuil de crise de la livre (points)
  bCrisisPop: 0.4, // ⚙️

  // Leviers
  wageNormEffect: 0.02, // ⚙️ baisse de ẇ d'une norme salariale à fond
  wageNormErosion: 0.01, // ⚙️ érosion mensuelle de l'efficacité à fond
  wageNormRecovery: 0.01, // ⚙️
  wageNormPop: 0.25, // ⚙️ coût mensuel
  productivityGain: 0.006, // ⚙️ gain de productivité à pleine montée en charge
  productivityRamp: 36, // ⚙️ mois de montée en charge
  productivityCost: 0.01, // ⚙️ déficit
  freezePop: 0.5, // ⚙️

  // Fin de partie
  winU: 0.04, // ✅ consigne niveau (specs) — seuil ⚙️
  winPi: 0.045, // ⚙️
  winMonths: 24, // ⚙️ 24 derniers mois
  losePi: 0.1, // ⚙️
  losePiMonths: 6, // ⚙️
  loseU: 0.08, // ⚙️
  loseUMonths: 12, // ⚙️

  pop: { anchor: 55, recovery: 0.04, aPi: 6, piTolerance: 0.04, aU: 1.0, uTolerance: 0.05, aS: 8 }, // ⚙️
} as const;
