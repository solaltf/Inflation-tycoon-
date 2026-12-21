// Carnet de copie : puces débloquées à chaque rebirth, classées par niveau, compteur de maîtrise du cours,
// et réinitialisation de la progression (avec confirmation) pour recommencer une run de zéro.

import { useState } from 'react';
import { LEVEL_ORDER } from '../engine';
import { levelMeta } from '../game/levelMeta';
import { QUIZ_TOTAL, masteredCount } from '../game/quiz';
import type { Save } from '../game/storage';

interface Props {
  save: Save;
  onClose: () => void;
  onReset: () => void;
}

/** Compteur « Quiz maîtrisés : 14 / 75 ». */
export function MasteryChip({ mastered }: { mastered: readonly string[] }) {
  const n = masteredCount(mastered);
  return (
    <span className="chip mastery" title="Questions du Conseil de crise réussies au moins une fois">
      🎓 Quiz maîtrisés : <b>{n} / {QUIZ_TOTAL}</b>
    </span>
  );
}

export function Notebook({ save, onClose, onReset }: Props) {
  const [confirm, setConfirm] = useState(false);
  const n = masteredCount(save.mastered);
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label="Carnet de copie">
      <div className="screen card notebook">
        <header className="screen-head">
          <span className="big-emoji" aria-hidden="true">
            📓
          </span>
          <div>
            <h2>Carnet de copie</h2>
            <p className="muted">Les notions débloquées à chaque rebirth, par niveau</p>
          </div>
          <button className="btn btn-icon" onClick={onClose} aria-label="Fermer le carnet">
            ✕
          </button>
        </header>

        <div className="mastery-row">
          <MasteryChip mastered={save.mastered} />
          <progress className="mastery-bar" max={QUIZ_TOTAL} value={n} aria-label={`Quiz maîtrisés : ${n} sur ${QUIZ_TOTAL}`} />
        </div>

        {LEVEL_ORDER.map((id) => {
          const m = levelMeta(id);
          const items = save.notebook.filter((e) => e.level === id);
          return (
            <section key={id} className={`nb-level${items.length === 0 ? ' nb-locked' : ''}`}>
              <h3>
                {m.emoji} {m.tag} · {m.name} <small>{m.era}</small>
              </h3>
              {items.length === 0 ? (
                <p className="muted small">🔒 Gagne ce niveau pour débloquer ses puces.</p>
              ) : (
                <ul className="bullets">
                  {items.map((e) => (
                    <li key={e.id}>
                      {e.text}
                      <small> · {e.ref}</small>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}

        <footer className="nb-reset">
          {!confirm ? (
            <button className="btn-link" onClick={() => setConfirm(true)}>
              Réinitialiser la progression
            </button>
          ) : (
            <div className="nb-confirm" role="alertdialog" aria-label="Confirmer la réinitialisation">
              <p className="small">Effacer niveaux débloqués, scores, carnet et quiz maîtrisés ? Cette action est définitive.</p>
              <div className="screen-actions">
                <button
                  className="btn danger"
                  onClick={() => {
                    onReset();
                    setConfirm(false);
                  }}
                >
                  Oui, tout effacer
                </button>
                <button className="btn" onClick={() => setConfirm(false)}>
                  Annuler
                </button>
              </div>
            </div>
          )}
        </footer>
      </div>
    </div>
  );
}
