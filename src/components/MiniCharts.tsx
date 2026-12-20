// Mini-graphiques SVG des 3 niveaux sans courbe de Phillips : Rome (confiance & teneur), Allemagne (M·V = P·T),
// France 1945 (offre civile vs demande, écart de Keynes).

import type { GameState, MonthRecord } from '../engine';
import { objectiveOf } from '../engine';
import { big, nf, pct, sup } from '../game/format';
import { Tip } from './Tip';
import { line, scale } from './svg';

const W = 320;
const H = 190;
const M = { l: 34, r: 10, t: 12, b: 22 };

function Frame({ badge, tip, children, legend }: { badge: string; tip: string; children: React.ReactNode; legend: [string, string][] }) {
  return (
    <div className="phillips card">
      <header className="panel-head">
        <Tip text={tip} tapToggle>
          <button className="badge badge-strong">{badge}</button>
        </Tip>
      </header>
      {children}
      <div className="legend" aria-hidden="true">
        {legend.map(([cls, label]) => (
          <span key={label} className={`lg ${cls}`}>
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}

const xOf = (h: MonthRecord[], total: number) => scale([0, Math.max(total, h.length, 12)], [M.l, W - M.r]);

export function RomeChart({ game }: { game: GameState }) {
  const h = game.history;
  const total = 84;
  const sx = xOf(h, total);
  const sy = scale([0, 100], [H - M.b, M.t]);
  const target = objectiveOf(game).checks.find((c) => c.id === 'conf')?.target ?? 70;
  const conf = line(h.map((r, i) => ({ x: sx(i), y: sy(r.ext['conf'] ?? 0) })));
  const teneur = line(h.map((r, i) => ({ x: sx(i), y: sy((r.ext['teneur'] ?? 0) * 100) })));
  const s = game.macro.S;
  return (
    <Frame badge="Confiance · teneur" tip="Mauvaise monnaie (cuivre, étain, plomb) ⇒ fuite devant la monnaie. La réforme de Constantin rétablit la confiance." legend={[['lg-conf', 'confiance'], ['lg-teneur', 'teneur or/argent'], ['lg-target', 'objectif']]}>
      <svg viewBox={`0 0 ${W} ${H}`} className="phillips-svg" role="img" aria-label={`Confiance ${nf(game.ext['conf'] ?? 0, 0)} sur 100`}>
        {[0, 25, 50, 75, 100].map((v) => (
          <g key={v}>
            <line x1={M.l} x2={W - M.r} y1={sy(v)} y2={sy(v)} className="grid" />
            <text x={M.l - 5} y={sy(v) + 3} className="tick" textAnchor="end">
              {v}
            </text>
          </g>
        ))}
        <line x1={M.l} x2={W - M.r} y1={sy(target)} y2={sy(target)} className="target" />
        {h.length > 1 && <path d={teneur} className="s-teneur" />}
        {h.length > 1 && <path d={conf} className="s-conf" />}
        <circle cx={sx(Math.max(0, h.length - 1))} cy={sy(game.ext['conf'] ?? 0)} r="5" className="player" />
        <text x={W - M.r} y={H - 5} className="axis-label" textAnchor="end">
          306 : réforme possible
        </text>
        <line x1={sx(60)} x2={sx(60)} y1={M.t} y2={H - M.b} className="longrun" />
      </svg>
      <div className="meter" aria-label={`Pénurie ${nf(s, 0)} sur 100`}>
        <span className="meter-label">Pénurie</span>
        <span className="meter-track">
          <i style={{ width: `${Math.min(100, s)}%` }} />
        </span>
        <b>{nf(s, 0)}</b>
      </div>
    </Frame>
  );
}

export function GermanyChart({ game }: { game: GameState }) {
  const h = game.history;
  const sx = xOf(h, 36);
  const dec = (v: number): number => v / Math.LN10;
  const maxDec = Math.max(2, ...h.map((r) => dec(Math.max(r.logP, r.ext['lnM'] ?? 0))));
  const top = Math.ceil(maxDec);
  const sy = scale([0, top], [H - M.b - 36, M.t]);
  const vMax = Math.max(1.5, ...h.map((r) => Math.exp(r.ext['lnV'] ?? 0)));
  const sv = scale([1, vMax], [H - M.b, H - M.b - 28]);
  const P = line(h.map((r, i) => ({ x: sx(i), y: sy(dec(r.logP)) })));
  const Mm = line(h.map((r, i) => ({ x: sx(i), y: sy(dec(r.ext['lnM'] ?? 0)) })));
  const V = line(h.map((r, i) => ({ x: sx(i), y: sv(Math.exp(r.ext['lnV'] ?? 0)) })));
  const lastP = h.length ? dec(h[h.length - 1]!.logP) : 0;
  return (
    <Frame badge="Fisher · M·V = P·T" tip="Fisher (1911) : ΔlnP = ΔlnM + ΔlnV − ΔlnT. La vitesse V s’emballe quand la monnaie « brûle les doigts »." legend={[['lg-conf', 'prix P'], ['lg-teneur', 'masse M'], ['lg-vel', 'vitesse V']]}>
      <svg viewBox={`0 0 ${W} ${H}`} className="phillips-svg" role="img" aria-label={`Prix multipliés par ${big(Math.exp(game.macro.logP))}`}>
        {Array.from({ length: top + 1 }, (_, v) => v).map((v) => (
          <g key={v}>
            <line x1={M.l} x2={W - M.r} y1={sy(v)} y2={sy(v)} className="grid" />
            <text x={M.l - 5} y={sy(v) + 3} className="tick" textAnchor="end">
              10{sup(v)}
            </text>
          </g>
        ))}
        {h.length > 1 && <path d={Mm} className="s-teneur" />}
        {h.length > 1 && <path d={P} className="s-conf" />}
        <line x1={M.l} x2={W - M.r} y1={H - M.b} y2={H - M.b} className="grid" />
        {h.length > 1 && <path d={V} className="s-vel" />}
        <circle cx={sx(Math.max(0, h.length - 1))} cy={sy(lastP)} r="5" className="player" />
        <text x={M.l} y={H - M.b - 31} className="axis-label">
          V
        </text>
      </svg>
      <div className="meter" aria-label="Part des échanges en monnaie">
        <span className="meter-label">Monnaie</span>
        <span className="meter-track good">
          <i style={{ width: `${Math.min(100, (game.ext['mon'] ?? 0) * 100)}%` }} />
        </span>
        <b>{pct(game.ext['mon'] ?? 0, 0)}</b>
      </div>
    </Frame>
  );
}

export function France1945Chart({ game }: { game: GameState }) {
  const e = game.ext;
  const O = e['O'] ?? 0;
  const D = e['D'] ?? 0;
  const top = Math.max(O, D, 4200) * 1.08;
  const sy = scale([0, top], [H - M.b, M.t]);
  const bw = 62;
  const x1 = 70;
  const x2 = 170;
  const gap = D - O;
  const h = game.history;
  const sp = scale([0, Math.max(48, h.length)], [236, W - 8]);
  const sg = scale([-0.05, 0.3], [H - M.b, M.t + 20]);
  const spark = line(h.map((r, i) => ({ x: sp(i), y: sg(r.ext['gapRatio'] ?? 0) })));
  return (
    <Frame badge="Keynes · écart D − O" tip="Écart inflationniste (Keynes, 1936) : D − O. Δp = (D − O) / O. L’ajustement par les quantités évite la hausse des prix." legend={[['lg-conf', 'offre civile O'], ['lg-demand', 'demande D'], ['lg-gap', 'écart']]}>
      <svg viewBox={`0 0 ${W} ${H}`} className="phillips-svg" role="img" aria-label={`Offre ${nf(O, 0)}, demande ${nf(D, 0)}, écart ${nf(gap, 0)}`}>
        <line x1={M.l - 12} x2={W - M.r} y1={H - M.b} y2={H - M.b} className="axis0" />
        {/* offre civile */}
        <rect x={x1} y={sy(O)} width={bw} height={H - M.b - sy(O)} rx="6" className="bar-o" />
        {/* demande = offre + écart */}
        <rect x={x2} y={sy(Math.min(O, D))} width={bw} height={H - M.b - sy(Math.min(O, D))} rx="6" className="bar-d" />
        {gap > 0 && <rect x={x2} y={sy(D)} width={bw} height={sy(O) - sy(D)} rx="6" className="bar-gap" />}
        {gap < 0 && <rect x={x2} y={sy(O)} width={bw} height={sy(D) - sy(O)} rx="6" className="bar-slack" />}
        <line x1={x1 - 8} x2={x2 + bw + 8} y1={sy(O)} y2={sy(O)} className="target" />
        <text x={x1 + bw / 2} y={H - 7} className="tick" textAnchor="middle">
          O
        </text>
        <text x={x2 + bw / 2} y={H - 7} className="tick" textAnchor="middle">
          D
        </text>
        <text x={x1 + bw / 2} y={sy(O) + 16} className="bar-val" textAnchor="middle">
          {nf(O, 0)}
        </text>
        <text x={x2 + bw / 2} y={sy(Math.min(O, D)) + 16} className="bar-val" textAnchor="middle">
          {nf(D, 0)}
        </text>
        <text x={x2 + bw / 2} y={Math.min(sy(D), sy(O)) - 5} className="bar-gap-lbl" textAnchor="middle">
          {gap >= 0 ? '+' : ''}
          {nf(gap, 0)}
        </text>
        {/* historique de Δp */}
        <line x1={sp(0)} x2={W - 8} y1={sg(0)} y2={sg(0)} className="grid" />
        {h.length > 1 && <path d={spark} className="s-gap" />}
        <text x={sp(0)} y={M.t + 10} className="axis-label">
          Δp
        </text>
      </svg>
      <div className="meter" aria-label="Hausse des prix si tout passe par les prix">
        <span className="meter-label">Δp latent</span>
        <span className="meter-track warn">
          <i style={{ width: `${Math.max(0, Math.min(100, ((e['gapRatio'] ?? 0) / 0.25) * 100))}%` }} />
        </span>
        <b>{pct(e['gapRatio'] ?? 0, 0)}</b>
      </div>
    </Frame>
  );
}
