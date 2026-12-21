// Carte Rebirth compacte (bas droite) : progression vers l'objectif, prochain pays (drapeau + nom), bonus de score.
// Lecture seule : le multiplicateur vient du moteur (E18), rien n'est recalculé ici.

import { getLevel, objectiveOf } from '../engine';
import type { GameState, LevelId } from '../engine';
import { scoreMultiplier } from '../engine/scoring';
import { nf } from '../game/format';
import { levelMeta, nextLevel } from '../game/levelMeta';
import { Icon } from './Icon';
import { Tip } from './Tip';

const FLAG: Record<LevelId, string> = {
  rome: '🏛️',
  germany: '🇩🇪',
  france1945: '🇫🇷',
  uk: '🇬🇧',
  us: '🇺🇸',
  france1983: '🇫🇷',
  japan: '🇯🇵',
  eurozone: '🇪🇺',
};

export function RebirthCard({ game }: { game: GameState }) {
  const obj = objectiveOf(game);
  const next = nextLevel(game.level);
  const nm = next ? levelMeta(next) : null;
  const mult = scoreMultiplier(game, getLevel(game.level));
  const p = Math.round(obj.progress * 100);
  return (
    <section className="rebirth-card card" aria-label="Rebirth">
      <div className="card-head">
        <Icon name="trophy" size={16} /> Rebirth · niveau suivant
      </div>
      <div className="rb-progress">
        <span className="rb-pct">{p} %</span>
        <span className="progress gold" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={p} aria-label="Progression vers le rebirth">
          <i style={{ width: `${obj.progress * 100}%` }} />
        </span>
      </div>
      <div className="rb-row">
        <div className="rb-next">
          <span className="rb-flag" aria-hidden="true">
            {next ? FLAG[next] : '🏁'}
          </span>
          <span>
            <b>{nm ? nm.name : 'Fin du parcours'}</b>
            <small>{nm ? `${nm.tag} · ${nm.era}` : 'Dernier niveau'}</small>
          </span>
        </div>
        <Tip text="Multiplicateur de score : temps restant, quiz réussis, difficulté (et ratio de sacrifice au N4)." tapToggle>
          <button className="rb-bonus" aria-label={`Bonus de score ×${nf(mult, 1)}`}>
            <b>×{nf(mult, 1)}</b>
            <small>bonus score</small>
          </button>
        </Tip>
      </div>
    </section>
  );
}
