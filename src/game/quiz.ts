// Conseil de crise : choix déterministe d'une question de la banque (src/data/quiz.json) pour un déclencheur du moteur.

import bank from '../data/quiz.json';
import type { LevelId, QuizTrigger } from '../engine';

export interface QuizQuestion {
  id: string;
  level: LevelId;
  topics?: string[];
  q: string;
  choices: string[];
  answer: number;
  feedback: string;
  source: string;
  ref: string;
}

export const QUIZ_BANK = bank.questions as QuizQuestion[];

const hash = (s: string): number => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
};

/**
 * Une question du niveau : celle dont un `topic` correspond à l'alerte déclenchante en priorité, puis les questions
 * pas encore posées, à défaut toutes. Le tirage ne dépend que de l'identifiant du déclencheur (rejouable).
 */
export function pickQuestion(level: LevelId, trigger: QuizTrigger, asked: readonly string[], pool: readonly QuizQuestion[] = QUIZ_BANK): QuizQuestion | null {
  const mine = pool.filter((x) => x.level === level);
  if (mine.length === 0) return null;
  const fresh = mine.filter((x) => !asked.includes(x.id));
  const base = fresh.length > 0 ? fresh : mine;
  const onTopic = base.filter((x) => x.topics?.includes(trigger.topic));
  const list = onTopic.length > 0 ? onTopic : base;
  return list[hash(trigger.id) % list.length] ?? null;
}
