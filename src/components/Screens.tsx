// Écrans de fin : Rebirth (victoire) et Replay d'échec (défaite).

import scenarios from '../data/scenarios.json';
import { VOLCKER_SACRIFICE, objectiveOf } from '../engine';
import type { GameState, LevelId } from '../engine';
import { causeMetric, causeOf } from '../game/causes';
import { nf } from '../game/format';
import { kpisOf } from '../game/kpis';
import { levelMeta, nextLevel } from '../game/levelMeta';
import { rebirthCharts } from '../game/rebirth';
import { ChartView } from './ChartView';
import { fmtCheck } from './KpiBar';
import { line, scale } from './svg';

export interface Bullet {
  text: string;
  source: string;
  ref: string;
}
export const bulletsOf = (id: LevelId): Bullet[] => ((scenarios.levels as Record<string, { bullets: Bullet[] }>)[id]?.bullets ?? []).slice(0, 3);

interface Common {
  game: GameState;
  onMap: () => void;
  onRetry: () => void;
}

function SacrificeCompare({ game }: { game: GameState }) {
  const r = game.outcome.rebirth;
  if (!r?.sacrifice || !r.sacrificeReference) return null;
  const rows: [string, number | null, number][] = [
    ['Production', r.sacrifice.production, VOLCKER_SACRIFICE.production],
    ['Chômage', r.sacrifice.unemployment, VOLCKER_SACRIFICE.unemployment],
  ];
  const max = Math.max(1.6, ...rows.flatMap(([, a, b]) => [a ?? 0, b]));
  return (
    <section className="sacrifice" aria-label="Ratio de sacrifice : toi contre Volcker">
      <h4>Ratio de sacrifice</h4>
      {rows.map(([label, mine, ref]) => (
        <div key={label} className="srow">
          <span className="slabel">{label}</span>
          <span className="sbars">
            <span className="sbar me" style={{ width: `${((mine ?? 0) / max) * 100}%` }}>
              <b>{mine === null ? '—' : nf(mine, 2)}</b>
            </span>
            <span className="sbar volcker" style={{ width: `${(ref / max) * 100}%` }}>
              <b>{nf(ref, 2)}</b>
            </span>
          </span>
        </div>
      ))}
      <div className="legend" aria-hidden="true">
        <span className="lg lg-player2">toi</span>
        <span className="lg lg-ref">Volcker</span>
      </div>
    </section>
  );
}

export function RebirthScreen({ game, onMap, onRetry, onNext, onNotebook }: Common & { onNext: (id: LevelId) => void; onNotebook?: () => void }) {
  const meta = levelMeta(game.level);
  const r = game.outcome.rebirth;
  const next = nextLevel(game.level);
  const bullets = bulletsOf(game.level);
  const charts = rebirthCharts(game);
  if (!r) return null;
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label="Rebirth">
      <div className="screen card">
        <header className="screen-head win">
          <span className="big-emoji" aria-hidden="true">
            {meta.emoji}
          </span>
          <div>
            <h2>Rebirth</h2>
            <p className="muted">
              {meta.name} · {meta.era}
            </p>
          </div>
          <div className="score">
            <b>{nf(r.score, 0)}</b>
            <span>pts · ×{nf(r.scoreMultiplier, 2)}</span>
          </div>
        </header>
        <ul className="bullets">
          {bullets.map((b) => (
            <li key={b.text}>{b.text}</li>
          ))}
        </ul>
        <div className="charts">
          {charts.map((c) => (
            <ChartView key={c.id} chart={c} />
          ))}
        </div>
        <SacrificeCompare game={game} />
        <footer className="screen-actions">
          {next && (
            <button className="btn primary" onClick={() => onNext(next)}>
              Niveau suivant → {levelMeta(next).name}
            </button>
          )}
          <button className="btn" onClick={onRetry}>
            Rejouer
          </button>
          <button className="btn" onClick={onMap}>
            Carte
          </button>
          {onNotebook && (
            <button className="btn" onClick={onNotebook}>
              📓 Carnet
            </button>
          )}
        </footer>
      </div>
    </div>
  );
}

export function DefeatScreen({ game, onMap, onRetry }: Common) {
  const meta = levelMeta(game.level);
  const code = game.outcome.failureCause;
  const card = causeOf(code);
  const metric = causeMetric(code, game.level);
  const hist = game.history.slice(-24);
  const W = 320;
  const H = 120;
  const vals = hist.map((r) => metric.get(r));
  const lo = Math.min(...vals, 0);
  const hi = Math.max(...vals, lo + 1e-6);
  const sx = scale([0, Math.max(1, hist.length - 1)], [8, W - 12]);
  const sy = scale([lo, hi], [H - 16, 14]);
  const path = line(hist.map((r, i) => ({ x: sx(i), y: sy(metric.get(r)) })));
  const last = hist[hist.length - 1];
  const unmet = code === 'date_limite' ? objectiveOf(game).checks.filter((c) => !c.ok) : [];
  const snap = kpisOf(game).filter((k) => k.essential);
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label="Échec">
      <div className="screen card">
        <header className="screen-head lose">
          <span className="big-emoji" aria-hidden="true">
            {card.icon}
          </span>
          <div>
            <h2>{card.title}</h2>
            <p className="muted">
              {meta.name} · {meta.era}
            </p>
          </div>
        </header>
        <p className="cause-line">{card.line}</p>
        <figure className="chart replay">
          <figcaption>
            Replay · {metric.label}
            {last && <b> {metric.fmt(metric.get(last))}</b>}
          </figcaption>
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Replay des 24 derniers mois : ${metric.label}`}>
            <line x1="8" x2={W - 12} y1={sy(Math.max(lo, 0))} y2={sy(Math.max(lo, 0))} className="grid" />
            {hist.length > 1 && <path d={path} className="s-fail" pathLength={1} />}
            {last && (
              <g transform={`translate(${sx(hist.length - 1)} ${sy(metric.get(last))})`}>
                <g className="fail-mark">
                  <circle r="9" className="fail-halo" />
                  <path d="M-4 -4 L4 4 M4 -4 L-4 4" className="fail-x" />
                </g>
              </g>
            )}
          </svg>
        </figure>
        {unmet.length > 0 && (
          <ul className="checks unmet">
            {unmet.map((c) => (
              <li key={c.id}>
                <span aria-hidden="true">○</span> {fmtCheck(c)}
              </li>
            ))}
          </ul>
        )}
        <div className="snap" aria-label="Instantané à la fin">
          {snap.map((k) => (
            <span key={k.id} className="chip">
              {k.label} <b>{k.value}</b>
            </span>
          ))}
        </div>
        <footer className="screen-actions">
          <button className="btn primary" onClick={onRetry}>
            Réessayer
          </button>
          <button className="btn" onClick={onMap}>
            Carte
          </button>
        </footer>
      </div>
    </div>
  );
}
