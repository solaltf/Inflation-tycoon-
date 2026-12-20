// Zone centrale réservée à la 3D. ÉTAPE 3 : tableau de bord isométrique léger (SVG/CSS) piloté par `visualSignals`.
// ÉTAPE 4 : seul l'intérieur de ce composant sera remplacé par la scène Three.js ; son contrat reste
//   <SceneViewport levelId signals paused priceIndex /> — lecture seule, aucun calcul économique ici.

import type { LevelId, VisualSignals } from '../engine';
import { big, nf } from '../game/format';
import { levelMeta } from '../game/levelMeta';

export interface SceneProps {
  levelId: LevelId;
  signals: VisualSignals;
  /** Pause : les animations de scène sont figées avec le temps. */
  paused: boolean;
  /** Indice des prix depuis le départ (1 = départ) : « prix perçu » de la baguette. */
  priceIndex: number;
}

const T = 46;
const ox = 400;
const oy = 118;
const iso = (gx: number, gy: number, gz = 0): [number, number] => [ox + (gx - gy) * T, oy + ((gx + gy) * T) / 2 - gz];
const pts = (a: [number, number][]): string => a.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');

function mix(hex: string, to: string, t: number): string {
  const p = (h: string, i: number): number => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  const c = (i: number): number => Math.round(p(hex, i) + (p(to, i) - p(hex, i)) * t);
  return `#${[0, 1, 2].map((i) => c(i).toString(16).padStart(2, '0')).join('')}`;
}

interface BoxProps {
  gx: number;
  gy: number;
  w: number;
  d: number;
  h: number;
  color: string;
  frost?: number;
  roof?: string;
}

function Box({ gx, gy, w, d, h, color, frost = 0, roof }: BoxProps) {
  const top = roof ?? mix(color, '#ffffff', 0.45);
  const topFrost = frost > 0.15 ? mix(top, '#ffffff', Math.min(0.9, frost)) : top;
  return (
    <g>
      <polygon points={pts([iso(gx, gy + d), iso(gx + w, gy + d), iso(gx + w, gy + d, h), iso(gx, gy + d, h)])} fill={mix(color, '#000000', 0.04)} />
      <polygon points={pts([iso(gx + w, gy), iso(gx + w, gy + d), iso(gx + w, gy + d, h), iso(gx + w, gy, h)])} fill={mix(color, '#000000', 0.16)} />
      <polygon points={pts([iso(gx, gy, h), iso(gx + w, gy, h), iso(gx + w, gy + d, h), iso(gx, gy + d, h)])} fill={topFrost} />
    </g>
  );
}

function Person({ x, y, cls, flag }: { x: number; y: number; cls?: string; flag?: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={cls}>
        {flag && <path d="M0 -14 L0 -26 L12 -22 L0 -18" className="sign" />}
        <circle r="3.6" cy="-9" className="head" />
        <rect x="-3" y="-6" width="6" height="8" rx="2" className="body" />
      </g>
    </g>
  );
}

