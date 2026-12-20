// Mise en forme (français) : aucun calcul économique ici, seulement de l'affichage.

export const nf = (x: number, d = 1): string =>
  (!Number.isFinite(x) || Math.abs(x) < 0.5 * Math.pow(10, -d) ? 0 : x).toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d });

/** Fraction → pourcentage : 0,143 → « 14,3 % ». */
export const pct = (x: number, d = 1): string => `${nf(x * 100, d)} %`;

export const signedPct = (x: number, d = 1): string => `${x > 0 ? '+' : ''}${nf(x * 100, d)} %`;

const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const MONTHS_FULL = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];

export const monthYear = (year: number, month: number, full = false): string =>
  `${(full ? MONTHS_FULL : MONTHS)[((month % 12) + 12) % 12]} ${year}`;

export const sup = (n: number): string =>
  String(n)
    .split('')
    .map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(c)] ?? c)
    .join('');

/** Grands nombres (Allemagne 1923) : 1 234 → « 1 234 », 4,2e12 → « 4,2·10¹² ». */
export function big(x: number): string {
  if (!Number.isFinite(x)) return '—';
  if (Math.abs(x) < 1e6) return nf(x, x < 100 ? 1 : 0);
  const e = Math.floor(Math.log10(Math.abs(x)));
  return `${nf(x / Math.pow(10, e), 1)}·10${sup(e)}`;
}

/** Année décimale d'une date (mois 0-11), milieu de mois. */
export const yearFrac = (year: number, month: number): number => year + (month + 0.5) / 12;
