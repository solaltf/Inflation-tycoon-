// Boucle mensuelle pure : applyAction (validation explicite) puis advance (un mois).
// step(state, actions) = applique les actions puis avance d'un mois ; renvoie un NOUVEL état.

import { CARDS, cardMods, tickCards } from './cards';
import { measuredInflation, perceivedInflation } from './core';
import { EngineError } from './errors';
import { updateAlerts, updateQuiz } from './events';
import { addMonths, clamp, clamp01, finite, toAnnual, toMonthly } from './math';
import { GLOBAL } from './params/global';
import { nextRandom } from './rng';
import { rebirthSummary, snapshot } from './scoring';
import { computePhillipsView, computeSignals } from './signals';
import { getLevel } from './levels/index';
import type { LevelContext, LevelDef } from './levels/types';
import type { Action, CardId, GameEvent, GameState, Macro, MonthRecord } from './types';

/** Copie de travail : les objets imbriqués sont copiés, les enregistrements d'historique (immuables) partagés. */
export function cloneState(s: GameState): GameState {
  return {
    ...s,
    macro: { ...s.macro },
    ext: { ...s.ext },
    levers: { ...s.levers },
    prevLevers: { ...s.prevLevers },
    flags: { ...s.flags },
    base: s.base,
    history: s.history.slice(),
    cards: {
      slots: s.cards.slots,
      hand: s.cards.hand.slice(),
      active: s.cards.active.map((c) => ({ ...c })),
      cooldown: { ...s.cards.cooldown },
    },
    alerts: s.alerts.map((a) => ({ ...a })),
    eventsQueue: s.eventsQueue.slice(),
    quizTrigger: s.quizTrigger ? { ...s.quizTrigger } : null,
    acc: { ...s.acc, streaks: { ...s.acc.streaks } },
    visualSignals: { ...s.visualSignals },
    phillipsView: s.phillipsView,
    outcome: s.outcome,
  };
}

function emitter(s: GameState, t: number) {
  return (code: string, label: string): void => {
    s.eventsQueue.push({ t, code, label });
  };
}

function breakRule(s: GameState, reason: string): void {
  const hadCard = s.cards.active.some((c) => c.id === 'C1');
  const hadLever = (s.levers['rule'] ?? 0) === 1;
  if (!hadCard && !hadLever) return;
  s.macro.C = clamp01(s.macro.C - GLOBAL.ruleBreakPenalty);
  if (hadCard) {
    s.cards.active = s.cards.active.filter((c) => c.id !== 'C1');
    s.cards.cooldown.C1 = GLOBAL.cardCooldown;
  }
  if (hadLever) s.levers['rule'] = 0;
  s.eventsQueue.push({ t: s.t, code: 'rule_broken', label: reason });
}

/** Applique une action du joueur. Lève une EngineError si elle est impossible (levier verrouillé, carte absente…). */
export function applyAction(state: GameState, action: Action): GameState {
  if (state.outcome.status !== 'playing') throw new EngineError('GAME_OVER', 'la partie est terminée');
  const level = getLevel(state.level);
  const s = cloneState(state);
  const emit = emitter(s, s.t);

  if (action.type === 'setLever' || action.type === 'trigger') {
    const def = level.levers.find((l) => l.id === action.lever);
    if (!def) throw new EngineError('UNKNOWN_LEVER', `levier inconnu « ${action.lever} »`);
    if (def.locked) throw new EngineError('LOCKED_LEVER', def.lockedReason ?? `levier « ${def.badge} » verrouillé`);
    if (def.availableFrom !== undefined && s.t < def.availableFrom) {
      throw new EngineError('LEVER_NOT_YET_AVAILABLE', `« ${def.badge} » pas encore disponible`);
    }
    if (action.type === 'setLever') {
      if (def.kind === 'oneshot') throw new EngineError('LEVER_KIND_MISMATCH', `« ${def.badge} » se déclenche (trigger)`);
      const raw = finite(action.value, def.initial);
      const value = def.kind === 'toggle' ? (raw >= 0.5 ? 1 : 0) : clamp(raw, def.min, def.max);
      const old = s.levers[def.id] ?? def.initial;
      if (def.id === 'policyRate' && Math.abs(value - old) > 1e-9) breakRule(s, 'Règle rompue');
      if (def.id === 'rule') {
        if (value === 1 && old !== 1) s.flags['ruleSince'] = s.t;
        if (value === 0 && old === 1 && s.t - (s.flags['ruleSince'] ?? 0) < 6) breakRule(s, 'Règle abandonnée');
      }
      s.levers[def.id] = value;
      return s;
    }
    if (def.kind !== 'oneshot') throw new EngineError('LEVER_KIND_MISMATCH', `« ${def.badge} » se règle (setLever)`);
    if ((s.flags[`used_${def.id}`] ?? 0) === 1) throw new EngineError('ONESHOT_ALREADY_USED', `« ${def.badge} » déjà utilisé`);
    level.onTrigger?.(s, def.id, emit);
    return s;
  }

  if (action.type === 'playCard') {
    const id = action.card;
    if (!level.cardPool.includes(id)) throw new EngineError('CARD_NOT_IN_POOL', `${id} n'existe pas dans ce niveau`);
    const idx = s.cards.hand.indexOf(id);
    if (idx < 0) throw new EngineError('CARD_NOT_IN_HAND', `${id} n'est pas en main`);
    if ((s.cards.cooldown[id] ?? 0) > 0) throw new EngineError('CARD_COOLDOWN', `${id} en recharge`);
    const def = CARDS[id];
    if (def.duration !== 0 && s.cards.active.length >= s.cards.slots) {
      throw new EngineError('CARD_SLOTS_FULL', 'emplacements de cartes pleins');
    }
    s.cards.hand.splice(idx, 1);
    if (def.duration === 0) {
      level.onCard?.(s, id, emit);
      s.cards.cooldown[id] = GLOBAL.cardCooldown;
    } else {
      s.cards.active.push({ id, remaining: def.duration });
      if (id === 'C1') s.flags['ruleSince'] = s.t;
    }
    emit('card_played', def.name);
    return s;
  }

  // answerQuiz
  if (!s.quizTrigger) throw new EngineError('NO_QUIZ_PENDING', 'aucun Conseil de crise en attente');
  s.acc.quizTotal += 1;
  if (action.correct) {
    s.acc.quizCorrect += 1;
    if (s.cards.hand.length < GLOBAL.maxHand && level.cardPool.length > 0) {
      const r = nextRandom(s.rng);
      s.rng = r.state;
      const card = level.cardPool[Math.floor(r.value * level.cardPool.length)] as CardId;
      s.cards.hand.push(card);
      emit('card_drawn', CARDS[card].name);
    }
  }
  s.quizTrigger = null;
  return s;
}

