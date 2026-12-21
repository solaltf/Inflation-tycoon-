// Navigation : accueil (carte des niveaux) ↔ partie. Progression par rebirth, sauvegarde locale.

import { useCallback, useState } from 'react';
import type { Difficulty, GameState, LevelId } from './engine';
import { LEVEL_ORDER } from './engine';
import { GameScreen } from './components/GameScreen';
import { Home } from './components/Home';
import { Notebook } from './components/Notebook';
import { bulletsOf } from './components/Screens';
import { levelMeta } from './game/levelMeta';
import { defaultSave, loadSave, persist } from './game/storage';
import type { Save } from './game/storage';

interface Run {
  level: LevelId;
  difficulty: Difficulty;
  /** Incrémenté à chaque (re)lancement : remonte le composant de jeu avec un état neuf. */
  key: number;
}

export function App() {
  const [save, setSave] = useState<Save>(loadSave);
  const [run, setRun] = useState<Run | null>(null);
  const [book, setBook] = useState(false);

  const update = useCallback((patch: Partial<Save> | ((s: Save) => Save)) => {
    setSave((s) => {
      const next = typeof patch === 'function' ? patch(s) : { ...s, ...patch };
      persist(next);
      return next;
    });
  }, []);

  const start = useCallback(
    (level: LevelId): void => {
      // Le mode Lucas n'existe que pour les niveaux dotés d'une courbe de Phillips.
      const difficulty = levelMeta(level).hasPhillips ? save.difficulty : 'normal';
      setRun((r) => ({ level, difficulty, key: (r?.key ?? 0) + 1 }));
    },
    [save.difficulty],
  );

  const onMastered = useCallback(
    (id: string): void => {
      update((s) => (s.mastered.includes(id) ? s : { ...s, mastered: [...s.mastered, id] }));
    },
    [update],
  );

  const resetProgress = useCallback((): void => {
    update(defaultSave());
    setRun(null);
  }, [update]);

  const onVictory = useCallback(
    (g: GameState): void => {
      const rebirth = g.outcome.rebirth;
      if (!rebirth) return;
      update((s) => {
        const idx = LEVEL_ORDER.indexOf(g.level);
        const nextId = LEVEL_ORDER[idx + 1];
        const known = new Set(s.notebook.map((n) => n.id));
        const added = bulletsOf(g.level)
          .map((b, i) => ({ id: `${g.level}-${i}`, level: g.level, text: b.text, ref: b.ref }))
          .filter((n) => !known.has(n.id));
        return {
          ...s,
          unlocked: nextId && !s.unlocked.includes(nextId) ? [...s.unlocked, nextId] : s.unlocked,
          best: { ...s.best, [g.level]: Math.max(s.best[g.level] ?? 0, rebirth.score) },
          notebook: [...s.notebook, ...added],
        };
      });
    },
    [update],
  );

  const notebook = book ? <Notebook save={save} onClose={() => setBook(false)} onReset={resetProgress} /> : null;
  if (!run) {
    return (
      <>
        <Home save={save} onPlay={start} onChange={update} onOpenBook={() => setBook(true)} />
        {notebook}
      </>
    );
  }
  return (
    <>
      <GameScreen
        key={run.key}
        level={run.level}
        difficulty={run.difficulty}
        onExit={() => setRun(null)}
        onRetry={() => start(run.level)}
        onNext={start}
        onVictory={onVictory}
        mastered={save.mastered}
        onMastered={onMastered}
        onNotebook={() => setBook(true)}
      />
      {notebook}
    </>
  );
}
