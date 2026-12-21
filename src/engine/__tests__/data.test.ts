// Données historiques (src/data/historical/*.json) : chaque repère porte une source (cours / graphique) et une référence.

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CARDS } from '../cards';
import { createGame } from '../game';
import { getLevel, LEVEL_ORDER } from '../levels/index';
import { advance, applyAction } from '../step';

const DIR = join(__dirname, '..', '..', 'data', 'historical');

interface Point {
  date: string | null;
  label: string;
  source: string;
  ref: string;
}

describe('repères historiques', () => {
  const files = readdirSync(DIR).filter((f) => f.endsWith('.json'));

  it('un fichier par niveau (historicalRef)', () => {
    for (const id of LEVEL_ORDER) expect(files).toContain(`${getLevel(id).historicalRef}.json`);
  });

  it.each(files)('%s : source « cours » ou « graphique » et référence de section sur chaque point', (f) => {
    const data = JSON.parse(readFileSync(join(DIR, f), 'utf8')) as { points: Point[] };
    expect(data.points.length).toBeGreaterThan(0);
    for (const p of data.points) {
      // Un chiffre ⚙️ (calibrage) n'a rien à faire dans les repères historiques.
      expect(['cours', 'graphique']).toContain(p.source);
      expect(p.ref).toMatch(/cours-(inflation|phillips)/);
      expect(p.label.length).toBeGreaterThan(0);
    }
  });
});

// ───────────────────────── Banque de quiz « Conseil de crise » (étape 5) ─────────────────────────

interface QuizEntry {
  id: string;
  scope: 'level' | 'cross';
  theme: string;
  levels: string[];
  topics?: string[];
  q: string;
  choices: string[];
  answer: number;
  feedback: string;
  source: string;
  ref: string;
}

const ROOT = join(__dirname, '..', '..', '..');
const read = (p: string): string => readFileSync(join(ROOT, p), 'utf8');
const BANK = (JSON.parse(readFileSync(join(__dirname, '..', '..', 'data', 'quiz.json'), 'utf8')) as { questions: QuizEntry[] }).questions;
const DOCS: Record<string, string> = { 'cours-inflation': read('docs/cours-inflation.md'), 'cours-phillips': read('docs/cours-phillips.md') };
const ALL_DOCS = Object.values(DOCS).join('\n');

/** Nombres écrits dans un texte, normalisés (« 4 200 » → 4200, « 12,5 » → 12.5). */
const numbersOf = (text: string): string[] =>
  (text.match(/\d+(?:[\s\u00a0\u202f]\d{3})*(?:[.,]\d+)?/g) ?? []).map((n) => n.replace(/[\s\u00a0\u202f]/g, '').replace(',', '.'));
const DOC_NUMBERS = new Set(numbersOf(ALL_DOCS));

describe('banque de quiz : forme', () => {
  it('compte entre 70 et 80 questions', () => {
    expect(BANK.length).toBeGreaterThanOrEqual(70);
    expect(BANK.length).toBeLessThanOrEqual(80);
  });

  it('identifiants uniques', () => {
    expect(new Set(BANK.map((q) => q.id)).size).toBe(BANK.length);
  });

  it.each(BANK.map((q) => [q.id, q] as const))('%s : 3 choix distincts, réponse valide, feedback court, référence docs/', (_id, q) => {
    expect(q.choices).toHaveLength(3);
    expect(new Set(q.choices).size).toBe(3);
    for (const c of q.choices) expect(c.trim().length).toBeGreaterThan(0);
    expect(Number.isInteger(q.answer)).toBe(true);
    expect(q.answer).toBeGreaterThanOrEqual(0);
    expect(q.answer).toBeLessThanOrEqual(2);
    expect(q.q.length).toBeGreaterThan(0);
    expect(q.q.length).toBeLessThanOrEqual(140);
    expect(q.feedback.trim().length).toBeGreaterThan(0);
    expect(q.feedback.length).toBeLessThanOrEqual(140);
    expect(q.source).toBe('cours');
    expect(q.ref).toMatch(/cours-(inflation|phillips) §/);
    expect(q.levels.length).toBeGreaterThan(0);
    for (const l of q.levels) expect(LEVEL_ORDER).toContain(l);
    expect(['level', 'cross']).toContain(q.scope);
    if (q.scope === 'level') expect(q.levels).toHaveLength(1);
  });

  it('les bonnes réponses sont réparties sur les trois positions', () => {
    const counts = [0, 0, 0];
    for (const q of BANK) counts[q.answer] = (counts[q.answer] ?? 0) + 1;
    for (const c of counts) expect(c).toBeGreaterThan(BANK.length * 0.2);
  });
});

