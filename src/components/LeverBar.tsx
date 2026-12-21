// Barre de leviers : 4 groupes compacts (Monétaire, Budgétaire, Travail/Salaires, Structurel), badge-auteur + tooltip.

import { useState } from 'react';
import { getLevel } from '../engine';
import type { GameState, LeverDef, LeverGroup } from '../engine';
import { GROUP_LABEL, GROUP_ORDER, availableLabel, formatLever, isLeverOpen, leverEntry } from '../game/levers';
import type { Msg } from '../game/useGame';
import { Icon } from './Icon';
import type { IconName } from './Icon';
import { Tip } from './Tip';

const GROUP_SVG: Record<string, IconName> = { monetaire: 'bank', budgetaire: 'budget', travail: 'worker', structurel: 'tools' };

interface Props {
  game: GameState;
  dispatch: (m: Msg) => void;
}

function Lever({ game, def, dispatch, onFatal }: { game: GameState; def: LeverDef; dispatch: Props['dispatch']; onFatal: (d: LeverDef) => void }) {
  const entry = leverEntry(game.level, def.id);
  const value = game.levers[def.id] ?? def.initial;
  const open = isLeverOpen(game, def);
  const used = def.kind === 'oneshot' && (game.flags[`used_${def.id}`] ?? 0) === 1;
  const when = availableLabel(game.level, def);
  const locked = !open;
  const tip = def.locked ? (def.lockedReason ?? entry.tip) : locked && when ? `Disponible dès ${when}. ${entry.tip}` : entry.tip;
  const shown = formatLever(game.level, def, value);
  const step = def.id === 'policyRate' ? 0.0025 : (def.max - def.min) / (entry.fmt === 'amount' ? 40 : 100);

  return (
    <div className={`lever${locked ? ' locked' : ''}${def.fatal ? ' fatal' : ''}`}>
      <Tip text={tip} tapToggle className="lever-tip">
        <button className="badge" type="button" aria-label={`${def.badge} : ${tip}`}>
          {locked && <span aria-hidden="true">🔒 </span>}
          {def.badge}
        </button>
      </Tip>
      <div className="lever-ctl">
        {def.kind === 'range' && (
          <input
            type="range"
            className="slider"
            min={def.min}
            max={def.max}
            step={step}
            value={value}
            disabled={locked}
            aria-label={def.badge}
            aria-valuetext={shown}
            onChange={(e) => dispatch({ type: 'lever', lever: def.id, value: Number(e.target.value) })}
          />
        )}
        {def.kind === 'toggle' && (
          <button
            type="button"
            role="switch"
            aria-checked={value >= 0.5}
            aria-label={def.badge}
            className={`switch${value >= 0.5 ? ' on' : ''}`}
            disabled={locked}
            onClick={() => dispatch({ type: 'lever', lever: def.id, value: value >= 0.5 ? 0 : 1 })}
          >
            <i />
          </button>
        )}
        {def.kind === 'oneshot' && (
          <button
            type="button"
            className="btn btn-do"
            disabled={locked || used}
            onClick={() => (def.fatal ? onFatal(def) : dispatch({ type: 'trigger', lever: def.id }))}
          >
            {used ? '✓ Fait' : locked && when ? `Dès ${when}` : def.fatal ? 'Tenter' : 'Activer'}
          </button>
        )}
        {def.kind !== 'oneshot' && <output className="lever-value">{def.kind === 'toggle' ? '' : shown}</output>}
      </div>
    </div>
  );
}

export function LeverBar({ game, dispatch }: Props) {
  const [confirm, setConfirm] = useState<LeverDef | null>(null);
  const levers = getLevel(game.level).levers;
  const groups = GROUP_ORDER.map((g) => ({ g, items: levers.filter((l) => l.group === (g as LeverGroup)) })).filter((x) => x.items.length > 0);
  return (
    <div className="levers card" role="group" aria-label="Leviers de politique économique">
      {groups.map(({ g, items }) => (
        <section key={g} className={`lever-group g-${g}`} aria-label={GROUP_LABEL[g]}>
          <h3>
            <span className="group-icon">
              <Icon name={GROUP_SVG[g] ?? 'tools'} size={18} />
            </span>
            {GROUP_LABEL[g]}
          </h3>
          {items.map((d) => (
            <Lever key={d.id} game={game} def={d} dispatch={dispatch} onFatal={setConfirm} />
          ))}
        </section>
      ))}
      {confirm && (
        <div className="modal-back" role="presentation" onClick={() => setConfirm(null)}>
          <div className="confirm card" role="alertdialog" aria-modal="true" aria-label="Confirmer" onClick={(e) => e.stopPropagation()}>
            <p>
              <b>{confirm.badge}</b>
            </p>
            <p className="muted">{leverEntry(game.level, confirm.id).tip}</p>
            <div className="row">
              <button className="btn" autoFocus onClick={() => setConfirm(null)}>
                Annuler
              </button>
              <button
                className="btn danger"
                onClick={() => {
                  dispatch({ type: 'trigger', lever: confirm.id });
                  setConfirm(null);
                }}
              >
                Confirmer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
