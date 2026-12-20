// Paramètres globaux du moteur.
// Légende : // ✅ cours : <référence>  — valeur issue de docs/ ; // ⚙️ calibrage — choix de jouabilité, jamais affiché comme un fait du cours.

export const GLOBAL = {
  /** λ d'adaptation des anticipations, par trimestre (E1). */
  lambdaQuarter: 0.25, // ⚙️ calibrage (forme ✅ Phelps 1967 / Friedman 1968)
  /** Plancher de la trappe à liquidité (E8). */
  iFloor: 0.0, // ✅ cours : taux 0 % (Japon 1999)
  /** Seuil de la trappe (E8). */
  iTrap: 0.005, // ✅ cours (ordre de grandeur) : 0,5 % (Japon 1995)
  /** Part de l'écart de demande passant par le canal salaire-consommation (E4). */
  kappaW: 0.5, // ✅ cours : « pratiquement la moitié » (Marczewski 1977)
  /** Pass-through du change en changes flexibles (E14). */
  phiFx: 0.4, // ⚙️ calibrage
  omegaT: 0.35, // ⚙️ calibrage (structure ✅ Geerolf 2021)
  kappaTFixed: 0.2, // ⚙️ calibrage
  kappaTFlex: 0.7, // ⚙️ calibrage

  // Mesure de l'inflation (E16)
  betaSub: 0.004, // ⚙️ biais de substitution (sens ✅ : l'IPC surestime)
  betaQual: 0.003, // ⚙️ biais qualité (sens ✅)
  gammaFreq: 0.5, // ⚙️ sur-pondération des achats fréquents (sens ✅)
  betaPerceived: 0.01, // ⚙️ biais perçu
  freqSupplyLoad: 1.5, // ⚙️ les achats fréquents (énergie, alimentation) portent le choc d'offre

  // Blocage des prix (E11)
  freezeCap: 0.0, // ⚙️ hausse annuelle autorisée sous blocage
  sigmaShortage: 0.6, // ⚙️ σ : pénurie créée par point d'inflation refoulée
  sigmaDecay: 0.12, // ⚙️ σ_d : résorption mensuelle de la pénurie
  backlogRelease: 0.2, // ⚙️ part du rattrapage libérée chaque mois après la levée
  shortageDrag: 0.04, // ⚙️ γ_S : perte d'activité quand S = 100

  // Lucas (E2′)
  lucasSurprisePersistence: 0.5, // ⚙️ persistance mensuelle d'une surprise
  lucasShockSd: 0.01, // ⚙️ écart-type des chocs d'offre aléatoires (mode lucasShocks)

  // Crédibilité
  ruleBreakPenalty: 0.3, // ⚙️ perte de C quand une règle (C1 / levier règle) est rompue

  // Conseil de crise et cartes
  quizEveryMonths: 6, // ✅ consigne produit (specs §3) : tous les 6 mois
  quizMinGapCritical: 3, // ⚙️ au plus un quiz « alerte critique » par 3 mois
  maxAlerts: 2, // ✅ consigne produit : 2 alertes max
  maxHand: 3, // ⚙️ cartes en main
  cardCooldown: 6, // ⚙️ mois de recharge après expiration
  laspeyresPopFloor: 0, // ⚙️ Δpop ≥ 0 sous la carte C6 (E16)

  // Score (E18)
  scoreBase: 1000, // ⚙️
  quizBonusPerAnswer: 0.05, // ⚙️
  quizBonusMax: 0.5, // ⚙️
  sacrificeBonusMin: 0.5, // ⚙️ (specs E18)
  sacrificeBonusMax: 2.0, // ⚙️ (specs E18)
  difficultyMultiplier: { normal: 1, lucas: 1.5, lucasShocks: 2 }, // ⚙️ (specs E18)
} as const;

/** Référence ✅ Volcker (d'Arvisenet 2014) : 12,5 / 11 et 7,8 / 11. */
export const VOLCKER_SACRIFICE = {
  production: 12.5 / 11, // ✅ cours : cours-inflation §4.3 [D §3.1.3.3]
  unemployment: 7.8 / 11, // ✅ cours : idem
} as const;

/** λ mensuel équivalent à λ trimestriel : 1 − (1 − λ_T)^(1/3). */
export const lambdaMonthly = (lambdaQuarter: number): number => 1 - Math.pow(1 - lambdaQuarter, 1 / 3);
