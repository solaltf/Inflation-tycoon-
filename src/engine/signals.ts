// Signaux visuels (0..1) pour la scène 3D et vue de Phillips pour le panneau SVG.
// La scène ne fait qu'observer ces valeurs : aucun calcul économique côté src/scene/.

import { clamp01 } from './math';
import type { LevelDef } from './levels/types';
import type { GameState, PhillipsPoint, PhillipsView, VisualSignals } from './types';

export function defaultSignals(s: GameState): VisualSignals {
  const m = s.macro;
  return {
    factorySmoke: clamp01(0.5 + m.gap * 8),
    protestLevel: clamp01(Math.pow(1 - m.pop / 100, 1.5) + (m.pop < 20 ? 0.2 : 0)),
    shortageLevel: clamp01(m.S / 100),
    frostLevel: clamp01(-m.pi12 / 0.03),
    marczewskiLoopIntensity: clamp01(Math.max(0, m.pi - m.piE) / 0.05 + Math.max(0, m.pi) / 0.3),
    velocitySpeed: clamp01(0.3 + Math.max(0, m.pi) / 0.25),
    constructionActivity: clamp01(0.5 + m.gap * 6 - (m.rE - 0.02) * 4),
  };
}

export function computeSignals(s: GameState, level: LevelDef): VisualSignals {
  const base = defaultSignals(s);
  const over = level.signals(s);
  const out = { ...base, ...over } as VisualSignals;
  for (const k of Object.keys(out) as (keyof VisualSignals)[]) out[k] = clamp01(Number.isFinite(out[k]) ? out[k] : 0);
  return out;
}

/** Échantillonne une droite de Phillips de court terme π(u) = πᵉ − pente·(u − u*) + s. */
export function sampleShortRun(piE: number, slope: number, uStar: number, s: number, uMin: number, uMax: number): PhillipsPoint[] {
  const pts: PhillipsPoint[] = [];
  const n = 9;
  for (let k = 0; k < n; k++) {
    const u = uMin + ((uMax - uMin) * k) / (n - 1);
    pts.push({ u, pi: piE - slope * (u - uStar) + s });
  }
  return pts;
}

export function computePhillipsView(s: GameState, level: LevelDef): PhillipsView {
  const player = { u: s.macro.u, pi: s.macro.pi12 };
  const v = level.phillips(s);
  if (!v) {
    return {
      available: false,
      mode: 'none',
      player,
      shortRun: [],
      slope: 0,
      longRunU: s.macro.uStar,
      nairu: s.macro.uStar,
      nawru: null,
      geerolf: null,
    };
  }
  return { ...v, player };
}
