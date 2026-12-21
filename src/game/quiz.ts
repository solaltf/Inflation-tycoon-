// Conseil de crise : choix déterministe d'une question de la banque (src/data/quiz.json) pour un déclencheur du moteur.
// La banque mêle des questions propres à un niveau (scope « level ») et des questions transverses (scope « cross »)
// tirables sur les niveaux listés dans `levels`.

import bank from '../data/quiz.json';
import type { LevelId, QuizTrigger } from '../engine';

export type QuizTheme = 'niveau' | 'definitions' | 'mesure' | 'histoire' | 'origines' | 'regulation' | 'effets';

export interface QuizQuestion {
  id: string;
  scope: 'level' | 'cross';
  theme: QuizTheme;
  /** Niveaux sur lesquels la question peut être tirée. */
  levels: LevelId[];
  topics?: string[];
  q: string;
  choices: string[];
  answer: number;
  feedback: string;
  source: string;
  /** Section de docs/ (ex. « cours-inflation §4.3 [D §3.1.3.3] »). */
  ref: string;
}

export const QUIZ_BANK = bank.questions as QuizQuestion[];
export const QUIZ_TOTAL = QUIZ_BANK.length;

const hash = (s: string): number => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
};

/** Nombre de questions maîtrisées qui existent encore dans la banque (ignore les identifiants périmés d'une ancienne sauvegarde). */
export const masteredCount = (mastered: readonly string[], pool: readonly QuizQuestion[] = QUIZ_BANK): number => {
  const known = new Set(pool.map((q) => q.id));
  return new Set(mastered.filter((id) => known.has(id))).size;
};

/**
 * Une question tirable sur le niveau. Ordre de préférence :
 *  1. jamais posée dans cette partie et pas encore maîtrisée ;
 *  2. déjà posée mais ratée (à revoir) ;
 *  3. maîtrisée mais pas posée dans cette partie ;
 *  4. n'importe laquelle (banque épuisée).
 * À l'intérieur d'un palier, une question dont un `topic` correspond à l'alerte déclenchante passe en premier.
 * Le tirage ne dépend que de l'identifiant du déclencheur : il est rejouable.
 */
export function pickQuestion(
  level: LevelId,
  trigger: QuizTrigger,
  asked: readonly string[],
  mastered: readonly string[] = [],
  pool: readonly QuizQuestion[] = QUIZ_BANK,
): QuizQuestion | null {
  const mine = pool.filter((x) => x.levels.includes(level));
  if (mine.length === 0) return null;
  const done = new Set(mastered);
  const seen = new Set(asked);
  const tiers = [
    mine.filter((x) => !seen.has(x.id) && !done.has(x.id)),
    mine.filter((x) => seen.has(x.id) && !done.has(x.id)),
    mine.filter((x) => !seen.has(x.id) && done.has(x.id)),
    mine,
  ];
  const base = tiers.find((t) => t.length > 0) ?? mine;
  const onTopic = base.filter((x) => x.topics?.includes(trigger.topic));
  const list = onTopic.length > 0 ? onTopic : base;
  return list[hash(trigger.id) % list.length] ?? null;
}
