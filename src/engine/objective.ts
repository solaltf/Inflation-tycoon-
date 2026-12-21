// Objectif de rebirth du niveau actif, sous forme lisible par l'interface (jauge + conditions).
// Lecture seule : reprend les conditions de `evaluate` de chaque niveau (mêmes paramètres ⚙️), sans les modifier.

import { clamp01 } from './math';
import { EUROZONE } from './params/eurozone';
import { FRANCE1945 } from './params/france1945';
import { FRANCE1983 } from './params/france1983';
import { GERMANY } from './params/germany';
import { JAPAN } from './params/japan';
import { ROME } from './params/rome';
import { UK } from './params/uk';
import { US } from './params/us';
import { pricesFree, reached } from './levels/common';
import { spiralIndex } from './levels/uk';
import type { GameState, ObjectiveCheck, ObjectiveView } from './types';

type Spec = Omit<ObjectiveCheck, 'ok' | 'progress'> & { from?: number };

function build(s: GameState, title: string, specs: Spec[], hold: { key: string; need: number } | null): ObjectiveView {
  const checks: ObjectiveCheck[] = specs.map((c) => {
    const { from, ...rest } = c;
    let ok: boolean;
    let progress: number;
    if (c.dir === 'flag') {
      ok = c.value >= 1;
      progress = ok ? 1 : 0;
    } else if (c.dir === 'band') {
      const lo = c.target;
      const hi = c.target2 ?? c.target;
      ok = c.value >= lo && c.value <= hi;
      const dist = (v: number): number => (v < lo ? lo - v : v > hi ? v - hi : 0);
      const d0 = from === undefined ? Math.max(dist(c.value), 1e-9) : Math.max(dist(from), 1e-9);
      progress = ok ? 1 : clamp01(1 - dist(c.value) / d0);
    } else {
      ok = c.dir === 'min' ? c.value >= c.target : c.value <= c.target;
      const start = from ?? 0;
      progress = ok ? 1 : start === c.target ? 0 : clamp01((c.value - start) / (c.target - start));
    }
    return { ...rest, ok, progress };
  });
  const mean = checks.length ? checks.reduce((a, c) => a + c.progress, 0) / checks.length : 0;
  const holdView = hold ? { have: Math.min(s.acc.streaks[hold.key] ?? 0, hold.need), need: hold.need } : null;
  const progress = holdView ? 0.85 * mean + 0.15 * clamp01(holdView.have / holdView.need) : mean;
  return { title, checks, hold: holdView, progress: checks.every((c) => c.ok) && (!holdView || holdView.have >= holdView.need) ? 1 : Math.min(progress, 0.99) };
}

const flag = (id: string, label: string, ok: boolean): Spec => ({ id, label, value: ok ? 1 : 0, target: 1, unit: 'flag', dir: 'flag' });
const free = (s: GameState): Spec => flag('prix', 'Prix libres', pricesFree(s));

