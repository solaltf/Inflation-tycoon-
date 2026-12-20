// Alertes (2 maximum, libellés courts) + coach du tutoriel de Rome (3 étapes, 3 mots).

import type { GameState } from '../engine';

interface Props {
  game: GameState;
  frozeOnce: boolean;
}

function coach(game: GameState, frozeOnce: boolean): string | null {
  if (game.level !== 'rome' || (game.flags['reform'] ?? 0) === 1) return null;
  const frozen = (game.levers['priceFreeze'] ?? 0) === 1;
  if (!frozeOnce) return '① Bloque les prix';
  if (frozen) return '② Lève l’édit';
  return game.t < 60 ? '③ Attends 306…' : '③ Réforme de Constantin';
}

export function AlertsPanel({ game, frozeOnce }: Props) {
  const step = coach(game, frozeOnce);
  return (
    <div className="alerts" aria-live="polite">
      {step && (
        <div className="alert coach" role="status">
          <span aria-hidden="true">🎓</span> {step}
        </div>
      )}
      {game.alerts.map((a) => (
        <div key={a.code} className={`alert ${a.severity}`} role="alert">
          <span className="alert-icon" aria-hidden="true">
            {a.severity === 'critical' ? '⛔' : '⚠️'}
          </span>
          {a.label}
        </div>
      ))}
    </div>
  );
}
