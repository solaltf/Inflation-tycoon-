// Boucle de jeu côté interface : horloge (1x/2x/3x = 1/2/4 mois par seconde), pause automatique (quiz, fin de partie),
// file d'événements → toasts. Toute la logique économique reste dans src/engine/ (advance / applyAction).

import { useEffect, useReducer } from 'react';
import { EngineError, advance, applyAction, createGame } from '../engine';
import type { Action, CardId, Difficulty, GameState, LevelId } from '../engine';
import { pickQuestion } from './quiz';
import type { QuizQuestion } from './quiz';

export type Speed = 1 | 2 | 3;
export const STEPS_PER_SECOND: Record<Speed, number> = { 1: 1, 2: 2, 3: 4 };

export interface Toast {
  id: number;
  text: string;
  kind: 'event' | 'card' | 'error';
}

export interface QuizAnswer {
  question: QuizQuestion;
  picked: number;
  correct: boolean;
}

export interface UiState {
  game: GameState;
  playing: boolean;
  speed: Speed;
  /** Questions déjà posées dans cette partie. */
  asked: string[];
  /** Questions maîtrisées (sauvegarde + réussites de cette partie) : elles ne reviennent qu'en dernier recours. */
  mastered: string[];
  /** Feedback du Conseil de crise affiché après la réponse (le temps reste en pause jusqu'à « Continuer »). */
  quizAnswer: QuizAnswer | null;
  /** Reprendre la lecture quand le quiz est refermé. */
  resumeAfter: boolean;
  toasts: Toast[];
  nextToast: number;
  /** Tuto Rome : l'édit du maximum a déjà été activé une fois. */
  frozeOnce: boolean;
}

export type Msg =
  | { type: 'tick' }
  | { type: 'play'; on: boolean }
  | { type: 'speed'; speed: Speed }
  | { type: 'lever'; lever: string; value: number }
  | { type: 'trigger'; lever: string }
  | { type: 'card'; card: CardId }
  | { type: 'answer'; picked: number }
  | { type: 'resume' }
  | { type: 'dismiss'; id: number };

const SILENT = new Set(['victory', 'defeat', 'card_played']);

export const initUi = (level: LevelId, difficulty: Difficulty, mastered: readonly string[] = []): UiState => ({
  game: createGame(level, { difficulty }),
  playing: false,
  speed: level === 'japan' ? 3 : 1,
  asked: [],
  mastered: [...mastered],
  quizAnswer: null,
  resumeAfter: false,
  toasts: [],
  nextToast: 1,
  frozeOnce: false,
});

const clean = (msg: string): string => msg.replace(/^[A-Z_]+: /, '');

function withToasts(ui: UiState, texts: { text: string; kind: Toast['kind'] }[]): UiState {
  if (texts.length === 0) return ui;
  let id = ui.nextToast;
  const added = texts.map((t) => ({ id: id++, ...t }));
  return { ...ui, toasts: [...ui.toasts, ...added].slice(-3), nextToast: id };
}

function eventToasts(before: GameState, after: GameState, retained: number): { text: string; kind: Toast['kind'] }[] {
  void before;
  return after.eventsQueue
    .slice(retained)
    .filter((e) => !SILENT.has(e.code))
    .map((e) => ({
      text: e.code === 'card_drawn' ? `Carte gagnée · ${e.label}` : e.code === 'card_expired' ? `Fin · ${e.label}` : e.label,
      kind: e.code === 'card_drawn' ? ('card' as const) : ('event' as const),
    }));
}

function act(ui: UiState, action: Action): UiState {
  if (ui.game.outcome.status !== 'playing') return ui;
  try {
    const game = applyAction(ui.game, action);
    const next = { ...ui, game };
    return withToasts(next, eventToasts(ui.game, game, ui.game.eventsQueue.length));
  } catch (e) {
    if (e instanceof EngineError) return withToasts(ui, [{ text: clean(e.message), kind: 'error' }]);
    throw e;
  }
}

export function reducer(ui: UiState, msg: Msg): UiState {
  switch (msg.type) {
    case 'play':
      if (ui.game.outcome.status !== 'playing' || ui.game.quizTrigger || ui.quizAnswer) return ui;
      return { ...ui, playing: msg.on };
    case 'speed':
      return { ...ui, speed: msg.speed };
    case 'dismiss':
      return { ...ui, toasts: ui.toasts.filter((t) => t.id !== msg.id) };
    case 'tick': {
      if (!ui.playing || ui.game.outcome.status !== 'playing' || ui.game.quizTrigger || ui.quizAnswer) return ui;
      const before = ui.game;
      const game = advance(before);
      const retained = before.eventsQueue.filter((e) => e.t === before.t).length;
      let next: UiState = { ...ui, game };
      if (game.outcome.status !== 'playing') next = { ...next, playing: false };
      else if (game.quizTrigger) next = { ...next, playing: false, resumeAfter: true };
      return withToasts(next, eventToasts(before, game, retained));
    }
    case 'lever': {
      const out = act(ui, { type: 'setLever', lever: msg.lever, value: msg.value });
      return ui.game.level === 'rome' && msg.lever === 'priceFreeze' && msg.value >= 0.5 ? { ...out, frozeOnce: true } : out;
    }
    case 'trigger':
      return act(ui, { type: 'trigger', lever: msg.lever });
    case 'card':
      return act(ui, { type: 'playCard', card: msg.card });
    case 'answer': {
      const trig = ui.game.quizTrigger;
      if (!trig) return ui;
      const question = pickQuestion(ui.game.level, trig, ui.asked, ui.mastered);
      if (!question) {
        // Banque vide pour ce niveau : on referme sans pénalité de score.
        return { ...ui, game: applyAction(ui.game, { type: 'answerQuiz', correct: false }), playing: ui.resumeAfter, resumeAfter: false };
      }
      const correct = msg.picked === question.answer;
      const before = ui.game;
      const game = applyAction(before, { type: 'answerQuiz', correct });
      const mastered = correct && !ui.mastered.includes(question.id) ? [...ui.mastered, question.id] : ui.mastered;
      const next: UiState = { ...ui, game, asked: [...ui.asked, question.id], mastered, quizAnswer: { question, picked: msg.picked, correct } };
      return withToasts(next, eventToasts(before, game, before.eventsQueue.length));
    }
    case 'resume':
      return { ...ui, quizAnswer: null, playing: ui.resumeAfter && ui.game.outcome.status === 'playing', resumeAfter: false };
  }
}

export function useGame(level: LevelId, difficulty: Difficulty, mastered: readonly string[] = []): [UiState, (m: Msg) => void] {
  const [ui, dispatch] = useReducer(reducer, undefined, () => initUi(level, difficulty, mastered));

  useEffect(() => {
    if (!ui.playing) return;
    const id = window.setInterval(() => dispatch({ type: 'tick' }), 1000 / STEPS_PER_SECOND[ui.speed]);
    return () => window.clearInterval(id);
  }, [ui.playing, ui.speed]);

  // Onglet masqué : on met en pause (les animations de scène aussi).
  useEffect(() => {
    const onHide = (): void => {
      if (document.hidden) dispatch({ type: 'play', on: false });
    };
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, []);

  // Toasts éphémères.
  useEffect(() => {
    const first = ui.toasts[0];
    if (!first) return;
    const id = window.setTimeout(() => dispatch({ type: 'dismiss', id: first.id }), first.kind === 'error' ? 2200 : 3200);
    return () => window.clearTimeout(id);
  }, [ui.toasts]);

  return [ui, dispatch];
}