describe('banque de quiz : couverture', () => {
  it('chaque niveau a 5 à 7 questions propres, et au moins 10 questions tirables', () => {
    for (const id of LEVEL_ORDER) {
      const own = BANK.filter((q) => q.scope === 'level' && q.levels[0] === id).length;
      expect(own, `${id} : questions propres`).toBeGreaterThanOrEqual(5);
      expect(own, `${id} : questions propres`).toBeLessThanOrEqual(7);
      expect(BANK.filter((q) => q.levels.includes(id)).length, `${id} : questions tirables`).toBeGreaterThanOrEqual(10);
    }
  });

  it('couvre les thèmes transverses du cours', () => {
    const themes = new Set(BANK.filter((q) => q.scope === 'cross').map((q) => q.theme));
    for (const t of ['definitions', 'mesure', 'histoire', 'origines', 'regulation', 'effets']) expect(themes.has(t), t).toBe(true);
  });

  it('chaque référence pointe vers une section existante de docs/', () => {
    for (const q of BANK) {
      const parts = q.ref.replace(/\[[^\]]*\]/g, '').split(';');
      let file = '';
      for (const part of parts) {
        file = /cours-(inflation|phillips)/.exec(part)?.[0] ?? file;
        const sec = /§(\d+(?:\.\d+)?)/.exec(part)?.[1];
        expect(file, `${q.id} : fichier de ${part}`).not.toBe('');
        expect(sec, `${q.id} : section de ${part}`).toBeDefined();
        expect(new RegExp(`^#{2,4} ${(sec ?? '').replace('.', '\\.')}[ .]`, 'm').test(DOCS[file] ?? ''), `${q.id} : « ${file} §${sec} » introuvable`).toBe(true);
      }
    }
  });
});

describe('banque de quiz : zéro invention', () => {
  it('chaque nombre de la question, de la bonne réponse et du feedback figure dans docs/', () => {
    for (const q of BANK) {
      const text = [q.q, q.choices[q.answer] ?? '', q.feedback].join(' ');
      for (const n of numbersOf(text)) expect(DOC_NUMBERS.has(n), `${q.id} : « ${n} » absent de docs/`).toBe(true);
    }
  });

  it("n'utilise aucune des erreurs du support de cours (errata)", () => {
    const banned = /Doclétien|Abénomics|\b2006\b|0\.8\b|reichsmark de 1922|O − D = 650|21 septembre 2021|14 septembre 2021/i;
    for (const q of BANK) expect(banned.test([q.q, ...q.choices, q.feedback].join(' ')), q.id).toBe(false);
  });

  it('contient la question piège désinflation / déflation', () => {
    const trap = BANK.find((q) => /désinflation/i.test(q.choices[q.answer] ?? '') && q.choices.some((c) => /déflation/i.test(c)));
    expect(trap).toBeDefined();
  });
});

describe('cartes « sorts » gagnées par une bonne réponse', () => {
  const POOLS = Object.fromEntries(LEVEL_ORDER.map((id) => [id, getLevel(id).cardPool])) as Record<string, string[]>;

  it('chaque niveau a un pool non vide de cartes existantes', () => {
    for (const id of LEVEL_ORDER) {
      expect(POOLS[id]!.length).toBeGreaterThan(0);
      for (const c of POOLS[id]!) expect(Object.keys(CARDS)).toContain(c);
    }
  });

  it('les 12 cartes du jeu sont toutes accessibles par au moins un niveau', () => {
    const reachable = new Set(LEVEL_ORDER.flatMap((id) => POOLS[id]!));
    expect([...reachable].sort()).toEqual(Object.keys(CARDS).sort());
  });

  it.each(LEVEL_ORDER)('%s : bonne réponse ⇒ une carte du pool du niveau ; mauvaise ⇒ rien', (id) => {
    let g = createGame(id);
    for (let i = 0; i < 24 && !g.quizTrigger && g.outcome.status === 'playing'; i++) g = advance(g);
    expect(g.quizTrigger, 'un Conseil de crise se déclenche dans les 2 premières années').not.toBeNull();
    const wrong = applyAction(g, { type: 'answerQuiz', correct: false });
    expect(wrong.cards.hand).toHaveLength(0);
    const right = applyAction(g, { type: 'answerQuiz', correct: true });
    expect(right.cards.hand).toHaveLength(1);
    expect(POOLS[id]).toContain(right.cards.hand[0]);
    expect(right.acc.quizCorrect).toBe(1);
  });
});
