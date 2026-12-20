// Registre des niveaux (ordre du jeu : Tuto Rome → N1 … N7).

import type { LevelId } from '../types';
import type { LevelDef } from './types';
import { france1945Level } from './france1945';
import { france1983Level } from './france1983';
import { eurozoneLevel } from './eurozone';
import { germanyLevel } from './germany';
import { japanLevel } from './japan';
import { romeLevel } from './rome';
import { ukLevel } from './uk';
import { usLevel } from './us';

const REGISTRY: Record<LevelId, LevelDef> = {
  rome: romeLevel,
  germany: germanyLevel,
  france1945: france1945Level,
  uk: ukLevel,
  us: usLevel,
  france1983: france1983Level,
  japan: japanLevel,
  eurozone: eurozoneLevel,
};

export const LEVEL_ORDER: LevelId[] = ['rome', 'germany', 'france1945', 'uk', 'us', 'france1983', 'japan', 'eurozone'];

export function getLevel(id: LevelId): LevelDef {
  const l = REGISTRY[id];
  if (!l) throw new Error(`niveau inconnu : ${id}`);
  return l;
}
