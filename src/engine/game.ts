// Création d'une partie et simulation scriptée (stratégies de test, replays).

import { EngineError } from './errors';
import { getLevel } from './levels/index';
import { seedState } from './rng';
import { computePhillipsView, computeSignals } from './signals';
import { advance, applyAction } from './step';
import type { Action, Difficulty, GameState, LevelId, Macro, MonthRecord } from './types';
import { addMonths } from './math';

export interface GameOptions {
  difficulty?: Difficulty;
  seed?: number;
}

const DEFAULT_MACRO: Macro = {
  pi: 0,
  piLatent: 0,
  piM: 0,
  pi12: 0,
  piCore: 0,
  piMeasured: 0,
  piPerceived: 0,
  piE: 0,
  C: 0.5,
  u: 0.05,
  uStar: 0.05,
  gap: 0,
  g: 0,
  gPot: 0,
  i: 0,
  rE: 0,
  r: 0,
  debt: 0,
  def: 0,
  pop: 50,
  S: 0,
  s: 0,
  logP: 0,
};

export function createGame(levelId: LevelId, opts: GameOptions = {}): GameState {
  const level = getLevel(levelId);
  const difficulty = opts.difficulty ?? 'normal';
  if (difficulty !== 'normal' && !level.lucasApplicable) {
    throw new EngineError('MODE_NOT_APPLICABLE', `mode ${difficulty} non applicable à ce niveau (pas de courbe de Phillips)`);
  }
  const seed = opts.seed ?? level.seed;
  const init = level.init(difficulty);
  const macro: Macro = { ...DEFAULT_MACRO, ...init.macro };
  macro.pi12 = init.macro.pi12 ?? macro.pi;
  macro.piCore = init.macro.piCore ?? macro.pi - macro.s;
  macro.piMeasured = macro.pi12;
  macro.piPerceived = macro.pi12;
  macro.rE = (1 + macro.i) / (1 + macro.piE) - 1;
  macro.r = (1 + macro.i) / (1 + macro.pi) - 1;
  const levers: Record<string, number> = {};
  for (const l of level.levers) levers[l.id] = l.initial;
  const before = addMonths(level.start.year, level.start.month, -1);
  const base: MonthRecord = {
    t: -1,
    year: before.year,
    month: before.month,
    pi: macro.pi,
    piM: macro.piM,
    pi12: macro.pi12,
    piCore: macro.piCore,
    piE: macro.piE,
    u: macro.u,
    uStar: macro.uStar,
    gap: macro.gap,
    i: macro.i,
    rE: macro.rE,
    r: macro.r,
    debt: macro.debt,
    pop: macro.pop,
    S: macro.S,
    C: macro.C,
    logP: macro.logP,
    ext: { ...init.ext },
  };
  const state: GameState = {
    level: levelId,
    difficulty,
    seed,
    rng: seedState(seed),
    t: 0,
    year: level.start.year,
    month: level.start.month,
    macro,
    ext: { ...init.ext },
    levers,
    prevLevers: { ...levers },
    flags: { ...(init.flags ?? {}) },
    freezeBacklog: 0,
    base,
    history: [],
    cards: { slots: level.cardSlots, hand: [], active: [], cooldown: {} },
    alerts: [],
    eventsQueue: [],
    quizTrigger: null,
    acc: {
      sumNegGap: 0,
      sumUGap: 0,
      piStart: macro.pi12,
      piMin12: macro.pi12,
      quizCorrect: 0,
      quizTotal: 0,
      lastQuizT: 0,
      streaks: {},
    },
    visualSignals: {
      factorySmoke: 0,
      protestLevel: 0,
      shortageLevel: 0,
      frostLevel: 0,
      marczewskiLoopIntensity: 0,
      velocitySpeed: 0,
      constructionActivity: 0,
    },
    phillipsView: {
      available: false,
      mode: 'none',
      player: { u: macro.u, pi: macro.pi12 },
      shortRun: [],
      slope: 0,
      longRunU: macro.uStar,
      nairu: macro.uStar,
      nawru: null,
      geerolf: null,
    },
    outcome: { status: 'playing', failureCause: null, snapshot: null, rebirth: null },
  };
  state.visualSignals = computeSignals(state, level);
  state.phillipsView = computePhillipsView(state, level);
  return state;
}

/** Une stratégie renvoie les actions à jouer au début du mois t (état courant fourni, lecture seule). */
export type Strategy = (s: Readonly<GameState>) => Action[];

export interface SimulationResult {
  final: GameState;
  /** Actions refusées par le moteur (EngineError), pour diagnostic. */
  rejected: { t: number; action: Action; code: string }[];
}

/**
 * Joue une partie entière. Les actions impossibles (levier pas encore disponible, carte absente…) sont
 * ignorées et consignées : le moteur, lui, lève toujours une EngineError.
 */
export function simulate(levelId: LevelId, strategy: Strategy, opts: GameOptions = {}): SimulationResult {
  let s = createGame(levelId, opts);
  const rejected: SimulationResult['rejected'] = [];
  const max = getLevel(levelId).months + 1;
  for (let k = 0; k < max && s.outcome.status === 'playing'; k++) {
    for (const a of strategy(s)) {
      try {
        s = applyAction(s, a);
      } catch (e) {
        if (e instanceof EngineError) rejected.push({ t: s.t, action: a, code: e.code });
        else throw e;
      }
    }
    s = advance(s);
  }
  return { final: s, rejected };
}
