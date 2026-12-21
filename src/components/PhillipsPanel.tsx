// Courbe de Phillips SVG temps réel : point joueur animé, courbe de court terme (se déplace avec πᵉ), NAIRU/NAWRU,
// verticale de long terme, mode Lucas, bascule Geerolf (changes fixes/flexibles ; échangeables/non échangeables).

import { useState } from 'react';
import type { GameState } from '../engine';
import { nf, pct } from '../game/format';
import { useTweenArray } from '../game/hooks';
import type { LevelMeta } from '../game/levelMeta';
import type { Msg } from '../game/useGame';
import { Icon } from './Icon';
import { Tip } from './Tip';
import { line, scale, ticks } from './svg';

const W = 320;
const H = 250;
const M = { l: 38, r: 12, t: 20, b: 30 };

const MODE_BADGE: Record<string, string> = {
  salaires: 'Phillips · 1958',
  friedman: 'Friedman · 1968',
  lucas: 'Lucas · 1972',
  'geerolf-fixe': 'Geerolf · changes fixes',
  'geerolf-flexible': 'Geerolf · changes flexibles',
};

const MODE_TIP: Record<string, string> = {
  salaires: 'Phillips (1958) : relation inverse chômage / salaires nominaux. Lue ici en inflation, corrigée de la productivité.',
  friedman: 'Court terme : arbitrage. Long terme : verticale en u* car πᵉ rattrape π (Phelps, Friedman).',
  lucas: 'Anticipations rationnelles : sans surprise, la courbe est verticale même à court terme.',
  'geerolf-fixe': 'Changes fixes : la courbe de Phillips est vérifiée (Geerolf 2021).',
  'geerolf-flexible': 'Changes flexibles : la courbe s’aplatit pour les biens échangeables (Geerolf 2021).',
};

type Trade = 'agg' | 'N' | 'T';