/** Objectif de rebirth du niveau en cours de partie. */
export function objectiveOf(s: GameState): ObjectiveView {
  const m = s.macro;
  const b = s.base;
  switch (s.level) {
    case 'rome':
      return build(
        s,
        'Confiance rétablie',
        [
          flag('reforme', 'Réforme', (s.flags['reform'] ?? 0) === 1),
          { id: 'conf', label: 'Confiance', value: s.ext['conf'] ?? 0, target: ROME.winConf, unit: 'pt', dir: 'min', from: b.ext['conf'] ?? 0 },
          { id: 'penurie', label: 'Pénurie', value: m.S, target: ROME.winS, unit: 'pt', dir: 'max', from: Math.max(b.S, 50) },
          free(s),
        ],
        null,
      );
    case 'germany':
      return build(
        s,
        'Ancrer le mark',
        [
          flag('reichsmark', 'Reichsmark-or', (s.flags['reichsmark'] ?? 0) === 1),
          { id: 'piM', label: 'Inflation mensuelle', value: m.piM, target: GERMANY.stablePiM, unit: 'pct', dir: 'max', from: b.piM },
          { id: 'pop', label: 'Popularité', value: m.pop, target: GERMANY.winPop, unit: 'pt', dir: 'min', from: 0 },
          free(s),
        ],
        { key: 'stable', need: GERMANY.winMonths },
      );
    case 'france1945':
      return build(
        s,
        'Résorber l’écart',
        [
          { id: 'ecart', label: 'Écart / offre', value: s.ext['gapRatio'] ?? 0, target: FRANCE1945.winGapShare, unit: 'pct', dir: 'max', from: b.ext['gapRatio'] ?? 0 },
          { id: 'pi', label: 'Inflation', value: m.pi12, target: FRANCE1945.winPi, unit: 'pct', dir: 'max', from: FRANCE1945.winPi * 3 },
          { id: 'pop', label: 'Popularité', value: m.pop, target: FRANCE1945.winPop, unit: 'pt', dir: 'min', from: 0 },
          free(s),
        ],
        { key: 'objectif', need: FRANCE1945.winMonths },
      );
    case 'uk':
      return build(
        s,
        'Arbitrage tenu',
        [
          { id: 'u', label: 'Chômage', value: m.u, target: UK.winU, unit: 'pct', dir: 'max', from: b.u },
          { id: 'pi', label: 'Inflation', value: m.pi12, target: UK.winPi, unit: 'pct', dir: 'max', from: UK.winPi * 2 },
          flag('spirale', 'Pas de spirale', spiralIndex(s) < 1),
          free(s),
        ],
        { key: 'win', need: UK.winMonths },
      );
    case 'us':
      return build(
        s,
        'Casser πᵉ',
        [
          { id: 'pi', label: 'Inflation', value: m.pi12, target: US.winPi, unit: 'pct', dir: 'max', from: b.pi12 },
          { id: 'pop', label: 'Popularité', value: m.pop, target: US.winPop, unit: 'pt', dir: 'min', from: 0 },
          free(s),
        ],
        { key: 'win', need: US.winStreak },
      );
    case 'france1983':
      return build(
        s,
        'Désinflation compétitive',
        [
          { id: 'B', label: 'Solde commercial', value: s.ext['B'] ?? 0, target: FRANCE1983.winB, unit: 'mds', dir: 'min', from: b.ext['B'] ?? FRANCE1983.B0 },
          { id: 'pi', label: 'Inflation', value: m.pi12, target: FRANCE1983.winPi, unit: 'pct', dir: 'max', from: b.pi12 },
          { id: 'u', label: 'Chômage', value: m.u, target: FRANCE1983.winU, unit: 'pct', dir: 'max', from: FRANCE1983.winU * 1.5 },
          free(s),
        ],
        { key: 'win', need: FRANCE1983.winStreak },
      );
    case 'japan':
      return build(
        s,
        'Sortir de la trappe',
        [
          flag('fenetre', 'Fenêtre ouverte', reached(s, JAPAN.winFrom.year, JAPAN.winFrom.month)),
          { id: 'pi', label: 'Inflation', value: m.pi12, target: JAPAN.winPi, unit: 'pct', dir: 'min', from: Math.min(m.pi12, -0.01) },
          flag('piE', 'πᵉ positive', m.piE > 0),
          flag('credit', 'Crédit en hausse', (s.ext['credit'] ?? 0) > 0),
          { id: 'debt', label: 'Dette / PIB', value: m.debt, target: JAPAN.winDebtMax, unit: 'pct', dir: 'max', from: JAPAN.loseDebt },
        ],
        { key: 'win', need: JAPAN.winMonths },
      );
    case 'eurozone':
      return build(
        s,
        'Cible tenue',
        [
          flag('fenetre', 'Fenêtre ouverte', reached(s, EUROZONE.winFrom.year, EUROZONE.winFrom.month)),
          { id: 'core', label: 'Sous-jacente', value: m.piCore, target: EUROZONE.winCoreLow, target2: EUROZONE.winCoreHigh, unit: 'pct', dir: 'band', from: b.piCore },
          { id: 'gap', label: 'Écart de production', value: m.gap, target: EUROZONE.winGap, unit: 'pct', dir: 'min', from: EUROZONE.loseGap },
          { id: 'spread', label: 'Spread', value: (s.ext['spread'] ?? 0) * 10000, target: EUROZONE.winSpread * 10000, unit: 'pb', dir: 'max', from: EUROZONE.loseSpread * 10000 },
          { id: 'pop', label: 'Popularité', value: m.pop, target: EUROZONE.winPop, unit: 'pt', dir: 'min', from: 0 },
        ],
        { key: 'win', need: EUROZONE.winMonths },
      );
  }
}
