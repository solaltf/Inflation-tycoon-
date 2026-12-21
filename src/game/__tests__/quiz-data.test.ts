import { describe, expect, it } from 'vitest';
import { LEVEL_ORDER } from '../../engine';
import { QUIZ_BANK, QUIZ_TOTAL, masteredCount, pickQuestion } from '../quiz';
import { defaultSave, loadSave } from '../storage';

const trig = (id: string, topic = 'none') => ({ id, t: 6, reason: 'periodic', topic }) as never;

describe('banque de quiz (étape 5)', () => {
  it('expose la banque complète (70 à 80 questions)', () => {
    expect(QUIZ_TOTAL).toBe(QUIZ_BANK.length);
    expect(QUIZ_TOTAL).toBeGreaterThanOrEqual(70);
    expect(QUIZ_TOTAL).toBeLessThanOrEqual(80);
  });

  it('chaque niveau dispose de questions tirables', () => {
    for (const l of LEVEL_ORDER) expect(pickQuestion(l, trig('x'), [])).not.toBeNull();
  });
});

describe('tirage des questions', () => {
  it('est déterministe', () => {
    for (const l of LEVEL_ORDER) expect(pickQuestion(l, trig('a1'), [])?.id).toBe(pickQuestion(l, trig('a1'), [])?.id);
  });

  it('ne tire que des questions rattachées au niveau', () => {
    for (const l of LEVEL_ORDER) for (let i = 0; i < 20; i++) expect(pickQuestion(l, trig(`${l}-q${i}`), [])?.levels).toContain(l);
  });

  it('évite les questions déjà posées dans la partie, jusqu\'à épuisement du niveau', () => {
    for (const l of LEVEL_ORDER) {
      const pool = QUIZ_BANK.filter((q) => q.levels.includes(l));
      const asked: string[] = [];
      for (let i = 0; i < pool.length; i++) {
        const q = pickQuestion(l, trig(`${l}-${i}`), asked);
        expect(q).not.toBeNull();
        expect(asked).not.toContain(q?.id);
        asked.push(q?.id as string);
      }
      expect(new Set(asked).size).toBe(pool.length);
    }
  });

  it('ne repose pas une question maîtrisée tant qu\'il en reste d\'autres, et revoit les ratées avant les maîtrisées', () => {
    const l = 'uk';
    const pool = QUIZ_BANK.filter((q) => q.levels.includes(l));
    const [first, ...rest] = pool;
    // tout est maîtrisé sauf `first` : c'est toujours elle qui sort
    for (let i = 0; i < 10; i++) expect(pickQuestion(l, trig(`k${i}`), [], rest.map((q) => q.id))?.id).toBe(first?.id);
    // `first` posée et ratée, le reste maîtrisé : elle revient (palier « à revoir ») plutôt qu'une maîtrisée
    expect(pickQuestion(l, trig('r'), [first?.id as string], rest.map((q) => q.id))?.id).toBe(first?.id);
    // tout est maîtrisé : on retombe sur la banque entière sans planter
    expect(pickQuestion(l, trig('z'), [], pool.map((q) => q.id))).not.toBeNull();
  });

  it("privilégie une question dont le sujet correspond à l'alerte", () => {
    const withTopic = QUIZ_BANK.find((q) => q.levels.includes('japan') && q.topics?.includes('trappe'));
    expect(withTopic).toBeDefined();
    expect(pickQuestion('japan', trig('t1', 'trappe'), [])?.topics).toContain('trappe');
  });
});

describe('compteur de maîtrise', () => {
  it('ignore les doublons et les identifiants inconnus', () => {
    const [a, b] = QUIZ_BANK;
    expect(masteredCount([])).toBe(0);
    expect(masteredCount([a?.id as string, a?.id as string, b?.id as string, 'inconnue'])).toBe(2);
  });

  it('la sauvegarde par défaut est vierge (hors navigateur)', () => {
    expect(defaultSave().mastered).toEqual([]);
    expect(loadSave().mastered).toEqual([]);
  });
});
