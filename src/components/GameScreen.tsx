// Écran de jeu : assemble HUD, scène centrale, panneau droit, leviers, cartes, quiz et écrans de fin.
// Aucune formule économique ici : tout vient du moteur (src/engine/) via useGame.

import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import type { Difficulty, GameState, LevelId } from '../engine';
import { useCompact } from '../game/hooks';
import { levelMeta } from '../game/levelMeta';
import { pickQuestion } from '../game/quiz';
import { useGame } from '../game/useGame';
import { AlertsPanel } from './AlertsPanel';
import { CardHand } from './CardHand';
import { DateBand } from './DateBand';
import { KpiBar } from './KpiBar';
import { LeverBar } from './LeverBar';
import { France1945Chart, GermanyChart, RomeChart } from './MiniCharts';
import { PhillipsPanel } from './PhillipsPanel';
import { QuizCard } from './QuizCard';
import { RebirthCard } from './RebirthCard';
import { sceneCuesOf } from '../scene/mappings';
import { DefeatScreen, RebirthScreen } from './Screens';
import { Toasts } from './Toasts';

// Three.js (≈ 600 ko) n'est chargé qu'à l'entrée en partie : l'accueil reste léger.
const SceneViewport = lazy(() => import('./SceneViewport').then((m) => ({ default: m.SceneViewport })));

interface Props {
  level: LevelId;
  difficulty: Difficulty;
  onExit: () => void;
  onRetry: () => void;
  onNext: (id: LevelId) => void;
  onVictory: (game: GameState) => void;
  /** Questions déjà maîtrisées (sauvegarde) et rappel quand une nouvelle est réussie. */
  mastered: readonly string[];
  onMastered: (id: string) => void;
  onNotebook: () => void;
}

type Drawer = 'levers' | 'panel' | 'cards' | null;

/** Publie la position d'un bord de la barre haute / basse en variable CSS sur `.game` (scène et tiroirs s'y calent). */
function useCssEdge(ref: React.RefObject<HTMLElement | null>, root: React.RefObject<HTMLElement | null>, name: string, edge: 'top' | 'bottom'): void {
  useLayoutEffect(() => {
    const el = ref.current;
    const host = root.current;
    if (!el || !host) return;
    const set = (): void => {
      const r = el.getBoundingClientRect();
      host.style.setProperty(name, `${Math.ceil(edge === 'top' ? r.bottom : window.innerHeight - r.top)}px`);
    };
    set();
    const ro = new ResizeObserver(set);
    ro.observe(el);
    window.addEventListener('resize', set);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', set);
    };
  });
}

