// Outils pour écrire des stratégies scriptées (tests anti-exploit, replays).

import { getLevel } from '../../levels/index';
import type { Strategy } from '../../game';
import type { Action, GameState, LevelId } from '../../types';

export const set = (lever: string, value: number): Action => ({ type: 'setLever', lever, value });
export const trig = (lever: string): Action => ({ type: 'trigger', lever });

/** Le mois courant (à jouer) est-il (année, mois 1-12) ? */
export const at = (s: Readonly<GameState>, year: number, month1: number): boolean =>
  s.year === year && s.month === month1 - 1;

/** Plan daté : { 'AAAA-MM': actions }. */
export function schedule(plan: Record<string, Action[]>): Strategy {
  return (s) => {
    const key = `${s.year}-${String(s.month + 1).padStart(2, '0')}`;
    return plan[key] ?? [];
  };
}

/** Combine plusieurs stratégies (actions concaténées dans l'ordre). */
export const combine =
  (...strategies: Strategy[]): Strategy =>
  (s) =>
    strategies.flatMap((f) => f(s));

export const inaction: Strategy = () => [];

/**
 * Spam d'un seul levier : valeur extrême dès le premier mois et maintenue (range / toggle),
 * ou déclenchement à chaque mois (oneshot).
 */
export function spam(levelId: LevelId, leverId: string, extreme: 'max' | 'min'): Strategy {
  const def = getLevel(levelId).levers.find((l) => l.id === leverId);
  if (!def) throw new Error(`levier inconnu ${leverId}`);
  if (def.kind === 'oneshot') return () => [trig(leverId)];
  const value = extreme === 'max' ? def.max : def.min;
  return (s) => (s.levers[leverId] !== value ? [set(leverId, value)] : []);
}

/** Liste des cas de spam pour un niveau : chaque levier non verrouillé, aux deux extrêmes pour les curseurs. */
export function spamCases(levelId: LevelId): { lever: string; extreme: 'max' | 'min' }[] {
  const out: { lever: string; extreme: 'max' | 'min' }[] = [];
  for (const l of getLevel(levelId).levers) {
    if (l.locked) continue;
    out.push({ lever: l.id, extreme: 'max' });
    if (l.kind === 'range' && l.min !== l.initial) out.push({ lever: l.id, extreme: 'min' });
  }
  return out;
}
