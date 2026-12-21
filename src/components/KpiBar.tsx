// Barre KPI : une carte nette par indicateur (icône colorée, valeur, sous-label d'état court) + carte Objectif
// (cible rouge, barre de progression, conditions). Lecture seule de l'état du moteur, simple mise en forme.

import { useState } from 'react';
import { objectiveOf } from '../engine';
import type { GameState, ObjectiveCheck } from '../engine';
import { gbuLabel, kpisOf } from '../game/kpis';
import type { Kpi } from '../game/kpis';
import { nf, pct } from '../game/format';
import type { LevelMeta } from '../game/levelMeta';
import { Icon } from './Icon';
import type { IconName } from './Icon';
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

type Tone = 'red' | 'orange' | 'blue' | 'green' | 'yellow' | 'violet' | 'teal' | 'rose';

/** Apparence par indicateur : rouge inflation, orange/brun chômage, bleu taux, vert PIB, jaune popularité. */
const LOOK: Record<string, { icon: IconName; tone: Tone }> = {
  pi: { icon: 'inflation', tone: 'red' },
  prix: { icon: 'tag', tone: 'red' },
  core: { icon: 'inflation', tone: 'rose' },
  piE: { icon: 'gauge', tone: 'rose' },
  u: { icon: 'briefcase', tone: 'orange' },
  i: { icon: 'percent', tone: 'blue' },
  g: { icon: 'growth', tone: 'green' },
  pop: { icon: 'people', tone: 'yellow' },
  conf: { icon: 'shield', tone: 'violet' },
  teneur: { icon: 'coin', tone: 'yellow' },
  V: { icon: 'gauge', tone: 'teal' },
  mon: { icon: 'coin', tone: 'teal' },
  ecart: { icon: 'scale', tone: 'red' },
  dp: { icon: 'inflation', tone: 'orange' },
  iota: { icon: 'worker', tone: 'orange' },
  C: { icon: 'shield', tone: 'violet' },
  B: { icon: 'scale', tone: 'blue' },
  debt: { icon: 'bank', tone: 'violet' },
  spread: { icon: 'percent', tone: 'violet' },
};

/** Sous-label d'état (2 mots max), jamais un chiffre : sens d'évolution, ou humeur pour la popularité. */
function statusOf(k: Kpi): string {
  if (k.id === 'pop' && k.ratio !== undefined) return k.ratio < 0.25 ? 'Colère' : k.ratio < 0.45 ? 'Mécontentement' : k.ratio < 0.65 ? 'Mitigée' : 'Soutien';
  if (k.id === 'i') return 'nominal · réel';
  if (k.delta === 1) return 'En hausse';
  if (k.delta === -1) return 'En baisse';
  if (k.delta === 0) return 'Stable';
  return k.ratio !== undefined ? 'Jauge' : '—';
}

function Chip({ k, s }: { k: Kpi; s: GameState }) {
  const look = LOOK[k.id] ?? { icon: 'chart', tone: 'blue' };
  const arrow = k.delta === 1 ? '▲' : k.delta === -1 ? '▼' : '';
  const gbu = k.id === 'debt' && s.level === 'japan' ? gbuLabel(s) : null;
  const status = statusOf(k);
  return (
    <Tip text={k.tip} className="kpi-tip" tapToggle>
      <button className={`kpi tone-${look.tone}`} aria-label={`${k.label} ${k.value}, ${status}`}>
        <span className="kpi-icon">
          <Icon name={look.icon} size={22} />
        </span>
        <span className="kpi-text">
          <span className="kpi-label">{k.label}</span>
          <span className="kpi-value">
            {k.value}
            {arrow && (
              <i className="arrow" aria-hidden="true">
                {arrow}
              </i>
            )}
          </span>
          <span className="kpi-status">{gbu && gbu !== '—' ? <span className={`gbu gbu-${gbu.toLowerCase()}`}>{gbu}</span> : status}</span>
        </span>
        {k.ratio !== undefined && (
          <span className="kpi-bar" aria-hidden="true">
            <i style={{ width: `${Math.max(0, Math.min(1, k.ratio)) * 100}%` }} />
          </span>
        )}
      </button>
    </Tip>
  );
}

export function KpiBar({ game, compact, meta }: { game: GameState; compact: boolean; meta?: LevelMeta }) {
  const [open, setOpen] = useState(false);
  const kpis = kpisOf(game);
  const obj = objectiveOf(game);
  const shown = compact ? kpis.filter((k) => k.essential) : kpis;
  const done = obj.checks.filter((c) => c.ok).length;
  const progress = Math.round(obj.progress * 100);
  return (
    <div className="kpibar card">
      {meta && !compact && (
        <div className="card-head">
          {meta.tag} · {meta.name} <span className="muted">({meta.era})</span>
        </div>
      )}
      <div className="kpi-row">
        {shown.map((k) => (
          <Chip key={k.id} k={k} s={game} />
        ))}
        <button className="objective" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={`Objectif : ${obj.title}, ${progress} %`}>
          <span className="kpi-icon tone-target">
            <Icon name="target" size={24} />
          </span>
          <span className="objective-body">
            <span className="objective-title">
              <b>Objectif</b> · {progress} %
            </span>
            <span className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
              <i style={{ width: `${obj.progress * 100}%` }} />
            </span>
            <span className="objective-sub">
              {obj.title} · {done}/{obj.checks.length}
              {obj.hold && (
                <em>
                  {' '}
                  · {obj.hold.have}/{obj.hold.need} mois
                </em>
              )}
            </span>
          </span>
        </button>
      </div>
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
