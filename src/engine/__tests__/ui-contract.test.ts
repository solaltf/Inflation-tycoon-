// Contrat moteur ↔ interface (étape 3) : objectif de rebirth lisible, levier « fatal », décomposition de Geerolf.

import { describe, expect, it } from 'vitest';
import { createGame, simulate } from '../game';
import { getLevel, LEVEL_ORDER } from '../levels/index';
import { objectiveOf } from '../objective';
import { advance, applyAction } from '../step';
import type { LevelId } from '../types';
import { inaction } from './strategies/helpers';
import { STRATEGIES } from './strategies/index';

const COURSE: Record<LevelId, string> = {
  rome: 'romeCourse',
  germany: 'germanyCourse',
  france1945: 'france1945Course',
  uk: 'ukCourse',
  us: 'usCourse',
  france1983: 'france1983Course',
  japan: 'japanCourse',
  eurozone: 'eurozoneCourse',
};

describe.each(LEVEL_ORDER)('objectif de rebirth — %s', (id) => {
  it('état initial : conditions finies, avancement dans [0 ; 1[', () => {
    const o = objectiveOf(createGame(id));
    expect(o.checks.length).toBeGreaterThanOrEqual(3);
    expect(o.progress).toBeGreaterThanOrEqual(0);
    expect(o.progress).toBeLessThan(1);
    for (const c of o.checks) {
      expect(Number.isFinite(c.value)).toBe(true);
      expect(Number.isFinite(c.target)).toBe(true);
      expect(c.progress).toBeGreaterThanOrEqual(0);
      expect(c.progress).toBeLessThanOrEqual(1);
      expect(c.label.split(' ').length).toBeLessThanOrEqual(3);
    }
  });

  it('victoire (stratégie du cours) ⇒ toutes les conditions remplies, jauge pleine', () => {
    const { final } = simulate(id, STRATEGIES[id][COURSE[id]]!);
    expect(final.outcome.status).toBe('victory');
    const o = objectiveOf(final);
    expect(o.checks.every((c) => c.ok)).toBe(true);
    expect(o.progress).toBe(1);
    if (o.hold) expect(o.hold.have).toBe(o.hold.need);
  });

  it('défaite par inaction ⇒ jauge non pleine', () => {
    const { final } = simulate(id, inaction);
    expect(objectiveOf(final).progress).toBeLessThan(1);
  });
});

describe('levier fatal (garde-fou tactile)', () => {
  it('seule la dévaluation externe (France 1983, SME) est marquée fatale — et elle l’est vraiment', () => {
    const fatal = LEVEL_ORDER.flatMap((id) => getLevel(id).levers.filter((l) => l.fatal).map((l) => `${id}.${l.id}`));
    expect(fatal).toEqual(['france1983.devaluation']);
    let s = createGame('france1983');
    s = advance(applyAction(s, { type: 'trigger', lever: 'devaluation' }));
    expect(s.outcome.status).toBe('defeat');
    expect(s.outcome.failureCause).toBe('sortie_du_sme');
  });
});

describe('Geerolf : courbes décomposées (échangeables / non-échangeables)', () => {
  it('France 1983 : non-échangeables = pente α ; échangeables plus plate ; agrégée entre les deux', () => {
    const v = createGame('france1983').phillipsView.geerolf;
    expect(v).not.toBeNull();
    expect(v!.slopeNonTradables).toBeGreaterThan(v!.aggregateSlope);
    expect(v!.aggregateSlope).toBeGreaterThan(v!.slopeTradables);
    expect(v!.curves.aggregate.length).toBeGreaterThan(2);
    expect(v!.curves.tradables.length).toBe(v!.curves.nonTradables.length);
  });

  it('la bascule flexible aplatit la courbe agrégée (κ_T ↑) et ne change que la vue', () => {
    const fixe = createGame('france1983');
    const flex = advance(applyAction(fixe, { type: 'setLever', lever: 'geerolfView', value: 1 }));
    const flex0 = flex.phillipsView.geerolf!;
    expect(flex0.regime).toBe('flexible');
    expect(flex0.aggregateSlope).toBeLessThan(advance(fixe).phillipsView.geerolf!.aggregateSlope);
    expect(flex0.slopeNonTradables).toBeCloseTo(advance(fixe).phillipsView.geerolf!.slopeNonTradables);
  });

  it('Royaume-Uni : régime fixe (Bretton Woods), décomposition disponible', () => {
    const v = createGame('uk').phillipsView.geerolf;
    expect(v?.regime).toBe('fixe');
    expect(v?.curves.nonTradables.length).toBeGreaterThan(2);
  });
});
