// Alertes flottantes à gauche (2 maximum, libellés courts, bord coloré rouge/jaune, fermables)
// + coach du tutoriel de Rome (3 étapes, 3 mots). Une alerte fermée réapparaît si elle disparaît puis revient.

import { useEffect, useState } from 'react';
import type { GameState } from '../engine';
import { Icon } from './Icon';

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
  const [closed, setClosed] = useState<string[]>([]);
  const codes = game.alerts.map((a) => a.code).join('|');
  // Oublie les alertes fermées qui ne sont plus actives (elles pourront réapparaître).
  useEffect(() => {
    setClosed((c) => {
      const next = c.filter((code) => game.alerts.some((a) => a.code === code));
      return next.length === c.length ? c : next;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [codes]);
  const shown = game.alerts.filter((a) => !closed.includes(a.code)).slice(0, step ? 1 : 2);
  return (
    <div className="alerts" aria-live="polite">
      {step && (
        <div className="alert coach" role="status">
          <span className="alert-icon" aria-hidden="true">
            🎓
          </span>
          <span className="alert-text">
            <b>Tuto</b>
            {step}
          </span>
        </div>
      )}
      {shown.map((a) => (
        <div key={a.code} className={`alert ${a.severity}`} role="alert">
          <span className="alert-icon" aria-hidden="true">
            <Icon name="alert" size={22} />
          </span>
          <span className="alert-text">
            <b>{a.severity === 'critical' ? 'Alerte' : 'Attention'}</b>
            {a.label}
          </span>
          <button className="alert-close" onClick={() => setClosed((c) => [...c, a.code])} aria-label={`Fermer l’alerte : ${a.label}`}>
            <Icon name="close" size={16} />
          </button>
        </div>
      ))}
    </div>
  );
}
