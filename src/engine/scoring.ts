// E17 — ratio de sacrifice ; E18 — score ; résumé de rebirth.

import { sacrificeRatio } from './core';
import { clamp } from './math';
import { GLOBAL } from './params/global';
import type { LevelDef } from './levels/types';
import type { GameState, RebirthSummary, SacrificeRatio, Snapshot } from './types';

export function snapshot(s: GameState): Snapshot {
  const last = s.history[s.history.length - 1] ?? s.base;
  return {
    t: last.t,
    year: last.year,
    month: last.month,
    pi12: s.macro.pi12,
    piM: s.macro.piM,
    u: s.macro.u,
    pop: s.macro.pop,
    debt: s.macro.debt,
    S: s.macro.S,
    ext: { ...s.ext },
  };
}

/** Ratio de sacrifice du joueur : Σ écarts (points·années) / recul de l'inflation (points de glissement annuel). */
export function playerSacrifice(s: GameState): SacrificeRatio {
  const disinflationPts = (s.acc.piStart - s.acc.piMin12) * 100;
  return {
    production: sacrificeRatio(s.acc.sumNegGap, disinflationPts),
    unemployment: sacrificeRatio(s.acc.sumUGap, disinflationPts),
    disinflationPts,
  };
}

export function scoreMultiplier(s: GameState, level: LevelDef): number {
  const time = 1 + Math.max(0, level.months - s.t) / level.months;
  let sacrifice = 1;
  if (level.usesSacrifice && level.sacrificeReference) {
    const rs = playerSacrifice(s).production;
    if (rs !== null && rs > 0) {
      sacrifice = clamp(level.sacrificeReference.production / rs, GLOBAL.sacrificeBonusMin, GLOBAL.sacrificeBonusMax);
    }
  }
  const quiz = Math.min(GLOBAL.quizBonusMax, s.acc.quizCorrect * GLOBAL.quizBonusPerAnswer);
  return time * sacrifice * (1 + quiz) * GLOBAL.difficultyMultiplier[s.difficulty];
}

export function rebirthSummary(s: GameState, level: LevelDef, status: 'victory' | 'defeat', cause: string | null): RebirthSummary {
  const mult = scoreMultiplier(s, level);
  return {
    level: level.id,
    status,
    failureCause: cause,
    snapshot: snapshot(s),
    sacrifice: level.usesSacrifice ? playerSacrifice(s) : null,
    sacrificeReference: level.sacrificeReference,
    scoreMultiplier: mult,
    score: status === 'victory' ? Math.round(GLOBAL.scoreBase * mult) : 0,
    historicalRef: level.historicalRef,
  };
}
