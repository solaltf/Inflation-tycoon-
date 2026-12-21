// Barre KPI : transforme l'état du moteur en pastilles d'affichage (aucune formule économique, seulement du formatage).

import type { GameState, LevelId } from '../engine';
import { big, nf, pct } from './format';

export interface Kpi {
  id: string;
  label: string;
  value: string;
  /** Tooltip court (formule ou sens). */
  tip: string;
  /** Sens d'évolution depuis le mois précédent : −1 ▼, 0 =, 1 ▲ (jamais codé par la couleur seule). */
  delta?: -1 | 0 | 1;
  /** Jauge 0..1 (popularité, confiance). */
  ratio?: number;
  /** Visible sur téléphone (3 pastilles essentielles). */
  essential?: boolean;
}

const dir = (cur: number, prev: number | undefined, eps: number): -1 | 0 | 1 | undefined => {
  if (prev === undefined) return undefined;
  const d = cur - prev;
  return d > eps ? 1 : d < -eps ? -1 : 0;
};

const GBU = ['—', 'Good', 'Bad', 'Ugly'] as const;
export const gbuLabel = (s: GameState): (typeof GBU)[number] => GBU[Math.round(s.ext['gbu'] ?? 0)] ?? '—';

export function kpisOf(s: GameState): Kpi[] {
  const m = s.macro;
  const prev = s.history.length >= 2 ? s.history[s.history.length - 2] : undefined;
  const e = s.ext;
  const lvl: LevelId = s.level;
  const out: Kpi[] = [];
  const push = (k: Kpi): void => void out.push(k);

  // Inflation (glissement annuel ✅ π = (I_{t+n} − I_t)/I_t ; Rome : indice ; Allemagne : mensuelle).
  if (lvl === 'rome') {
    push({ id: 'prix', label: 'Prix', value: `×${nf(Math.exp(m.logP), 1)}`, tip: 'Indice des prix depuis le départ', delta: dir(m.logP, prev?.logP, 1e-4), essential: true });
  } else if (lvl === 'germany') {
    push({ id: 'pi', label: 'π / mois', value: pct(m.piM, 0), tip: 'Inflation mensuelle', delta: dir(m.piM, prev?.piM, 0.005), essential: true });
    push({ id: 'prix', label: 'Prix', value: `×${big(Math.exp(m.logP))}`, tip: 'Indice des prix depuis le départ', delta: 1 });
  } else {
    push({ id: 'pi', label: 'π', value: pct(m.pi12), tip: 'Inflation, glissement annuel : π = (I(t+n) − I(t)) / I(t)', delta: dir(m.pi12, prev?.pi12, 0.0005), essential: true });
  }
  if (lvl === 'eurozone') {
    push({ id: 'core', label: 'π sous-j.', value: pct(m.piCore), tip: 'Inflation sous-jacente (hors énergie et chocs d’offre)', delta: dir(m.piCore, undefined, 0), essential: false });
  }
  if (['uk', 'us', 'france1983', 'japan', 'eurozone'].includes(lvl)) {
    push({ id: 'piE', label: 'πᵉ', value: pct(m.piE), tip: 'Inflation anticipée : πᵉ(t) = πᵉ(t−1) + λ (π(t−1) − πᵉ(t−1))', delta: dir(m.piE, prev?.piE, 0.0005) });
    push({ id: 'u', label: 'Chômage', value: pct(m.u), tip: 'Taux de chômage', delta: dir(m.u, prev?.u, 0.0005), essential: lvl !== 'japan' });
  }
  if (lvl !== 'rome' && lvl !== 'france1945') {
    push({
      id: 'i',
      label: 'i · r',
      value: `${pct(m.i, 0)} · ${pct(m.r, 1)}`,
      tip: `Taux nominal i et taux réel ex post r = (1+i)/(1+π) − 1 (dette). Ex ante rᵉ = ${pct(m.rE, 1)} (demande).`,
    });
  }
  if (['uk', 'us', 'france1983', 'japan', 'eurozone'].includes(lvl)) {
    push({ id: 'g', label: 'Croissance', value: pct(m.g), tip: 'Croissance annualisée', delta: undefined });
  }

  // Indicateurs contextuels de l'époque.
  switch (lvl) {
    case 'rome':
      push({ id: 'conf', label: 'Confiance', value: `${nf(e['conf'] ?? 0, 0)}`, tip: 'Confiance dans la monnaie (0-100)', ratio: (e['conf'] ?? 0) / 100, essential: true });
      push({ id: 'teneur', label: 'Teneur or/argent', value: pct(e['teneur'] ?? 0, 0), tip: 'Part de métal précieux dans la pièce', ratio: e['teneur'] ?? 0 });
      break;
    case 'germany':
      push({ id: 'V', label: 'V', value: `×${nf(Math.exp(e['lnV'] ?? 0), 1)}`, tip: 'Vitesse de circulation : M·V = P·T (Fisher 1911)', delta: dir(e['lnV'] ?? 0, prev?.ext['lnV'], 0.01), essential: true });
      push({ id: 'mon', label: 'Monnaie utilisée', value: pct(e['mon'] ?? 0, 0), tip: 'Part des échanges encore réglés en marks (sinon troc)', ratio: e['mon'] ?? 0 });
      break;
    case 'france1945':
      push({ id: 'ecart', label: 'D − O', value: nf(e['gapAbs'] ?? 0, 0), tip: 'Écart inflationniste de Keynes : D − O (en milliards)', delta: dir(e['gapAbs'] ?? 0, prev?.ext['gapAbs'], 1), essential: true });
      push({ id: 'dp', label: 'Δp latent', value: pct(e['gapRatio'] ?? 0, 0), tip: 'Δp = (D − O) / O : hausse des prix si tout passe par les prix', ratio: Math.min(1, Math.max(0, (e['gapRatio'] ?? 0) / 0.25)) });
      break;
    case 'uk':
      push({ id: 'iota', label: 'Indexation ι', value: nf(e['iota'] ?? 0, 2), tip: 'Degré d’indexation des salaires sur les prix (spirale si trop élevé)', ratio: e['iota'] ?? 0 });
      break;
    case 'us':
      push({ id: 'C', label: 'Crédibilité', value: pct(m.C, 0), tip: 'Crédibilité de la banque centrale (idée Kydland & Prescott 1977)', ratio: m.C });
      break;
    case 'france1983':
      push({ id: 'B', label: 'Solde B', value: `${nf(e['B'] ?? 0, 1)} Mds€`, tip: 'Solde commercial (−14,3 Mds€ en 1982) ; q = e × P*/P', delta: dir(e['B'] ?? 0, prev?.ext['B'], 0.05), essential: true });
      break;
    case 'japan':
      push({ id: 'debt', label: 'Dette/PIB', value: pct(m.debt, 0), tip: 'Dette publique / PIB', delta: dir(m.debt, prev?.debt, 0.001), essential: true });
      break;
    case 'eurozone':
      push({ id: 'spread', label: 'Spread S', value: `${nf((e['spread'] ?? 0) * 10000, 0)} pb`, tip: 'Écart de taux du bloc endetté : monter les taux l’accroît', delta: dir(e['spread'] ?? 0, prev?.ext['spread'], 0.0003) });
      break;
    default:
      break;
  }

  push({ id: 'pop', label: 'Popularité', value: nf(m.pop, 0), tip: 'Popularité (0 = renversement)', ratio: m.pop / 100, delta: dir(m.pop, prev?.pop, 0.2), essential: true });
  // Téléphone : 3 pastilles essentielles maximum — la popularité + les 2 premières marquées.
  let ess = 0;
  for (const k of out) {
    if (k.id === 'pop') continue;
    if (k.essential) {
      ess += 1;
      if (ess > 2) k.essential = false;
    }
  }
  return out;
}