export function SceneViewport({ levelId, signals: s, paused, priceIndex }: SceneProps) {
  const meta = levelMeta(levelId);
  const tint = meta.tint;
  const frost = s.frostLevel;
  const build = 0.55 + 0.9 * s.constructionActivity;
  const puffs = Math.round(2 + s.factorySmoke * 5);
  const crowd = Math.round(s.protestLevel * 9);
  const goods = Math.round((1 - s.shortageLevel) * 4);
  const queue = Math.round(s.shortageLevel * 7);
  const flowSec = 7 - 6 * s.velocitySpeed;
  const loop = s.marczewskiLoopIntensity;
  const flakes = Math.round(frost * 18);

  const ground: [number, number][] = [iso(0, 0), iso(8, 0), iso(8, 8), iso(0, 8)];
  const f1 = iso(1.2, 1.2);
  const stalls = [
    { gx: 5.2, gy: 3.2 },
    { gx: 5.2, gy: 4.6 },
    { gx: 5.2, gy: 6.0 },
  ];
  const bagPos = iso(4.6, 2.2, 28);
  const price = priceIndex >= 1000 ? big(priceIndex) : nf(priceIndex, priceIndex < 10 ? 2 : 1);
  const priceDir = priceIndex > 1.02 ? '▲' : priceIndex < 0.98 ? '▼' : '';

  // Circuit de Marczewski : usine → marché → logements → usine (salaire → consommation → prix).
  const n1 = iso(2.6, 2.6, 6);
  const n2 = iso(5.0, 4.6, 6);
  const n3 = iso(2.4, 6.2, 6);
  const circuit = `M${n1[0]} ${n1[1]} L${n2[0]} ${n2[1]} L${n3[0]} ${n3[1]} Z`;

  return (
    <div className={`scene${paused ? ' paused' : ''}`} style={{ background: `linear-gradient(180deg, ${meta.sky}, #fafafa 70%)` }}>
      <div className="scene-stage">
        <svg viewBox="0 0 800 500" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Vue isométrique de la ville : fumée, manifestants, pénurie, gel et circuit des prix reflètent l'état de l'économie">
          <defs>
            <filter id="soft" x="-20%" y="-20%" width="140%" height="150%">
              <feDropShadow dx="0" dy="6" stdDeviation="8" floodColor="#33405c" floodOpacity="0.14" />
            </filter>
          </defs>
          <g filter="url(#soft)">
            <polygon points={pts(ground)} fill={mix(tint, '#ffffff', 0.5)} />
            <polygon points={pts([iso(0, 8), iso(8, 8), iso(8, 8, -14), iso(0, 8, -14)])} fill={mix(tint, '#000000', 0.07)} />
            <polygon points={pts([iso(8, 0), iso(8, 8), iso(8, 8, -14), iso(8, 0, -14)])} fill={mix(tint, '#000000', 0.16)} />
          </g>
          {/* rues */}
          <polygon points={pts([iso(0, 3.7), iso(8, 3.7), iso(8, 4.3), iso(0, 4.3)])} className="street" />
          <polygon points={pts([iso(3.6, 0), iso(4.2, 0), iso(4.2, 8), iso(3.6, 8)])} className="street" />
          {frost > 0.15 && <polygon points={pts(ground)} fill="#cfe8fb" opacity={Math.min(0.5, frost * 0.5)} />}

          {/* flux de monnaie : vitesse de circulation */}
          <ellipse cx={ox} cy={oy + 4 * T * 0.5 * 2 - 24} rx={T * 5.4} ry={T * 2.9} className="flow" style={{ animationDuration: `${flowSec}s` }} />

          {/* usine + cheminée */}
          <Box gx={0.6} gy={0.6} w={2} d={2} h={34 * build} color="#c9d3e8" frost={frost} />
          <Box gx={1.3} gy={1.3} w={0.35} d={0.35} h={78 * build} color="#9fb0d0" frost={frost} />
          {Array.from({ length: puffs }, (_, i) => (
            <circle key={i} cx={f1[0] + 12} cy={f1[1] - 70 * build} r={7 + (i % 3) * 3 + s.factorySmoke * 5} className="smoke" style={{ animationDelay: `${i * -0.7}s`, opacity: 0.25 + 0.5 * s.factorySmoke }} />
          ))}

          {/* logements */}
          <Box gx={0.7} gy={5.4} w={1.4} d={1.4} h={30 * build} color="#f4d9c8" frost={frost} />
          <Box gx={2.4} gy={5.8} w={1.1} d={1.4} h={44 * build} color="#e8d8f0" frost={frost} />
          <Box gx={0.7} gy={4.4} w={1.0} d={0.8} h={22 * build} color="#d8ecd9" frost={frost} />

          {/* banque / institution */}
          <Box gx={5.4} gy={0.7} w={1.8} d={1.6} h={40 * build} color="#e9e1c0" frost={frost} />
          <g transform={`translate(${iso(6.3, 1.5, 40 * build)[0]} ${iso(6.3, 1.5, 40 * build)[1]})`}>
            <path d="M-26 0 L0 -16 L26 0 Z" fill={mix('#e9e1c0', '#ffffff', frost > 0.15 ? 0.8 : 0.3)} />
          </g>

          {/* grue de chantier */}
          {s.constructionActivity > 0.45 && (
            <g transform={`translate(${iso(3.1, 3.0)[0]} ${iso(3.1, 3.0)[1]})`}>
              <rect x="-3" y={-70 * build - 20} width="6" height={70 * build + 20} fill="#f2c76b" />
              <g className="crane" style={{ transformOrigin: `0px ${-70 * build - 20}px` }}>
                <rect x="-42" y={-70 * build - 24} width="84" height="5" fill="#f2c76b" />
                <line x1="30" x2="30" y1={-70 * build - 19} y2={-70 * build + 6} stroke="#9a8f6a" strokeWidth="1.5" />
              </g>
            </g>
          )}

          {/* marché : étals, marchandises, file d'attente */}
          {stalls.map((st, i) => {
            const base = iso(st.gx, st.gy);
            return (
              <g key={i}>
                <Box gx={st.gx} gy={st.gy} w={1.4} d={1.0} h={10} color="#f0e4cf" frost={frost} />
                <polygon points={pts([iso(st.gx - 0.1, st.gy + 1.1, 24), iso(st.gx + 1.5, st.gy + 1.1, 24), iso(st.gx + 1.5, st.gy + 1.1, 14), iso(st.gx - 0.1, st.gy + 1.1, 14)])} className={`awning a${i % 2}`} />
                {Array.from({ length: 4 }, (_, k) => (
                  <circle key={k} cx={base[0] - 14 + k * 11} cy={base[1] - 14} r="3.4" className={k < goods ? 'good' : 'good gone'} />
                ))}
              </g>
            );
          })}
          {Array.from({ length: queue }, (_, i) => {
            const p = iso(7.4 - (i % 2) * 0.35, 3.0 + i * 0.55);
            return <Person key={i} x={p[0]} y={p[1]} cls="queue" />;
          })}

          {/* prix perçu : baguette */}
          <g transform={`translate(${bagPos[0]} ${bagPos[1]})`}>
            <g className="baguette">
              <rect x="-40" y="-17" width="80" height="30" rx="15" className="tag" />
              <g transform="rotate(-24)">
                <rect x="-26" y="-5" width="28" height="9" rx="4.5" fill="#e8b878" />
                <path d="M-20 -4 l4 8 M-12 -4 l4 8 M-4 -4 l4 8" stroke="#c8935a" strokeWidth="1.2" />
              </g>
              <text x="8" y="3" className="price">
                {priceDir}×{price}
              </text>
            </g>
          </g>

          {/* circuit de Marczewski : salaires → consommation → prix */}
          <path d={circuit} className="marcz" style={{ strokeWidth: 1.5 + loop * 5, opacity: 0.2 + loop * 0.7, animationDuration: `${2.8 - loop * 2}s` }} />
          {([
            [n1, 'Salaires'],
            [n2, 'Consommation'],
            [n3, 'Prix'],
          ] as [[number, number], string][]).map(([p, l]) => (
            <g key={l} transform={`translate(${p[0]} ${p[1]})`} opacity={0.35 + loop * 0.65}>
              <circle r={5 + loop * 3} className="marcz-node" />
              <text y="-12" className="node-lbl" textAnchor="middle">
                {l}
              </text>
            </g>
          ))}

          {/* manifestants */}
          {Array.from({ length: crowd }, (_, i) => {
            const p = iso(3.0 + (i % 5) * 0.45, 7.3 + Math.floor(i / 5) * 0.5);
            return <Person key={i} x={p[0]} y={p[1]} cls="protest" flag={i % 2 === 0} />;
          })}

          {/* neige / gel */}
          {Array.from({ length: flakes }, (_, i) => (
            <text key={i} x={80 + ((i * 97) % 640)} y={30 + ((i * 53) % 120)} className="flake" style={{ animationDelay: `${(i % 6) * -0.9}s` }}>
              ❄
            </text>
          ))}
        </svg>
      </div>
    </div>
  );
}
