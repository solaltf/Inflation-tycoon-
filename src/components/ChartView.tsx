// Graphique SVG de rebirth : trajectoire du joueur + repères historiques / théoriques (points, lignes horizontales, verticales).

import type { Marker, RebirthChart } from '../game/rebirth';
import { line, scale, ticks } from './svg';

const W = 320;
const H = 176;
const M = { l: 40, r: 10, t: 14, b: 24 };

export function ChartView({ chart }: { chart: RebirthChart }) {
  const xs: number[] = [];
  const ys: number[] = [];
  for (const s of chart.series) for (const p of s.points) (xs.push(p.x), ys.push(p.y));
  for (const m of chart.markers) {
    if (m.x !== undefined) xs.push(m.x);
    if (m.y !== undefined) ys.push(m.y);
  }
  if (xs.length === 0 || ys.length === 0) return null;
  const x0 = Math.min(...xs);
  const x1 = Math.max(...xs);
  const rawLo = Math.min(...ys);
  const rawHi = Math.max(...ys);
  const pad = (rawHi - rawLo || 1) * 0.12;
  const sx = scale([x0, x1 > x0 ? x1 : x0 + 1], [M.l, W - M.r]);
  const sy = scale([rawLo - pad, rawHi + pad], [H - M.b, M.t]);
  const yt = ticks(rawLo - pad, rawHi + pad, 4);
  // Années entières uniquement (évite « 1946 1946 1947… » quand le pas est d'une demi-année).
  const xt = [...new Set(ticks(x0, x1, 4).map((v) => Math.round(v)))].filter((v) => v >= x0 - 0.01 && v <= x1 + 0.01);
  const pointMarkers = chart.markers.filter((m): m is Marker & { x: number; y: number } => m.kind === 'point' && m.x !== undefined && m.y !== undefined);

  return (
    <figure className="chart">
      <figcaption>{chart.title}</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${chart.title} : ta trajectoire comparée aux repères historiques`}>
        {yt.map((v) => (
          <g key={`y${v}`}>
            <line x1={M.l} x2={W - M.r} y1={sy(v)} y2={sy(v)} className="grid" />
            <text x={M.l - 4} y={sy(v) + 3} className="tick" textAnchor="end">
              {chart.fmt(v)}
            </text>
          </g>
        ))}
        {xt.map((v) => (
          <text key={`x${v}`} x={sx(v)} y={H - 8} className="tick" textAnchor="middle">
            {v}
          </text>
        ))}
        {chart.markers.map((m, i) =>
          m.kind === 'hline' && m.y !== undefined ? (
            <g key={i}>
              <line x1={M.l} x2={W - M.r} y1={sy(m.y)} y2={sy(m.y)} className="ref-line" />
              <text x={W - M.r - 2} y={sy(m.y) - 3} className="ref-lbl" textAnchor="end">
                {m.label}
              </text>
            </g>
          ) : m.kind === 'vline' && m.x !== undefined ? (
            <g key={i}>
              <line x1={sx(m.x)} x2={sx(m.x)} y1={M.t} y2={H - M.b} className="ref-line" />
              <text x={sx(m.x) + 3} y={M.t + 8 + (i % 2) * 10} className="ref-lbl">
                {m.label}
              </text>
            </g>
          ) : null,
        )}
        {chart.series.map((s) => (
          <path key={s.label} d={line(s.points.map((p) => ({ x: sx(p.x), y: sy(p.y) })))} className="s-player" />
        ))}
        {pointMarkers.map((m, i) => (
          <g key={`p${i}`}>
            <circle cx={sx(m.x)} cy={sy(m.y)} r="4.2" className={m.source === 'graphique' ? 'mk hollow' : 'mk'} />
            <text x={Math.min(Math.max(sx(m.x), 40), W - 40)} y={sy(m.y) + (i % 2 === 0 ? -8 : 15)} className="ref-lbl" textAnchor="middle">
              {m.label}
            </text>
          </g>
        ))}
      </svg>
      <div className="legend" aria-hidden="true">
        <span className="lg lg-player2">ta trajectoire</span>
        <span className="lg lg-ref">repères du cours</span>
      </div>
    </figure>
  );
}
