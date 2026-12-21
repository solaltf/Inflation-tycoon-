// Sauvegarde locale (localStorage) : niveaux débloqués, scores, difficulté, Carnet de copie. Rien n'est envoyé au réseau.

import { LEVEL_ORDER } from '../engine';
import type { Difficulty, LevelId } from '../engine';

export interface NotebookEntry {
  id: string;
  level: LevelId;
  text: string;
  ref: string;
}

export interface Save {
  v: 1;
  unlocked: LevelId[];
  best: Partial<Record<LevelId, number>>;
  difficulty: Difficulty;
  freeMode: boolean;
  notebook: NotebookEntry[];
  /** Identifiants des questions du Conseil de crise déjà réussies (compteur de maîtrise du cours). */
  mastered: string[];
}

const KEY = 'inflation-tycoon:save';

export const defaultSave = (): Save => ({
  v: 1,
  unlocked: [LEVEL_ORDER[0] as LevelId],
  best: {},
  difficulty: 'normal',
  freeMode: false,
  notebook: [],
  mastered: [],
});

export function loadSave(): Save {
  try {
    const raw = typeof localStorage === 'undefined' ? null : localStorage.getItem(KEY);
    if (!raw) return defaultSave();
    const p = JSON.parse(raw) as Partial<Save>;
    const d = defaultSave();
    return {
      v: 1,
      unlocked: Array.isArray(p.unlocked) ? p.unlocked.filter((l): l is LevelId => LEVEL_ORDER.includes(l as LevelId)) : d.unlocked,
      best: typeof p.best === 'object' && p.best ? p.best : d.best,
      difficulty: p.difficulty === 'lucas' || p.difficulty === 'lucasShocks' ? p.difficulty : 'normal',
      freeMode: p.freeMode === true,
      notebook: Array.isArray(p.notebook) ? p.notebook : d.notebook,
      mastered: Array.isArray(p.mastered) ? [...new Set(p.mastered.filter((x): x is string => typeof x === 'string'))] : d.mastered,
    };
  } catch {
    return defaultSave();
  }
}

export function persist(save: Save): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    /* stockage plein ou désactivé : le jeu reste jouable */
  }
}

export const isUnlocked = (save: Save, id: LevelId): boolean => save.freeMode || save.unlocked.includes(id);