export function GameScreen({ level, difficulty, onExit, onRetry, onNext, onVictory, mastered, onMastered, onNotebook }: Props) {
  const meta = useMemo(() => levelMeta(level), [level]);
  const [ui, dispatch] = useGame(level, difficulty, mastered);
  const compact = useCompact();
  const [drawer, setDrawer] = useState<Drawer>(null);
  const root = useRef<HTMLDivElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const reported = useRef(false);
  const g = ui.game;

  useCssEdge(top, root, '--top-h', 'top');
  useCssEdge(bottom, root, '--bottom-h', 'bottom');

  useEffect(() => {
    if (g.outcome.status === 'victory' && !reported.current) {
      reported.current = true;
      onVictory(g);
    }
  }, [g, onVictory]);

  const answered = ui.quizAnswer;
  useEffect(() => {
    if (answered?.correct) onMastered(answered.question.id);
  }, [answered, onMastered]);

  useEffect(() => {
    if (!compact) setDrawer(null);
  }, [compact]);

  const question = g.quizTrigger ? pickQuestion(g.level, g.quizTrigger, ui.asked, ui.mastered) : null;
  const over = g.outcome.status !== 'playing';
  const panel =
    meta.panel === 'phillips' ? <PhillipsPanel game={g} meta={meta} dispatch={dispatch} /> : meta.panel === 'rome' ? <RomeChart game={g} /> : meta.panel === 'germany' ? <GermanyChart game={g} /> : <France1945Chart game={g} />;
  const cues = useMemo(() => sceneCuesOf(g), [g]);
  const hasCards = g.cards.hand.length > 0 || g.cards.active.length > 0;
  const style = { '--tint': meta.tint } as CSSProperties;

  return (
    <div ref={root} className={`game${compact ? ' compact' : ''}`} style={style} data-level={level}>
      <Suspense fallback={<div className="scene" aria-hidden />}>
        <SceneViewport levelId={level} signals={g.visualSignals} paused={!ui.playing} priceIndex={Math.exp(g.macro.logP)} cues={cues} />
      </Suspense>

      <div className="hud">
        <div ref={top} className="hud-top">
          <DateBand ui={ui} meta={meta} dispatch={dispatch} onMenu={onExit} />
          <KpiBar game={g} compact={compact} meta={meta} />
        </div>
        <div className="hud-left">
          <AlertsPanel game={g} frozeOnce={ui.frozeOnce} />
        </div>
        {!compact && (
          <aside className="hud-right">
            {panel}
            <CardHand game={g} dispatch={dispatch} />
            <RebirthCard game={g} />
          </aside>
        )}
        {!compact && (
          <div ref={bottom} className="hud-bottom">
            <LeverBar game={g} dispatch={dispatch} />
          </div>
        )}
      </div>

      {compact && (
        <>
          <aside className={`drawer drawer-right${drawer === 'panel' ? ' open' : ''}`} aria-hidden={drawer !== 'panel'} inert={drawer !== 'panel'}>
            <button className="btn btn-icon drawer-close" onClick={() => setDrawer(null)} aria-label="Fermer le panneau">
              ✕
            </button>
            {panel}
            <RebirthCard game={g} />
          </aside>
          <aside className={`drawer drawer-bottom drawer-cards${drawer === 'cards' ? ' open' : ''}`} aria-hidden={drawer !== 'cards'} inert={drawer !== 'cards'}>
            <button className="btn btn-icon drawer-close" onClick={() => setDrawer(null)} aria-label="Fermer les cartes">
              ✕
            </button>
            <CardHand game={g} dispatch={dispatch} />
          </aside>
          <aside className={`drawer drawer-bottom${drawer === 'levers' ? ' open' : ''}`} aria-hidden={drawer !== 'levers'} inert={drawer !== 'levers'}>
            <button className="btn btn-icon drawer-close" onClick={() => setDrawer(null)} aria-label="Fermer les leviers">
              ✕
            </button>
            <LeverBar game={g} dispatch={dispatch} />
          </aside>
          <div ref={bottom} className="dock">
            <div className="dock-row">
              <button className="btn dock-btn" aria-expanded={drawer === 'levers'} onClick={() => setDrawer((d) => (d === 'levers' ? null : 'levers'))}>
                🎛️ Leviers
              </button>
              <button className="btn dock-btn" aria-expanded={drawer === 'panel'} onClick={() => setDrawer((d) => (d === 'panel' ? null : 'panel'))}>
                {meta.hasPhillips ? '📈 Phillips' : '📊 Graphique'}
              </button>
              <button className="btn dock-btn" aria-expanded={drawer === 'cards'} onClick={() => setDrawer((d) => (d === 'cards' ? null : 'cards'))} aria-label={`Cartes sorts : ${g.cards.hand.length} en main`}>
                🃏 Cartes{hasCards && <span className="count">{g.cards.hand.length + g.cards.active.length}</span>}
              </button>
            </div>
          </div>
        </>
      )}

      <Toasts toasts={ui.toasts} />

      {!over && (g.quizTrigger || ui.quizAnswer) && (
        <QuizCard
          trigger={g.quizTrigger}
          question={question}
          answer={ui.quizAnswer}
          onPick={(i) => dispatch({ type: 'answer', picked: i })}
          onContinue={() => dispatch({ type: 'resume' })}
        />
      )}

      {g.outcome.status === 'victory' && <RebirthScreen game={g} onMap={onExit} onRetry={onRetry} onNext={onNext} onNotebook={onNotebook} />}
      {g.outcome.status === 'defeat' && <DefeatScreen game={g} onMap={onExit} onRetry={onRetry} />}
    </div>
  );
}