function record(s: GameState, tSim: number, year: number, month: number): MonthRecord {
  const m = s.macro;
  return {
    t: tSim,
    year,
    month,
    pi: m.pi,
    piM: m.piM,
    pi12: m.pi12,
    piCore: m.piCore,
    piE: m.piE,
    u: m.u,
    uStar: m.uStar,
    gap: m.gap,
    i: m.i,
    rE: m.rE,
    r: m.r,
    debt: m.debt,
    pop: m.pop,
    S: m.S,
    C: m.C,
    logP: m.logP,
    ext: { ...s.ext },
  };
}

/** log P du mois k (k = −1 : état initial ; k < −1 : pré-histoire virtuelle à l'inflation initiale). */
function logPAt(s: GameState, k: number): number {
  if (k >= 0) return s.history[k]?.logP ?? s.macro.logP;
  return ((k + 1) * Math.log1p(Math.max(s.base.pi, -0.99))) / 12;
}

function sanitize(m: Macro): void {
  for (const key of Object.keys(m) as (keyof Macro)[]) {
    m[key] = finite(m[key], 0);
  }
}

/** Avance d'un mois. */
export function advance(state: GameState): GameState {
  if (state.outcome.status !== 'playing') return state;
  const level = getLevel(state.level);
  const s = cloneState(state);
  const tSim = state.t;
  const year = state.year;
  const month = state.month;
  s.eventsQueue = state.eventsQueue.filter((e) => e.t === state.t); // événements des actions de ce mois
  const emit = emitter(s, tSim);

  // Cartes : effets du mois puis décompte.
  const mods = cardMods(s.cards);
  if (mods.credibleRule) s.macro.C = 1; // C1 : C → 1 pendant la durée de la carte (✅ 6 mois)

  // Choc aléatoire du mode « Lucas + chocs ».
  let randomShock = 0;
  if (s.difficulty === 'lucasShocks') {
    const a = nextRandom(s.rng);
    const b = nextRandom(a.state);
    s.rng = b.state;
    const z = Math.sqrt(-2 * Math.log(Math.max(a.value, 1e-9))) * Math.cos(2 * Math.PI * b.value);
    randomShock = clamp(z, -3, 3) * GLOBAL.lucasShockSd;
  }

  let popDelta = 0;
  const freezeActive = (s.levers['priceFreeze'] ?? 0) === 1 || mods.freeze;

  const applyFreezeLog = (latentLog: number, latentAnnual: number): number => {
    const capLog = Math.log1p(toMonthly(GLOBAL.freezeCap));
    let obsLog: number;
    if (freezeActive) {
      obsLog = Math.min(latentLog, capLog);
      s.freezeBacklog += latentLog - obsLog;
      const excess = Math.max(0, latentAnnual - GLOBAL.freezeCap);
      s.macro.S = clamp(s.macro.S * (1 - GLOBAL.sigmaDecay) + GLOBAL.sigmaShortage * 100 * Math.min(1, excess), 0, 100);
    } else {
      const release = s.freezeBacklog * GLOBAL.backlogRelease;
      s.freezeBacklog -= release;
      obsLog = latentLog + release;
      s.macro.S = clamp(s.macro.S * (1 - GLOBAL.sigmaDecay), 0, 100);
    }
    s.macro.logP += obsLog;
    s.macro.piM = Math.expm1(obsLog);
    return obsLog;
  };

  const ctx: LevelContext = {
    prev: state,
    draft: s,
    mods,
    lucas: s.difficulty !== 'normal',
    tSim,
    year,
    month,
    freezeActive,
    randomShock,
    popDelta: (x: number) => {
      popDelta += finite(x, 0);
    },
    event: emit,
    realize: (piLatent: number) => {
      const lat = Math.max(finite(piLatent, 0), -0.5);
      s.macro.piLatent = lat;
      const obsLog = applyFreezeLog(Math.log1p(toMonthly(lat)), lat);
      s.macro.pi = toAnnual(Math.expm1(obsLog));
      return s.macro.pi;
    },
    realizeMonthly: (piLatentM: number) => {
      const lat = Math.max(finite(piLatentM, 0), -0.5);
      s.macro.piLatent = toAnnual(lat);
      const obsLog = applyFreezeLog(Math.log1p(lat), s.macro.piLatent);
      s.macro.pi = toAnnual(Math.expm1(obsLog));
      return Math.expm1(obsLog);
    },
    lag: (field, L) => {
      const k = tSim - L;
      const rec = k >= 0 ? s.history[k] : s.base;
      return rec ? rec[field] : s.base[field];
    },
    lagExt: (field, L) => {
      const k = tSim - L;
      const rec = k >= 0 ? s.history[k] : s.base;
      return rec?.ext[field] ?? s.base.ext[field] ?? 0;
    },
    shortageDrag: () => (GLOBAL.shortageDrag * s.macro.S) / 100,
  };

  level.dynamics(ctx);

  // Glissement annuel, sous-jacente, mesurée / perçue (E16).
  const m = s.macro;
  m.pi12 = Math.expm1(m.logP - logPAt(s, tSim - 12));
  const piMes = measuredInflation(m.pi12, GLOBAL.betaSub, GLOBAL.betaQual);
  m.piMeasured = piMes;
  m.piPerceived = perceivedInflation(piMes, m.pi12 + GLOBAL.freqSupplyLoad * m.s, GLOBAL.gammaFreq, GLOBAL.betaPerceived);

  // Popularité (E15).
  const P = level.pop;
  let dPop =
    P.recovery * (P.anchor - m.pop) -
    P.aPi * Math.log1p(Math.max(0, m.piPerceived - P.piTolerance)) -
    P.aU * 100 * Math.max(0, m.u - P.uTolerance) -
    (P.aS * m.S) / 100 +
    popDelta;
  if (mods.laspeyres) dPop = Math.max(dPop, GLOBAL.laspeyresPopFloor);
  m.pop = clamp(m.pop + finite(dPop, 0), 0, 100);
  m.C = clamp01(m.C);
  m.S = clamp(m.S, 0, 100);
  m.debt = Math.max(0, m.debt);
  sanitize(m);
  for (const k of Object.keys(s.ext)) s.ext[k] = finite(s.ext[k] ?? 0, 0);

  // Ratio de sacrifice : accumulateurs (points·années).
  s.acc.sumNegGap += (Math.max(0, -m.gap) * 100) / 12;
  s.acc.sumUGap += (Math.max(0, m.u - m.uStar) * 100) / 12;
  s.acc.piMin12 = Math.min(s.acc.piMin12, m.pi12);

  // Décompte des cartes.
  tickCards(s.cards, (id) => emit('card_expired', CARDS[id].name));

  // Historique, date.
  s.history.push(record(s, tSim, year, month));
  s.t = tSim + 1;
  const next = addMonths(year, month, 1);
  s.year = next.year;
  s.month = next.month;
  s.prevLevers = { ...s.levers };

  // Alertes, quiz, signaux, Phillips.
  const newCritical = updateAlerts(s, level, tSim);
  updateQuiz(s, level, tSim, newCritical);
  s.visualSignals = computeSignals(s, level);
  s.phillipsView = computePhillipsView(s, level);

  // Issue.
  const check = level.evaluate(s);
  let status: 'playing' | 'victory' | 'defeat' = 'playing';
  let cause: string | null = null;
  if (check?.status === 'victory') status = 'victory';
  else if (check?.status === 'defeat') {
    status = 'defeat';
    cause = check.cause;
  } else if (m.pop <= 0) {
    status = 'defeat';
    cause = 'popularite';
  } else if (s.t >= level.months) {
    status = 'defeat';
    cause = 'date_limite';
  }
  if (status !== 'playing') {
    s.outcome = {
      status,
      failureCause: cause,
      snapshot: snapshot(s),
      rebirth: rebirthSummary(s, level, status, cause),
    };
    emit(status === 'victory' ? 'victory' : 'defeat', cause ?? 'objectif atteint');
  }
  return s;
}

/** Applique les actions dans l'ordre puis avance d'un mois. */
export function step(state: GameState, actions: readonly Action[] = []): GameState {
  let s = state;
  for (const a of actions) s = applyAction(s, a);
  return advance(s);
}

export type { GameEvent };
export type { LevelDef };