export function PhillipsPanel({ game, meta, dispatch }: { game: GameState; meta: LevelMeta; dispatch: (m: Msg) => void }) {
  const [trade, setTrade] = useState<Trade>('agg');
  const v = game.phillipsView;
  const lucas = v.mode === 'lucas';
  const geerolf = v.geerolf;
  const flexLever = game.levers['geerolfView'];
  const canSwitchRegime = flexLever !== undefined && !lucas;

  // Courbe affichée (agrégée ou décomposée).
  const curve = !lucas && geerolf && trade === 'N' ? geerolf.curves.nonTradables : !lucas && geerolf && trade === 'T' ? geerolf.curves.tradables : v.shortRun;

  // Domaine : celui du niveau, élargi pour contenir la trajectoire récente.
  const trail = game.history.slice(-36);
  let uLo = Math.min(meta.domain.u[0], v.player.u - 0.01, ...trail.map((r) => r.u - 0.005));
  let uHi = Math.max(meta.domain.u[1], v.player.u + 0.01, ...trail.map((r) => r.u + 0.005));
  let pLo = Math.min(meta.domain.pi[0], v.player.pi - 0.01, ...trail.map((r) => r.pi12 - 0.005));
  let pHi = Math.max(meta.domain.pi[1], v.player.pi + 0.01, ...trail.map((r) => r.pi12 + 0.005));
  uLo = Math.max(0, uLo);
  if (!(uHi > uLo)) uHi = uLo + 0.1;
  if (!(pHi > pLo)) pHi = pLo + 0.1;

  const sx = scale([uLo, uHi], [M.l, W - M.r]);
  const sy = scale([pLo, pHi], [H - M.b, M.t]);

  // Interpolation douce (courbe + point joueur).
  const flat = [v.player.u, v.player.pi, ...curve.flatMap((p) => [p.u, p.pi])];
  const t = useTweenArray(flat, 420);
  const player = { u: t[0] ?? v.player.u, pi: t[1] ?? v.player.pi };
  const pts: { u: number; pi: number }[] = [];
  for (let i = 2; i + 1 < t.length; i += 2) pts.push({ u: t[i] ?? 0, pi: t[i + 1] ?? 0 });

  // La courbe de court terme est tracée entre les bords du graphique (rognée par clipPath).
  const curvePath = line(pts.map((p) => ({ x: sx(p.u), y: sy(p.pi) })));
  const trailPath = line(trail.map((r) => ({ x: sx(r.u), y: sy(r.pi12) })));
  const piEy = sy(game.macro.piE);

  const badge = MODE_BADGE[v.mode] ?? 'Phillips';
  // Marqueur NAIRU : point de la courbe de court terme à l'abscisse u* (interpolation de la courbe affichée).
  let nairuPi: number | null = null;
  for (let k = 0; k + 1 < pts.length; k++) {
    const a = pts[k];
    const b = pts[k + 1];
    if (a && b && (a.u - v.longRunU) * (b.u - v.longRunU) <= 0 && b.u !== a.u) {
      nairuPi = a.pi + ((b.pi - a.pi) * (v.longRunU - a.u)) / (b.u - a.u);
      break;
    }
  }
  const uTicks = ticks(uLo, uHi, 4);
  const pTicks = ticks(pLo, pHi, 4);

  return (
    <div className="phillips card">
      <div className="card-head">
        <Icon name="chart" size={16} /> Courbe de Phillips
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="phillips-svg" role="img" aria-label={`Courbe de Phillips : chômage ${pct(game.macro.u)}, inflation ${pct(game.macro.pi12)}`}>
        <defs>
          <radialGradient id="player-glow">
            <stop offset="0%" stopColor="#ff7a45" stopOpacity="0.75" />
            <stop offset="55%" stopColor="#ffb08a" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#ffd8c4" stopOpacity="0" />
          </radialGradient>
          <clipPath id="plot">
            <rect x={M.l} y={M.t} width={W - M.l - M.r} height={H - M.t - M.b} />
          </clipPath>
        </defs>
        {/* grille et axes */}
        {pTicks.map((p) => (
          <g key={`p${p}`}>
            <line x1={M.l} x2={W - M.r} y1={sy(p)} y2={sy(p)} className={Math.abs(p) < 1e-9 ? 'axis0' : 'grid'} />
            <text x={M.l - 5} y={sy(p) + 3} className="tick" textAnchor="end">
              {nf(p * 100, 0)}
            </text>
          </g>
        ))}
        {uTicks.map((u) => (
          <g key={`u${u}`}>
            <line x1={sx(u)} x2={sx(u)} y1={M.t} y2={H - M.b} className="grid" />
            <text x={sx(u)} y={H - M.b + 13} className="tick" textAnchor="middle">
              {nf(u * 100, 0)}
            </text>
          </g>
        ))}
        <text x={W - M.r} y={H - 4} className="axis-label" textAnchor="end">
          chômage u (%)
        </text>
        <text x={4} y={9} className="axis-label">
          π (%)
        </text>

        <g clipPath="url(#plot)">
          {/* long terme : verticale en u* (NAIRU) ; en UK aussi le NAWRU */}
          <line x1={sx(v.longRunU)} x2={sx(v.longRunU)} y1={M.t} y2={H - M.b} className="longrun" />
          {v.nawru !== null && <line x1={sx(v.nawru)} x2={sx(v.nawru)} y1={M.t} y2={H - M.b} className="nawru" />}
          {/* πᵉ : la courbe de court terme passe par (u*, πᵉ) */}
          {!lucas && v.mode !== 'salaires' && <line x1={M.l} x2={W - M.r} y1={piEy} y2={piEy} className="piE" />}
          {/* trajectoire récente */}
          <path d={trailPath} className="trail" />
          {/* court terme */}
          {lucas ? <line x1={sx(v.longRunU)} x2={sx(v.longRunU)} y1={M.t} y2={H - M.b} className="shortrun lucas" /> : <path d={curvePath} className="shortrun" />}
          {/* joueur */}
          {nairuPi !== null && !lucas && <circle cx={sx(v.longRunU)} cy={sy(nairuPi)} r="5.5" className="nairu-dot" />}
          <circle cx={sx(player.u)} cy={sy(player.pi)} r="22" fill="url(#player-glow)" className="player-glow" />
          <circle cx={sx(player.u)} cy={sy(player.pi)} r="11" className="player-halo" />
          <circle cx={sx(player.u)} cy={sy(player.pi)} r="6.5" className="player" />
        </g>
        <g transform={`translate(${Math.min(sx(v.longRunU) + 4, W - 46)} ${M.t + 2})`}>
          <rect width="40" height="14" rx="7" className="nairu-pill" />
          <text x="20" y="10.5" className="lbl nairu-lbl" textAnchor="middle">
            NAIRU
          </text>
        </g>
        {v.nawru !== null && (
          <text x={Math.min(sx(v.nawru) + 3, W - 44)} y={M.t + 28} className="lbl nawru-lbl">
            NAWRU
          </text>
        )}
        {!lucas && v.mode !== 'salaires' && (
          <text x={W - M.r - 2} y={piEy - 3} className="lbl" textAnchor="end">
            πᵉ
          </text>
        )}
      </svg>
      <div className="legend" aria-hidden="true">
        <span className="lg lg-short">court terme</span>
        <span className="lg lg-long">long terme</span>
        <span className="lg lg-player">toi</span>
      </div>
      <footer className="panel-foot">
        <Tip text={MODE_TIP[v.mode] ?? ''} tapToggle>
          <button className="badge badge-strong">{badge}</button>
        </Tip>
        {game.difficulty !== 'normal' && (
          <Tip text="Mode difficile : anticipations rationnelles, seules les surprises agissent (Lucas 1972)." tapToggle>
            <button className="badge badge-hard">🧠 Lucas{game.difficulty === 'lucasShocks' ? ' + chocs' : ''}</button>
          </Tip>
        )}
      </footer>
      {geerolf && !lucas && (
        <div className="geerolf" role="group" aria-label="Geerolf">
          {canSwitchRegime && (
            <div className="seg" role="radiogroup" aria-label="Régime de change">
              <button role="radio" aria-checked={geerolf.regime === 'fixe'} className="seg-btn" onClick={() => dispatch({ type: 'lever', lever: 'geerolfView', value: 0 })}>
                Changes fixes
              </button>
              <button role="radio" aria-checked={geerolf.regime === 'flexible'} className="seg-btn" onClick={() => dispatch({ type: 'lever', lever: 'geerolfView', value: 1 })}>
                Flexibles
              </button>
            </div>
          )}
          <div className="seg" role="radiogroup" aria-label="Type de biens">
            {(
              [
                ['agg', 'Agrégée'],
                ['N', 'Non-échangeables'],
                ['T', 'Échangeables'],
              ] as [Trade, string][]
            ).map(([k, label]) => (
              <button key={k} role="radio" aria-checked={trade === k} className="seg-btn" onClick={() => setTrade(k)}>
                {label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
