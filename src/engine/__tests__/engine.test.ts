// Tests unitaires du moteur : équations (E1-E17), conventions (rᵉ / r, Geerolf), retards, leviers, cartes, quiz.

import { describe, expect, it } from 'vitest';
import {
  adaptiveExpectation,
  aggregateSlope,
  debtStep,
  inflationaryGap,
  liquidityPass,
  nominalDepreciation,
  okun,
  phillips,
  quantityTheory,
  rateChannel,
  realExchangeStep,
  realRate,
  realRateExAnte,
  realRateExPost,
  sacrificeRatio,
  tradablesInflation,
  aggregateInflation,
} from '../core';
import { EngineError } from '../errors';
import { createGame, simulate } from '../game';
import { lambdaMonthly, GLOBAL } from '../params/global';
import { toAnnual, toMonthly } from '../math';
import { advance, applyAction, step } from '../step';
import type { Action, CardId, GameState } from '../types';

const code = (f: () => unknown): string => {
  try {
    f();
  } catch (e) {
    if (e instanceof EngineError) return e.code;
    throw e;
  }
  return 'NO_ERROR';
};

const advanceN = (s: GameState, n: number, actions: Action[] = []): GameState => {
  let x = step(s, actions);
  for (let k = 1; k < n; k++) x = advance(x);
  return x;
};

describe('équations', () => {
  it('E1 : λ trimestriel 0,25 converti au mois', () => {
    const lm = lambdaMonthly(0.25);
    expect(1 - Math.pow(1 - lm, 3)).toBeCloseTo(0.25, 10);
    expect(adaptiveExpectation(0.02, 0.1, 1)).toBeCloseTo(0.1);
  });

  it('E2 / E3 : Phillips augmentée et Okun', () => {
    expect(phillips(0.03, 0.5, 0.05, 0.05, 0)).toBeCloseTo(0.03);
    expect(phillips(0.03, 0.5, 0.07, 0.05, 0)).toBeCloseTo(0.02);
    expect(okun(0.06, 0.6, 0.01)).toBeCloseTo(0.054);
  });

  it('rᵉ (ex ante, demande) ≠ r (ex post, dette)', () => {
    // Même taux nominal : rᵉ dépend de πᵉ, r de π réalisée.
    expect(realRateExAnte(0.1, 0.05)).toBeCloseTo(1.1 / 1.05 - 1);
    expect(realRateExPost(0.1, 0.12)).toBeCloseTo(1.1 / 1.12 - 1);
    // La dette ne dépend pas de πᵉ : seule π réalisée l'érode.
    const d1 = debtStep(1, 0.08, 0.1, 0.02, 0);
    const d2 = debtStep(1, 0.08, 0.02, 0.02, 0);
    expect(d1).toBeLessThan(d2);
    expect(debtStep(1, 0, 0, 0, 0.12)).toBeCloseTo(1.01);
  });

  it('E8 : trappe à liquidité — la relance ne passe plus, le taux réel trop haut pèse toujours', () => {
    expect(liquidityPass(0, GLOBAL.iFloor, GLOBAL.iTrap)).toBe(0);
    expect(liquidityPass(0.05, GLOBAL.iFloor, GLOBAL.iTrap)).toBe(1);
    expect(rateChannel(-0.03, 0.01, 0, 1)).toBeCloseTo(0); // relance bloquée
    expect(rateChannel(0.03, 0.01, 0, 1)).toBeCloseTo(-0.02); // déflation anticipée : rᵉ monte malgré i = 0
  });

  it('E9 : M·V = P·T — doubler M double P à V et T constants (Hume)', () => {
    expect(Math.exp(quantityTheory(Math.log(2), 0, 0))).toBeCloseTo(2);
  });

  it('E10 : écart de Keynes 650/3 250 = 20 %', () => {
    expect(inflationaryGap(3900, 3250)).toBeCloseTo(0.2);
    const s = createGame('france1945');
    expect(s.ext['O']).toBe(3250);
    expect(s.ext['D']).toBe(3900);
    expect(s.ext['gapAbs']).toBe(650);
  });

  it('E14 : change réel q = e·P*/P (Geerolf) — fixe vs flexible, pente agrégée', () => {
    const pi = 0.06;
    const piStar = 0.03;
    const qFixed = realExchangeStep(1, nominalDepreciation('fixe', 0.4, pi, piStar), piStar, pi);
    const qFlex = realExchangeStep(1, nominalDepreciation('flexible', 0.4, pi, piStar), piStar, pi);
    expect(qFixed).toBeLessThan(1); // appréciation réelle = perte de compétitivité-prix
    expect(qFlex).toBeLessThan(1);
    expect(qFlex).toBeGreaterThan(qFixed);
    expect(aggregateSlope(1, 0.35, 0.7)).toBeLessThan(aggregateSlope(1, 0.35, 0.2));
    expect(aggregateInflation(0.04, tradablesInflation(0.04, 0, 0.02, 0), 0.35)).toBeCloseTo(0.04);
  });

  it('E17 : ratio de sacrifice indéfini si la désinflation est trop faible', () => {
    expect(sacrificeRatio(10, 0.4)).toBeNull();
    expect(sacrificeRatio(12.5, 11)).toBeCloseTo(1.136, 3);
  });

  it('cas limites : i = 0, π = −100 %, conversions', () => {
    expect(Number.isFinite(realRate(0, -1))).toBe(true);
    expect(Number.isFinite(toMonthly(-1))).toBe(true);
    expect(toAnnual(toMonthly(0.12))).toBeCloseTo(0.12, 10);
  });
});

