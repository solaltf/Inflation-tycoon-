// Habillage des leviers (tooltip, format de valeur) à partir de src/data/levers.json. Aucune logique économique.

import data from '../data/levers.json';
import { addMonths, getLevel } from '../engine';
import type { CardId, GameState, LeverDef, LeverGroup, LevelId } from '../engine';
import { monthYear, nf, pct } from './format';

type Fmt = 'rate' | 'signed' | 'idx' | 'amount' | 'onoff';
interface Entry {
  tip: string;
  fmt: Fmt;
  source: string;
  ref: string;
}

const LEVERS = data.levers as Record<string, Entry>;
const CARD_TIPS = data.cards as Record<string, { tip: string }>;

export const GROUP_ORDER: LeverGroup[] = ['monetaire', 'budgetaire', 'travail', 'structurel'];
export const GROUP_LABEL = data.groups as Record<LeverGroup, string>;
export const GROUP_ICON: Record<LeverGroup, string> = { monetaire: '🏦', budgetaire: '🧮', travail: '👷', structurel: '🧱' };

export const leverEntry = (level: LevelId, lever: string): Entry =>
  LEVERS[`${level}.${lever}`] ?? LEVERS[lever] ?? { tip: '', fmt: 'idx', source: 'calibrage', ref: '' };

export const cardTip = (id: CardId): string => CARD_TIPS[id]?.tip ?? '';

/** Valeur d'un levier telle qu'affichée (« 12,0 % », « Oui », « 650 »). */
export function formatLever(level: LevelId, def: LeverDef, value: number): string {
  const { fmt } = leverEntry(level, def.id);
  switch (fmt) {
    case 'rate':
      return pct(value, 1);
    case 'signed':
      return `${value > 0 ? '+' : ''}${nf(value * 100, 1)} pt`;
    case 'amount':
      return nf(value, 0);
    case 'onoff':
      return value >= 0.5 ? 'Actif' : 'Off';
    default: {
      const span = def.max - def.min || 1;
      return `${nf(((value - def.min) / span) * 100, 0)} %`;
    }
  }
}

/** Date d'ouverture d'un levier différé (availableFrom = mois depuis le départ). */
export function availableLabel(level: LevelId, def: LeverDef): string | null {
  if (def.availableFrom === undefined) return null;
  const st = getLevel(level).start;
  const d = addMonths(st.year, st.month, def.availableFrom);
  return monthYear(d.year, d.month);
}

export const isLeverOpen = (s: GameState, def: LeverDef): boolean =>
  !def.locked && (def.availableFrom === undefined || s.t >= def.availableFrom);
