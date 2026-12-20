// Tuto — Rome, 301-307. ✅ = cours-inflation.md §2.1 [D §1.1.1.1] ; ⚙️ = calibrage.

export const ROME = {
  start: { year: 301, month: 0 }, // ✅ 301 : édit du maximum
  months: 84, // ⚙️ jusqu'à déc. 307
  seed: 301, // ⚙️
  reformFrom: 60, // ✅ 306 : réforme monétaire de Constantin (t = 60 ⇔ janv. 306)

  // État initial (specs ⚙️)
  teneur0: 0.3, // ⚙️ teneur en métal précieux (mauvaise monnaie ✅ cuivre, étain, plomb)
  conf0: 25, // ⚙️
  S0: 10, // ⚙️
  pop0: 50, // ⚙️
  armyPay0: 0.5, // ⚙️

  // Inflation latente (annuelle) : mauvaise monnaie + défiance (fuite devant la monnaie ✅) + effort de guerre
  piTeneur: 0.25, // ⚙️
  piConf: 0.25, // ⚙️
  piArmy: 0.1, // ⚙️
  debase: 0.004, // ⚙️ baisse mensuelle de la teneur par unité de solde versée en mauvaise monnaie
  reformSpeed: 0.2, // ⚙️ montée de la teneur après la réforme (or et argent ✅)
  reformTeneur: 0.95, // ⚙️
  reformArmyMax: 0.6, // ⚙️ au-delà, la solde absorbe le nouveau métal
  confSpeed: 0.15, // ⚙️
  confInflation: 0.5, // ⚙️ perte de confiance par point d'inflation au-delà de 5 %
  armyRef: 0.3, // ⚙️ solde minimale avant grogne de l'armée
  armyUnrest: 4, // ⚙️
  freezePop: 0.5, // ⚙️

  // Fin de partie
  winConf: 70, // ⚙️ (specs)
  winS: 20, // ⚙️ (specs)

  pop: { anchor: 50, recovery: 0.05, aPi: 1.5, piTolerance: 0.1, aU: 0, uTolerance: 1, aS: 6 }, // ⚙️
} as const;
