// Main de cartes « sorts » : emplacements actifs (anneau de durée), cartes en main, recharge visible par un anneau.

import { CARDS } from '../engine';
import type { CardId, GameState } from '../engine';
import { GLOBAL } from '../engine';
import { cardTip } from '../game/levers';
import type { Msg } from '../game/useGame';
import { Icon } from './Icon';
import { Tip } from './Tip';

function Ring({ frac, cls }: { frac: number; cls?: string }) {
  const r = 17;
  const c = 2 * Math.PI * r;
  return (
    <svg className={`ring ${cls ?? ''}`} viewBox="0 0 40 40" aria-hidden="true">
      <circle cx="20" cy="20" r={r} className="ring-bg" />
      <circle cx="20" cy="20" r={r} className="ring-fg" strokeDasharray={`${c * Math.max(0, Math.min(1, frac))} ${c}`} transform="rotate(-90 20 20)" />
    </svg>
  );
}

export function CardHand({ game, dispatch }: { game: GameState; dispatch: (m: Msg) => void }) {
  const { hand, active, slots, cooldown } = game.cards;
  const full = active.length >= slots;
  const tiles: CardId[] = hand;
  return (
    <div className="hand card" role="group" aria-label="Cartes sorts">
      <div className="card-head">
        <Icon name="cards" size={16} /> Cartes « sorts »
      </div>
      <div className="slots" aria-label={`${active.length} emplacement(s) actif(s) sur ${slots}`}>
        {Array.from({ length: slots }, (_, i) => {
          const a = active[i];
          if (!a) return <span key={i} className="slot empty" aria-label="Emplacement libre" />;
          const def = CARDS[a.id];
          const frac = a.remaining < 0 ? 1 : a.remaining / Math.max(1, def.duration);
          return (
            <Tip key={a.id} text={`${def.badge} — ${cardTip(a.id)}`} tapToggle className="slot-tip">
              <span className="slot active" role="img" aria-label={`${def.name} en cours`}>
                <Ring frac={frac} />
                <b>{a.id}</b>
              </span>
            </Tip>
          );
        })}
      </div>
      <div className="tiles">
        {tiles.length === 0 && <span className="muted hint-empty">Réponds au quiz : 1 carte</span>}
        {tiles.map((id) => {
          const def = CARDS[id];
          const cd = cooldown[id] ?? 0;
          const blocked = cd > 0 || (def.duration !== 0 && full);
          return (
            <Tip key={id} text={`${def.name} — ${cardTip(id)}`} className="tile-tip">
              <button className="tile" disabled={blocked} onClick={() => dispatch({ type: 'card', card: id })} aria-label={`Jouer la carte ${def.name}`}>
                {cd > 0 && <Ring frac={cd / GLOBAL.cardCooldown} cls="cool" />}
                <span className="tile-id">{id}</span>
                <span className="tile-name">{def.badge}</span>
              </button>
            </Tip>
          );
        })}
      </div>
    </div>
  );
}
