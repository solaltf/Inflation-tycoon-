import { describe, expect, it } from 'vitest';
import quiz from '../../data/quiz.json';
import { LEVEL_ORDER } from '../../engine';
import { QUIZ_BANK, pickQuestion } from '../quiz';

describe('banque de quiz (étape 3)', () => {
  it('contient 12 à 16 questions bien formées, toutes issues du cours', () => {
    expect(quiz.questions.length).toBeGreaterThanOrEqual(12);
    expect(quiz.questions.length).toBeLessThanOrEqual(16);
    for (const q of QUIZ_BANK) {
      expect(q.choices).toHaveLength(3);
      expect(q.answer).toBeGreaterThanOrEqual(0);
      expect(q.answer).toBeLessThan(3);
      expect(q.feedback.length).toBeLessThanOrEqual(140);
      expect(q.source).toBe('cours');
      expect(q.ref.length).toBeGreaterThan(0);
      expect(LEVEL_ORDER).toContain(q.level);
    }
  });

  it('a des identifiants uniques et au moins une question par niveau', () => {
    const ids = new Set(QUIZ_BANK.map((q) => q.id));
    expect(ids.size).toBe(QUIZ_BANK.length);
    for (const l of LEVEL_ORDER) expect(QUIZ_BANK.some((q) => q.level === l)).toBe(true);
  });

  it('pickQuestion est déterministe et évite les questions déjà posées', () => {
    const trig = { id: 'x1', topic: 'none' } as never;
    const a = pickQuestion('uk', trig, []);
    const b = pickQuestion('uk', trig, []);
    expect(a?.id).toBe(b?.id);
    const c = pickQuestion('uk', trig, a ? [a.id] : []);
    if (a && c) expect(c.id).not.toBe(a.id);
  });
});
