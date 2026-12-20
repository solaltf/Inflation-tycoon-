// Barre KPI : indicateurs essentiels + indicateurs de l'époque + objectif de rebirth du niveau (jauge et conditions).

import { useState } from 'react';
import { objectiveOf } from '../engine';
import type { GameState, ObjectiveCheck } from '../engine';
import { gbuLabel, kpisOf } from '../game/kpis';
import type { Kpi } from '../game/kpis';
import { nf, pct } from '../game/format';
import { Tip } from './Tip';

export function fmtCheck(c: ObjectiveCheck): string {
  const f = (v: number): string => {
    switch (c.unit) {
      case 'pct':
        return pct(v, 1);
      case 'pb':
        return `${nf(v, 0)} pb`;
      case 'mds':
        return nf(v, 1);
      case 'idx':
        return nf(v, 2);
      default:
        return nf(v, 0);
    }
  };
  if (c.dir === 'flag') return c.label;
  if (c.dir === 'band') return `${c.label} ${f(c.value)} (${f(c.target)} – ${f(c.target2 ?? c.target)})`;
  return `${c.label} ${f(c.value)} ${c.dir === 'max' ? '≤' : '≥'} ${f(c.target)}`;
}

function Chip({ k, s }: { k: Kpi; s: GameState }) {
  const arrow = k.delta === 1 ? '▲' : k.delta === -1 ? '▼' : '';
  const gbu = k.id === 'debt' && s.level === 'japan' ? gbuLabel(s) : null;
  return (
    <Tip text={k.tip} className="kpi-tip" tapToggle>
      <button className="kpi" aria-label={`${k.label} ${k.value}`}>
        <span className="kpi-label">{k.label}</span>
        <span className="kpi-value">
          {k.value}
          {arrow && <i className="arrow" aria-hidden="true">{arrow}</i>}
        </span>
        {k.ratio !== undefined && (
          <span className="kpi-bar" aria-hidden="true">
            <i style={{ width: `${Math.max(0, Math.min(1, k.ratio)) * 100}%` }} />
          </span>
        )}
        {gbu && gbu !== '—' && <span className={`gbu gbu-${gbu.toLowerCase()}`}>{gbu}</span>}
      </button>
    </Tip>
  );
}

export function KpiBar({ game, compact }: { game: GameState; compact: boolean }) {
  const [open, setOpen] = useState(false);
  const kpis = kpisOf(game);
  const obj = objectiveOf(game);
  const shown = compact ? kpis.filter((k) => k.essential) : kpis;
  const done = obj.checks.filter((c) => c.ok).length;
  return (
    <div className="kpibar card">
      <div className="kpi-row">
        {shown.map((k) => (
          <Chip key={k.id} k={k} s={game} />
        ))}
      </div>
      <button className="objective" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={`Objectif : ${obj.title}, ${Math.round(obj.progress * 100)} %`}>
        <span className="objective-title">
          <b>Objectif</b> {obj.title}
        </span>
        <span className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(obj.progress * 100)}>
          <i style={{ width: `${obj.progress * 100}%` }} />
        </span>
        <span className="objective-count">
          {done}/{obj.checks.length}
          {obj.hold && (
            <em>
              {' '}
              · {obj.hold.have}/{obj.hold.need} mois
            </em>
          )}
        </span>
      </button>
      {open && (
        <div className="kpi-detail" role="region" aria-label="Détail de l'objectif">
          <ul className="checks">
            {obj.checks.map((c) => (
              <li key={c.id} className={c.ok ? 'ok' : ''}>
                <span aria-hidden="true">{c.ok ? '✓' : '○'}</span> {fmtCheck(c)}
              </li>
            ))}
          </ul>
          {compact && (
            <div className="kpi-row all">
              {kpis
                .filter((k) => !k.essential)
                .map((k) => (
                  <Chip key={k.id} k={k} s={game} />
                ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
