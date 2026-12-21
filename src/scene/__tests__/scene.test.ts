// Scène 3D : tests des parties pures (Node, sans WebGL) — mapping indicateurs → effets, thèmes, ville déterministe.

import { describe, expect, it } from 'vitest';
import { advance, applyAction, createGame, LEVEL_ORDER } from '../../engine';
import type { GameState, LevelId } from '../../engine';
import { buildCity, emptyOut } from '../city';
import { CUE, sceneCuesOf } from '../mappings';
import { THEMES, themeFor } from '../themes/index';

function run(level: LevelId, months: number, levers: Record<string, number> = {}, stop?: (s: GameState) => boolean): GameState {
  let s = createGame(level);
  for (const [k, v] of Object.entries(levers)) s = applyAction(s, { type: 'setLever', lever: k, value: v });
  for (let m = 0; m < months && s.outcome.status === 'playing'; m++) {
    if (s.quizTrigger) s = applyAction(s, { type: 'answerQuiz', correct: true });
    s = advance(s);
    if (stop?.(s)) break;
  }
  return s;
}

describe('mapping indicateurs → effets (lecture seule)', () => {
  it.each(LEVEL_ORDER)('%s : indices finis, badge prix non vide, état du moteur intact', (id) => {
    const s = run(id, 6);
    const before = JSON.stringify(s);
    const c = sceneCuesOf(s);
    expect(JSON.stringify(s)).toBe(before);
    expect(Number.isFinite(c.heat)).toBe(true);
    expect(c.heat).toBeGreaterThanOrEqual(0);
    expect(c.heat).toBeLessThanOrEqual(1);
    expect(c.price.length).toBeGreaterThan(0);
    expect(c.price).not.toMatch(/NaN|Infinity/);
  });

  it('Rome : l’édit du maximum affiche le panneau ; pas de spirale prix-salaires', () => {
    const s = run('rome', 3, { priceFreeze: 1 });
    const c = sceneCuesOf(s);
    expect(c.edict).toBe(true);
    expect(c.wageClaims).toBe(false);
    expect(c.spiral).toBe(0);
    expect(sceneCuesOf(run('rome', 3)).edict).toBe(false);
  });

  it('N4 : les tracteurs bloquent la rue dès l’événement, puis repartent', () => {
    const s = run('us', 24, { policyRate: 0.2 }, (x) => x.eventsQueue.some((e) => e.code === 'tracteurs'));
    expect(s.eventsQueue.some((e) => e.code === 'tracteurs')).toBe(true);
    expect(sceneCuesOf(s).tractors).toBe(true);
    let later = s;
    for (let m = 0; m < CUE.tractorStay + 1; m++) {
      if (later.quizTrigger) later = applyAction(later, { type: 'answerQuiz', correct: true });
      later = applyAction(later, { type: 'setLever', lever: 'policyRate', value: 0.08 });
      later = advance(later);
    }
    expect(sceneCuesOf(later).tractors).toBe(false);
    expect(sceneCuesOf(createGame('us')).tractors).toBe(false);
  });

  it('Allemagne : « la monnaie brûle les doigts » suit la vitesse de circulation', () => {
    const s0 = createGame('germany');
    expect(sceneCuesOf(s0).burning).toBe(s0.visualSignals.velocitySpeed >= CUE.burning);
    const s = run('germany', 30);
    expect(sceneCuesOf(s).burning).toBe(s.visualSignals.velocitySpeed >= CUE.burning);
  });
});

describe('thèmes et ville procédurale', () => {
  it('chaque niveau a un thème (3 complets à l’étape 4A)', () => {
    for (const id of LEVEL_ORDER) expect(themeFor(id)).toBeDefined();
    expect(Object.keys(THEMES).sort()).toEqual(['germany', 'rome', 'us']);
  });

  it.each(Object.values(THEMES).map((t) => [t.id, t] as const))('%s : ville dense, déterministe, points d’intérêt présents', (_id, theme) => {
    const a = buildCity(theme, emptyOut());
    const b = buildCity(theme, emptyOut());
    const n = a.geometry.attributes['position']?.count ?? 0;
    expect(n).toBeGreaterThan(20000);
    expect(b.geometry.attributes['position']?.count).toBe(n);
    for (const k of ['market', 'bank', 'factory', 'crane']) expect(a.out.anchors[k]).toBeDefined();
    expect(a.out.chimneys.length).toBeGreaterThanOrEqual(2);
    expect(a.out.goods.length).toBe(18);
    expect(a.out.cranes.length).toBe(1);
    const pos = a.geometry.attributes['position']?.array ?? [];
    let finite = true;
    for (let i = 0; i < pos.length; i++) if (!Number.isFinite(pos[i] as number)) finite = false;
    expect(finite).toBe(true);
    a.geometry.dispose();
    b.geometry.dispose();
  });
});
