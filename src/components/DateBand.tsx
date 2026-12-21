// Bandeau de date persistant (haut gauche) : Mois Année + Play/Pause, 1x, 2x, 3x.

import { getLevel } from '../engine';
import { monthYear } from '../game/format';
import type { LevelMeta } from '../game/levelMeta';
import type { Msg, UiState, Speed } from '../game/useGame';
import { Icon } from './Icon';

interface Props {
  ui: UiState;
  meta: LevelMeta;
  dispatch: (m: Msg) => void;
  onMenu: () => void;
}

const SPEEDS: Speed[] = [1, 2, 3];

export function DateBand({ ui, meta, dispatch, onMenu }: Props) {
  const g = ui.game;
  const over = g.outcome.status !== 'playing';
  const blocked = over || !!g.quizTrigger || !!ui.quizAnswer;
  const months = getLevel(g.level).months;
  const started = g.t > 0;
  return (
    <div className="dateband card" role="group" aria-label="Date et vitesse du jeu">
      <div className="card-head dateband-head">Inflation Tycoon</div>
      <div className="dateband-body">
        <button className="btn btn-icon menu" onClick={onMenu} aria-label="Retour à la carte des niveaux">
          ⌂
        </button>
        <span className="cal" aria-hidden="true">
          <Icon name="calendar" size={24} />
        </span>
        <div className="dateband-date" aria-live="off">
          <strong>{monthYear(g.year, g.month, true)}</strong>
          <span className="muted">
            {meta.tag} · {meta.name}
          </span>
          <span className="timeline" aria-hidden="true">
            <i style={{ width: `${Math.min(100, (g.t / months) * 100)}%` }} />
          </span>
        </div>
        <div className="transport">
          <button
            className={`btn btn-play${!started && !ui.playing ? ' hint' : ''}`}
            onClick={() => dispatch({ type: 'play', on: !ui.playing })}
            disabled={blocked}
            aria-label={ui.playing ? 'Pause' : 'Lecture'}
            aria-pressed={ui.playing}
          >
            {ui.playing ? '❚❚' : '▶'}
          </button>
          <div className="speeds" role="radiogroup" aria-label="Vitesse">
            {SPEEDS.map((s) => (
              <button key={s} className="btn btn-speed" role="radio" aria-checked={ui.speed === s} onClick={() => dispatch({ type: 'speed', speed: s })}>
                {s}x
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
