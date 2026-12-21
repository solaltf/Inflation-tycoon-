// Niveau 2 — France 1945-1948 (écart inflationniste). ✅ = cours-inflation.md §3.1 [D §2.1.1.2] ; ⚙️ = calibrage.
// Unités : « milliards » sans unité monétaire, comme le cours (flux annuels, en volume aux prix de départ).

export const FRANCE1945 = {
  start: { year: 1945, month: 0 }, // ⚙️ (specs)
  months: 48, // ⚙️ jusqu'à déc. 1948
  seed: 1945, // ⚙️

  // Exemple de Keynes (1936, tel que cité en cours) ✅
  Q0: 6000, // ✅ revenus
  G0: 2750, // ✅ achats de l'État
  T0: 1400, // ✅ impôts
  S0: 700, // ✅ épargne
  // ⇒ O = 3 250, D = 3 900, écart = D − O = 650, Δp = 650/3 250 = 20 % ✅

  piE0: 0.05, // ⚙️ (specs)
  taxMax: 1900, // ⚙️ plafond du levier Impôts
  callMax: 400, // ⚙️ plafond de l'appel à l'épargne
  spendingMax: 400, // ⚙️
  investMax: 500, // ⚙️
  pop0: 55, // ⚙️ (specs)

  // Désir de consommer ✅ (idée) : l'épargne spontanée fond ⚙️
  sFloor: 200, // ⚙️ épargne spontanée plancher (à Q0)
  sSpeed: 0.25, // ⚙️ vitesse de la désépargne mensuelle (désir de consommer dès la Libération)
  sFlight: 0.25, // ⚙️ fuite devant la monnaie : baisse du taux d'épargne par point d'inflation annuelle
  callEffScale: 0.4, // ⚙️ l'appel à l'épargne perd son efficacité quand π monte (rendement réel négatif)

  // Ajustement par les prix ⚙️ (progressif)
  phiP: 0.15, // ⚙️ part mensuelle de l'écart résorbée par les prix
  phiDown: 0.2, // ⚙️ rigidité à la baisse (fraction de φP)
  // Canal salaire-consommation (Marczewski ✅ : « pratiquement la moitié » de l'écart) ⚙️
  wageCatchUp: 0.25, // ⚙️ rattrapage mensuel des revenus nominaux (érosion du pouvoir d'achat effacée)
  wageFreezeFactor: 0.3, // ⚙️ gel des salaires : rattrapage réduit

  // Ajustement par les quantités ✅ (épargne forcée)
  forcedShare: 0.5, // ⚙️ part de l'écart absorbée
  // Reconstruction : « dépenses à effets productifs différés » ✅
  investLag: 18, // ⚙️ mois
  investReturn: 1.2, // ⚙️ capacité annuelle ajoutée par unité d'investissement annuel, étalée sur 12 mois

  // Popularité (coûts des leviers) ⚙️
  taxPop: 0.6, // ⚙️ par mois au plafond d'impôts
  forcedPop: 0.8, // ⚙️
  wageFreezePop: 0.5, // ⚙️
  callPop: 0.1, // ⚙️
  rationPop: 0.4, // ⚙️

  // Fin de partie (specs ⚙️)
  winGapShare: 0.05, // ⚙️ écart ≤ 5 % de O
  winPi: 0.25, // ⚙️ π ≤ 25 %/an
  winMonths: 6, // ⚙️
  winPop: 20, // ⚙️
  losePi: 0.6, // ⚙️ flambée : π ≥ 60 %/an
  loseMonths: 3, // ⚙️

  pop: { anchor: 55, recovery: 0.04, aPi: 4, piTolerance: 0.1, aU: 0, uTolerance: 1, aS: 8 }, // ⚙️
} as const;
