// Écran d'accueil : carte des 8 niveaux (Tuto Rome → N7), mode difficile « Lucas », révision libre, Carnet de copie.

import { useState } from 'react';
import type { Difficulty, LevelId } from '../engine';
import { LEVEL_ORDER } from '../engine';
import scenarios from '../data/scenarios.json';
import { nf } from '../game/format';
import { levelMeta } from '../game/levelMeta';
import { isUnlocked } from '../game/storage';
import type { Save } from '../game/storage';

interface Props {
  save: Save;
  onPlay: (id: LevelId) => void;
  onChange: (patch: Partial<Save>) => void;
}

const DIFFS: [Difficulty, string, string][] = [
  ['normal', 'Normal', 'Anticipations adaptatives (Phelps, Friedman).'],
  ['lucas', 'Lucas', 'Anticipations rationnelles : seules les surprises agissent. Score × 1,5.'],
  ['lucasShocks', 'Lucas + chocs', 'Lucas avec chocs d’offre aléatoires (graine fixe). Score × 2.'],
];

const blurb = (id: LevelId): string => (scenarios.levels as Record<string, { blurb: string }>)[id]?.blurb ?? '';

function Notebook({ save, onClose }: { save: Save; onClose: () => void }) {
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label="Carnet de copie">
      <div className="screen card">
        <header className="screen-head">
          <span className="big-emoji" aria-hidden="true">
            📓
          </span>
          <div>
            <h2>Carnet de copie</h2>
            <p className="muted">Les notions débloquées à chaque rebirth</p>
          </div>
          <button className="btn btn-icon" onClick={onClose} aria-label="Fermer le carnet">
            ✕
          </button>
        </header>
        {save.notebook.length === 0 ? (
          <p className="empty">Gagne un niveau pour remplir ton carnet.</p>
        ) : (
          LEVEL_ORDER.filter((id) => save.notebook.some((n) => n.level === id)).map((id) => (
            <section key={id} className="nb-level">
              <h3>
                {levelMeta(id).emoji} {levelMeta(id).tag} · {levelMeta(id).name} <small>{levelMeta(id).era}</small>
              </h3>
              <ul className="bullets">
                {save.notebook
                  .filter((n) => n.level === id)
                  .map((n) => (
                    <li key={n.id}>
                      {n.text}
                      <small> · {n.ref}</small>
                    </li>
                  ))}
              </ul>
            </section>
          ))
        )}
      </div>
    </div>
  );
}

export function Home({ save, onPlay, onChange }: Props) {
  const [book, setBook] = useState(false);
  return (
    <main className="home">
      <header className="home-head">
        <div>
          <h1>Inflation Tycoon</h1>
          <p className="muted">Dirige l’économie, révise l’ESH : inflation, déflation, courbe de Phillips.</p>
        </div>
        <button className="btn" onClick={() => setBook(true)}>
          📓 Carnet <span className="count">{save.notebook.length}</span>
        </button>
      </header>

      <section className="home-opts card" aria-label="Options">
        <div className="seg" role="radiogroup" aria-label="Difficulté">
          {DIFFS.map(([d, label, tip]) => (
            <button key={d} role="radio" aria-checked={save.difficulty === d} className="seg-btn" title={tip} onClick={() => onChange({ difficulty: d })}>
              {d !== 'normal' && '🧠 '}
              {label}
            </button>
          ))}
        </div>
        <p className="muted small" aria-live="polite">
          {DIFFS.find(([d]) => d === save.difficulty)?.[2]}
          {save.difficulty !== 'normal' && ' Indisponible à Rome, en Allemagne et en France 1945 (pas de courbe de Phillips).'}
        </p>
        <label className="free">
          <input type="checkbox" checked={save.freeMode} onChange={(e) => onChange({ freeMode: e.target.checked })} />
          <span>Tout débloquer (mode révision libre)</span>
        </label>
      </section>

      <ol className="map" aria-label="Carte des 8 niveaux">
        {LEVEL_ORDER.map((id, i) => {
          const m = levelMeta(id);
          const open = isUnlocked(save, id);
          const best = save.best[id];
          const done = best !== undefined;
          const hard = save.difficulty !== 'normal' && m.hasPhillips;
          return (
            <li key={id}>
              <button
                className={`level${open ? '' : ' locked'}${done ? ' done' : ''}`}
                style={{ '--tint': m.tint } as React.CSSProperties}
                disabled={!open}
                onClick={() => onPlay(id)}
                aria-label={`${m.tag}, ${m.name} ${m.era}${open ? '' : ', verrouillé'}${done ? `, meilleur score ${best}` : ''}`}
              >
                <span className="level-tag">{i === 0 ? 'Tuto' : m.tag}</span>
                <span className="level-emoji" aria-hidden="true">
                  {open ? m.emoji : '🔒'}
                </span>
                <strong>{m.name}</strong>
                <span className="level-era">{m.era}</span>
                <span className="level-blurb">{blurb(id)}</span>
                <span className="level-foot">
                  {done ? <b>✓ {nf(best ?? 0, 0)} pts</b> : open ? <b>Jouer ▶</b> : <span>Verrouillé</span>}
                  {hard && <span className="chip hard">🧠 Lucas</span>}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      {book && <Notebook save={save} onClose={() => setBook(false)} />}
    </main>
  );
}
