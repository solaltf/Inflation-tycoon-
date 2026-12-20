// Replay d'échec : cause économique exacte (failureCause du moteur) → carte visuelle + courbe clé à rejouer.

import type { MonthRecord } from '../engine';
import { big, nf, pct } from './format';

export interface Metric {
  label: string;
  get: (r: MonthRecord) => number;
  fmt: (v: number) => string;
}

export interface CauseCard {
  icon: string;
  title: string;
  /** Une phrase : le mécanisme du cours qui a été violé. */
  line: string;
  metric: Metric;
}

const M = {
  pi: { label: 'π (glissement annuel)', get: (r: MonthRecord) => r.pi12, fmt: (v: number) => pct(v) },
  piM: { label: 'π mensuelle', get: (r: MonthRecord) => r.piM, fmt: (v: number) => pct(v, 0) },
  u: { label: 'Chômage', get: (r: MonthRecord) => r.u, fmt: (v: number) => pct(v) },
  pop: { label: 'Popularité', get: (r: MonthRecord) => r.pop, fmt: (v: number) => nf(v, 0) },
  S: { label: 'Pénurie', get: (r: MonthRecord) => r.S, fmt: (v: number) => nf(v, 0) },
  debt: { label: 'Dette / PIB', get: (r: MonthRecord) => r.debt, fmt: (v: number) => pct(v, 0) },
  piE: { label: 'πᵉ (anticipée)', get: (r: MonthRecord) => r.piE, fmt: (v: number) => pct(v) },
  privDebt: { label: 'Dette des entreprises', get: (r: MonthRecord) => r.ext['privDebt'] ?? 0, fmt: (v: number) => nf(v, 2) },
  spread: { label: 'Spread du bloc S', get: (r: MonthRecord) => (r.ext['spread'] ?? 0) * 10000, fmt: (v: number) => `${nf(v, 0)} pb` },
  gap: { label: 'Écart de production', get: (r: MonthRecord) => r.gap, fmt: (v: number) => pct(v) },
  mon: { label: 'Monnaie utilisée', get: (r: MonthRecord) => r.ext['mon'] ?? 0, fmt: (v: number) => pct(v, 0) },
  price: { label: 'Prix (échelle log)', get: (r: MonthRecord) => r.logP, fmt: (v: number) => `×${big(Math.exp(v))}` },
  ecart: { label: 'Écart D − O', get: (r: MonthRecord) => r.ext['gapAbs'] ?? 0, fmt: (v: number) => nf(v, 0) },
} satisfies Record<string, Metric>;

export const CAUSES: Record<string, CauseCard> = {
  popularite: { icon: '✊', title: 'Grève générale', line: 'Popularité à zéro : inflation perçue, chômage ou pénurie ont fait tomber le pouvoir.', metric: M.pop },
  date_limite: { icon: '⏳', title: 'Temps écoulé', line: 'L’échéance est passée sans que toutes les conditions de l’objectif soient réunies.', metric: M.pi },
  spirale_salaires_prix: { icon: '🌀', title: 'Spirale salaires-prix', line: 'Salaires indexés sur les prix, prix sur les coûts : l’inflation s’auto-entretient (Marczewski, Kaldor).', metric: M.pi },
  armee_de_reserve: { icon: '🪖', title: 'Armée de réserve', line: 'Chômage durablement élevé : le pouvoir de négociation s’effondre (Phillips 1958).', metric: M.u },
  anticipations_perdues: { icon: '🔮', title: 'πᵉ jamais cassé', line: 'Les anticipations n’ont pas été ancrées : l’inflation s’entretient d’elle-même (Phelps, Friedman).', metric: M.piE },
  chomage_massif: { icon: '📉', title: 'Chômage massif', line: 'Le coût de la désinflation (ratio de sacrifice) a dépassé ce que la société supporte.', metric: M.u },
  sortie_du_sme: { icon: '🚪', title: 'Sortie du SME', line: 'Dans le SME, pas de dévaluation externe : seule la dévaluation interne est permise.', metric: M.pi },
  faillites_en_chaine: { icon: '🪃', title: 'Effet boomerang', line: 'La désinflation alourdit la dette réelle des entreprises : faillites en chaîne (Fisher 1933).', metric: M.privDebt },
  defaut_souverain: { icon: '🧨', title: 'Défaut souverain', line: 'Dette publique hors de contrôle : la relance seule creuse d (d = d₋₁·(1+r)/(1+g) + déficit).', metric: M.debt },
  deflation_ugly: { icon: '🧊', title: 'Déflation « Ugly »', line: 'Chute des prix et forte contraction : dette réelle ↑, anticipations ↓ (Bordo & Filardo, Fisher).', metric: M.pi },
  crise_des_spreads: { icon: '📈', title: 'Crise des spreads', line: 'Monter les taux a creusé les écarts de taux entre pays hétérogènes.', metric: M.spread },
  recession_profonde: { icon: '🕳️', title: 'Récession profonde', line: 'Taux relevés trop vite : la demande s’effondre sans réparer l’offre.', metric: M.gap },
  hyperinflation: { icon: '🔥', title: 'Hyperinflation', line: 'Fuite devant la monnaie : « la monnaie brûle les doigts » (Couppey-Soubeyran).', metric: M.piM },
  demonetisation_troc: { icon: '🪙', title: 'Démonétisation', line: 'La monnaie n’est plus acceptée : retour au troc.', metric: M.mon },
  flambee_des_prix: { icon: '🥖', title: 'Flambée des prix', line: 'Demande injectée dans une offre contrainte : l’écart D − O passe tout entier par les prix (Keynes).', metric: M.ecart },
};

export const FALLBACK_CAUSE: CauseCard = { icon: '⚠️', title: 'Objectif manqué', line: 'La partie s’est arrêtée avant la victoire.', metric: M.pi };

export const causeOf = (code: string | null): CauseCard => (code ? CAUSES[code] : undefined) ?? FALLBACK_CAUSE;

/** Variante contextuelle : Rome et Allemagne parlent de prix cumulés, pas de glissement annuel. */
export function causeMetric(code: string | null, level: string): Metric {
  const c = causeOf(code);
  if (code === 'date_limite' || code === 'sortie_du_sme') {
    if (level === 'germany') return M.piM;
    if (level === 'rome') return M.price;
    if (level === 'france1945') return M.ecart;
    if (level === 'japan' || level === 'eurozone') return M.pi;
  }
  if (code === 'popularite' && level === 'rome') return M.pop;
  if (code === 'hyperinflation' && level === 'eurozone') return M.pi;
  return c.metric;
}

export { M as METRICS };
