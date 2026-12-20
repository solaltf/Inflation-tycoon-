// Niveau 1 — Allemagne 1922-1924 (hyperinflation). ✅ = cours-inflation.md §2.1 [D §1.1.3] et [D §3.1.2.4] ; ⚙️ = calibrage.

export const GERMANY = {
  start: { year: 1922, month: 0 }, // ⚙️ (le cours ne date pas le début de l'hyperinflation)
  months: 36, // ⚙️ jusqu'à déc. 1924
  seed: 1922, // ⚙️
  dawesFrom: 24, // ✅ plans Dawes (1924) : disponibles à partir de janv. 1924 (t = 24)

  // État initial (specs ⚙️)
  piM0: 0.08, // ⚙️ 8 %/mois
  piEM0: 0.08, // ⚙️
  mon0: 0.9, // ⚙️
  C0: 0.15, // ⚙️
  pop0: 45, // ⚙️
  u0: 0.05, // ⚙️

  // Budget (part des recettes)
  reparations: 0.8, // ✅ réparations = 80 % des revenus de l'État
  reparationsDawes: 0.3, // ⚙️ après rééchelonnement
  otherSpending: 0.55, // ⚙️ autres dépenses / recettes
  tanzi: 2.0, // ⚙️ érosion des recettes réelles par l'inflation (mensuelle)
  austerityCut: 0.3, // ⚙️

  // Monnaie (E9 : M·V = P·T, en log)
  kM: 0.2, // ⚙️ création monétaire par unité de déficit monétisé
  credit: 0.2, // ⚙️ crédit privé quand πᵉ dépasse le taux d'escompte
  nu: 2.0, // ⚙️ fuite devant la monnaie (« la monnaie brûle les doigts » ✅)
  velocitySpeed: 0.15, // ⚙️
  ownersCut: 0.3, // ⚙️ confiance des possédants : moins de spéculation contre le mark (✅ idée)
  lambdaG: 0.35, // ⚙️ anticipations mensuelles (rapides en hyperinflation)
  demonetXi: 1.2, // ⚙️
  demonetThreshold: 0.5, // ⚙️ π mensuelle au-delà de laquelle la démonétisation s'installe
  wageCostPush: 0.2, // ⚙️ salaires indexés : répercussion de πᵉ
  anchorPull: 0.3, // ⚙️ après une nouvelle monnaie

  // Leviers
  rentenmarkMaxDeficit: 0.12, // ⚙️ seuil de déficit pour que la nouvelle monnaie tienne
  rentenmarkCredibility: 0.4, // ⚙️
  rentenmarkFailPop: 2, // ⚙️
  rentenmarkFailC: 0.05, // ⚙️
  reichsmarkStableMonths: 3, // ⚙️
  austerityPop: 0.8, // ⚙️
  unpaidPop: 4, // ⚙️ déficit non financé : fonctionnaires impayés
  ownersPop: 0.3, // ⚙️
  wagePop: 0.6, // ⚙️
  ratePop: 0.3, // ⚙️

  // Fin de partie
  stablePiM: 0.01, // ✅ consigne niveau (specs) : π_m ≤ 1 %/mois
  winMonths: 6, // ⚙️
  winPop: 20, // ⚙️
  losePiM: 3.0, // ⚙️ 300 %/mois
  losePiMonths: 3, // ⚙️
  loseMon: 0.1, // ⚙️ démonétisation (✅ troc)

  pop: { anchor: 45, recovery: 0.03, aPi: 0.8, piTolerance: 0.1, aU: 0, uTolerance: 1, aS: 8 }, // ⚙️
} as const;
