// Métadonnées d'interface par niveau : titres, ère, type de panneau droit, domaine du graphique de Phillips.

import { LEVEL_ORDER, getLevel } from '../engine';
import type { LevelId } from '../engine';

export type PanelKind = 'phillips' | 'rome' | 'germany' | 'france1945';

export interface LevelMeta {
  id: LevelId;
  /** « Tuto », « N1 » … « N7 » */
  tag: string;
  name: string;
  era: string;
  emoji: string;
  /** Teinte pastel du niveau (carte, fond de scène). */
  tint: string;
  sky: string;
  panel: PanelKind;
  /** Mode Lucas applicable (courbe de Phillips présente). */
  hasPhillips: boolean;
  /** Domaine de départ du graphique de Phillips : chômage (fraction) × inflation (fraction). */
  domain: { u: [number, number]; pi: [number, number] };
}

const EXTRA: Record<LevelId, Pick<LevelMeta, 'emoji' | 'tint' | 'sky' | 'panel' | 'domain'>> = {
  rome: { emoji: '🏛️', tint: '#ffe7c7', sky: '#fff3df', panel: 'rome', domain: { u: [0, 0.1], pi: [-0.02, 0.14] } },
  germany: { emoji: '🧾', tint: '#e3e0ee', sky: '#eceaf3', panel: 'germany', domain: { u: [0, 0.1], pi: [-0.02, 0.14] } },
  france1945: { emoji: '🏗️', tint: '#f4e4d4', sky: '#f6eee6', panel: 'france1945', domain: { u: [0, 0.1], pi: [-0.02, 0.14] } },
  uk: { emoji: '☂️', tint: '#d9eadf', sky: '#eef7f1', panel: 'phillips', domain: { u: [0.01, 0.09], pi: [-0.02, 0.1] } },
  us: { emoji: '🚜', tint: '#ffe6bf', sky: '#fff1da', panel: 'phillips', domain: { u: [0.04, 0.14], pi: [-0.02, 0.18] } },
  france1983: { emoji: '🚢', tint: '#d6e6f7', sky: '#e9f2fb', panel: 'phillips', domain: { u: [0.04, 0.15], pi: [-0.01, 0.15] } },
  japan: { emoji: '🏙️', tint: '#d7ecf2', sky: '#e8f5f9', panel: 'phillips', domain: { u: [0.01, 0.08], pi: [-0.03, 0.06] } },
  eurozone: { emoji: '⭐', tint: '#dde3f8', sky: '#eef1fc', panel: 'phillips', domain: { u: [0.04, 0.14], pi: [-0.02, 0.11] } },
};

const TAGS = ['Tuto', 'N1', 'N2', 'N3', 'N4', 'N5', 'N6', 'N7'];

export const levelMeta = (id: LevelId): LevelMeta => {
  const def = getLevel(id);
  const [name = def.title, era = ''] = def.title.split(', ');
  return {
    id,
    tag: TAGS[LEVEL_ORDER.indexOf(id)] ?? '',
    name,
    era: era.replace('-', '–'),
    hasPhillips: def.lucasApplicable,
    ...EXTRA[id],
  };
};

export const nextLevel = (id: LevelId): LevelId | null => LEVEL_ORDER[LEVEL_ORDER.indexOf(id) + 1] ?? null;