describe('retards et anticipations', () => {
  it('le canal du taux réel agit avec un retard de L mois (États-Unis : L = 9)', () => {
    const base = simulate('us', () => []).final;
    const hike = simulate('us', (s) => (s.t === 0 ? [{ type: 'setLever', lever: 'policyRate', value: 0.2 }] : [])).final;
    // Avant L : seul le canal de la crédibilité (πᵉ) joue, effet négligeable sur u.
    for (let k = 0; k < 9; k++) expect(Math.abs(hike.history[k]!.u - base.history[k]!.u)).toBeLessThan(1e-4);
    // Après L : le taux réel ex ante pèse sur la demande ⇒ u ↑.
    expect(hike.history[12]!.u - base.history[12]!.u).toBeGreaterThan(1e-3);
  });

  it('rompre la règle (Kydland & Prescott) coûte de la crédibilité', () => {
    let s = createGame('us');
    s = applyAction(s, { type: 'setLever', lever: 'rule', value: 1 });
    const c0 = s.macro.C;
    s = applyAction(s, { type: 'setLever', lever: 'policyRate', value: 0.15 });
    expect(s.macro.C).toBeLessThan(c0);
    expect(s.eventsQueue.some((e) => e.code === 'rule_broken')).toBe(true);
  });
});

describe('leviers', () => {
  it('levier verrouillé (Rome, Structurel) ⇒ LOCKED_LEVER', () => {
    expect(code(() => applyAction(createGame('rome'), { type: 'setLever', lever: 'structurel', value: 1 }))).toBe('LOCKED_LEVER');
  });

  it('réforme de Constantin indisponible avant 306', () => {
    expect(code(() => applyAction(createGame('rome'), { type: 'trigger', lever: 'reform' }))).toBe('LEVER_NOT_YET_AVAILABLE');
  });

  it('levier inconnu / mauvais type', () => {
    const s = createGame('germany');
    expect(code(() => applyAction(s, { type: 'setLever', lever: 'nope', value: 1 }))).toBe('UNKNOWN_LEVER');
    expect(code(() => applyAction(s, { type: 'setLever', lever: 'rentenmark', value: 1 }))).toBe('LEVER_KIND_MISMATCH');
    expect(code(() => applyAction(s, { type: 'trigger', lever: 'austerity' }))).toBe('LEVER_KIND_MISMATCH');
  });

  it('Reichsmark-or : précondition (Rentenmark + Dawes + prix stables)', () => {
    expect(code(() => applyAction(createGame('germany'), { type: 'trigger', lever: 'reichsmark' }))).toBe('PRECONDITION_FAILED');
  });

  it('Rentenmark sur budget non assaini : rejeté, non consommé, crédibilité ↓', () => {
    const s0 = createGame('germany');
    const s1 = applyAction(s0, { type: 'trigger', lever: 'rentenmark' });
    expect(s1.flags['rentenmark'] ?? 0).toBe(0);
    expect(s1.macro.C).toBeLessThan(s0.macro.C);
    expect(code(() => applyAction(s1, { type: 'trigger', lever: 'rentenmark' }))).toBe('NO_ERROR');
  });

  it('levier ponctuel utilisable une seule fois (Dawes)', () => {
    let s = createGame('germany');
    s = advanceN(s, 24, [
      { type: 'setLever', lever: 'austerity', value: 0.5 },
      { type: 'setLever', lever: 'monetization', value: 0.7 },
    ]);
    expect(s.outcome.status).toBe('playing');
    s = applyAction(s, { type: 'trigger', lever: 'dawes' });
    expect(code(() => applyAction(s, { type: 'trigger', lever: 'dawes' }))).toBe('ONESHOT_ALREADY_USED');
  });

  it('les curseurs sont bornés', () => {
    const s = applyAction(createGame('us'), { type: 'setLever', lever: 'policyRate', value: 9 });
    expect(s.levers['policyRate']).toBe(0.22);
  });

  it('l’état d’entrée n’est jamais muté (fonctions pures)', () => {
    const s = createGame('us');
    const before = JSON.stringify(s);
    advance(applyAction(s, { type: 'setLever', lever: 'policyRate', value: 0.2 }));
    expect(JSON.stringify(s)).toBe(before);
  });
});

