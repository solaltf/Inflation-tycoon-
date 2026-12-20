// Briques communes aux niveaux : séries consécutives (streaks), alertes génériques, vue de Phillips standard.

import { aggregateSlope } from '../core';
import { GLOBAL } from '../params/global';
import { sampleShortRun } from '../signals';
import type { GameState, GeerolfView, PhillipsMode, PhillipsView } from '../types';
import type { AlertCandidate } from './types';
import { clamp } from '../math';

/** Met à jour une série de mois consécutifs vérifiant `cond` et renvoie sa longueur. */
export function streak(s: GameState, key: string, cond: boolean): number {
  const v = cond ? (s.acc.streaks[key] ?? 0) + 1 : 0;
  s.acc.streaks[key] = v;
  return v;
}

/** Mois simulé le plus récent (index t). */
export const lastT = (s: GameState): number => s.t - 1;

/** Le dernier mois simulé est-il au moins (année, mois) ? */
export const reached = (s: GameState, year: number, month: number): boolean => {
  const rec = s.history[s.history.length - 1];
  return rec !== undefined && rec.year * 12 + rec.month >= year * 12 + month;
};

/** Politique qui « penche » contre l'écart d'inflation : +1 = taux réel ex ante restrictif quand π > cible. */
export function leanAgainstInflation(pi: number, target: number, rE: number, rStar: number, scale: number): number {
  if (pi > target) return clamp((rE - rStar) / scale, -1, 1);
  return clamp((rStar - rE) / scale, -1, 1);
}

export function genericAlerts(s: GameState, o: { piHigh?: number; uHigh?: number; debtHigh?: number }): AlertCandidate[] {
  const m = s.macro;
  const out: AlertCandidate[] = [];
  if (m.pop < 20) out.push({ code: 'pop_basse', severity: 'critical', label: 'Grève menace' });
  else if (m.pop < 35) out.push({ code: 'pop_faible', severity: 'warning', label: 'Colère sociale' });
  if (o.piHigh !== undefined && m.pi12 > o.piHigh) out.push({ code: 'inflation', severity: 'critical', label: 'Inflation hors contrôle' });
  if (m.S > 50) out.push({ code: 'penurie', severity: 'critical', label: 'Pénurie rouge' });
  else if (m.S > 25) out.push({ code: 'penurie_legere', severity: 'warning', label: 'Étals vides' });
  if (o.uHigh !== undefined && m.u > o.uHigh) out.push({ code: 'chomage', severity: 'warning', label: 'Chômage en hausse' });
  if (o.debtHigh !== undefined && m.debt > o.debtHigh) out.push({ code: 'dette', severity: 'warning', label: 'Dette lourde' });
  return out;
}

export function standardPhillipsView(
  s: GameState,
  slope: number,
  mode: PhillipsMode,
  geerolf: PhillipsView['geerolf'] = null,
  nawru: number | null = null,
): Omit<PhillipsView, 'player'> {
  const m = s.macro;
  const uStar = m.uStar;
  const lucas = mode === 'lucas';
  return {
    available: true,
    mode,
    // En mode Lucas, la courbe pertinente est verticale même à court terme : on renvoie une pente « infinie » bornée.
    shortRun: lucas
      ? [
          { u: uStar, pi: m.piE - 0.05 },
          { u: uStar, pi: m.piE + 0.05 },
        ]
      : sampleShortRun(m.piE, slope, uStar, m.s, Math.max(0, uStar - 0.04), uStar + 0.06),
    slope: lucas ? 1e6 : slope,
    longRunU: uStar,
    nairu: uStar,
    nawru,
    geerolf,
  };
}

/**
 * Aucun blocage en cours et rattrapage quasi purgé : une victoire « inflation » ne peut pas reposer sur
 * des prix gelés (E11 : le rattrapage se libère à la levée).
 */
export function pricesFree(s: GameState, maxBacklog = 0.005): boolean {
  const frozen = (s.levers['priceFreeze'] ?? 0) === 1 || s.cards.active.some((c) => c.id === 'C2' || c.id === 'C11');
  return !frozen && s.freezeBacklog < maxBacklog;
}

/**
 * Décomposition de Geerolf (2021 ✅) : non-échangeables = Phillips vérifiée (pente α) ; échangeables = aplatie par
 * le marché mondial, pente α·(1 − κ_T) ; courbe agrégée = pente α·(ω_N + ω_T·(1 − κ_T)).
 */
export function geerolfView(s: GameState, alpha: number, flexible: boolean): GeerolfView {
  const m = s.macro;
  const kappaT = flexible ? GLOBAL.kappaTFlex : GLOBAL.kappaTFixed;
  const slopeAgg = aggregateSlope(alpha, GLOBAL.omegaT, kappaT);
  const slopeN = alpha;
  const slopeT = alpha * (1 - kappaT);
  const lo = Math.max(0, m.uStar - 0.04);
  const hi = m.uStar + 0.06;
  return {
    regime: flexible ? 'flexible' : 'fixe',
    kappaT,
    aggregateSlope: slopeAgg,
    slopeNonTradables: slopeN,
    slopeTradables: slopeT,
    curves: {
      aggregate: sampleShortRun(m.piE, slopeAgg, m.uStar, m.s, lo, hi),
      nonTradables: sampleShortRun(m.piE, slopeN, m.uStar, m.s, lo, hi),
      tradables: sampleShortRun(m.piE, slopeT, m.uStar, m.s, lo, hi),
    },
  };
}