describe('cartes', () => {
  const withHand = (hand: CardId[]): GameState => {
    const s = createGame('france1945');
    return { ...s, cards: { ...s.cards, hand: [...hand] } };
  };

  it('carte hors niveau / absente de la main', () => {
    expect(code(() => applyAction(withHand([]), { type: 'playCard', card: 'C1' }))).toBe('CARD_NOT_IN_POOL');
    expect(code(() => applyAction(withHand([]), { type: 'playCard', card: 'C2' }))).toBe('CARD_NOT_IN_HAND');
  });

  it('emplacements limités (France 1945 : 2)', () => {
    let s = withHand(['C2', 'C6', 'C2']);
    s = applyAction(s, { type: 'playCard', card: 'C2' });
    s = applyAction(s, { type: 'playCard', card: 'C6' });
    expect(code(() => applyAction(s, { type: 'playCard', card: 'C2' }))).toBe('CARD_SLOTS_FULL');
  });

  it('C2 (édit du maximum) : prix gelés ⇒ pénurie, puis recharge à l’expiration', () => {
    let s = applyAction(withHand(['C2', 'C2']), { type: 'playCard', card: 'C2' });
    s = advanceN(s, 3);
    expect(s.macro.S).toBeGreaterThan(0);
    expect(s.cards.active.length).toBe(0);
    expect(s.cards.cooldown['C2']).toBeGreaterThan(0);
    expect(code(() => applyAction(s, { type: 'playCard', card: 'C2' }))).toBe('CARD_COOLDOWN');
  });
});

describe('quiz « Conseil de crise » et alertes', () => {
  it('un quiz tous les 6 mois ; une bonne réponse fait piocher une carte', () => {
    let s = createGame('rome');
    let found = false;
    for (let k = 0; k < 6; k++) {
      s = advance(s);
      if (s.quizTrigger) {
        found = true;
        break;
      }
    }
    expect(found).toBe(true);
    const hand = s.cards.hand.length;
    s = applyAction(s, { type: 'answerQuiz', correct: true });
    expect(s.cards.hand.length).toBe(hand + 1);
    expect(s.quizTrigger).toBeNull();
    expect(code(() => applyAction(s, { type: 'answerQuiz', correct: true }))).toBe('NO_QUIZ_PENDING');
  });

  it('main plafonnée à 3 cartes', () => {
    let s = createGame('rome');
    for (let k = 0; k < 40 && s.outcome.status === 'playing'; k++) {
      s = advance(s);
      if (s.quizTrigger) s = applyAction(s, { type: 'answerQuiz', correct: true });
    }
    expect(s.cards.hand.length).toBeLessThanOrEqual(GLOBAL.maxHand);
  });

  it('jamais plus de 2 alertes affichées', () => {
    const { final } = simulate('germany', () => []);
    expect(final.alerts.length).toBeLessThanOrEqual(GLOBAL.maxAlerts);
  });

  it('issue : écran de rebirth (score nul en cas de défaite)', () => {
    const { final } = simulate('rome', () => []);
    expect(final.outcome.status).toBe('defeat');
    expect(final.outcome.rebirth?.score).toBe(0);
    expect(final.outcome.snapshot).not.toBeNull();
  });
});
