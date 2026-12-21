// Aperçu de QA (développement uniquement, exclu du build de production) :
//   ?preview=rebirth&level=us  ·  ?preview=defeat&level=uk
// Rejoue en un instant une partie scriptée du moteur et affiche l'écran de fin correspondant.

import { simulate } from '../engine';
import type { LevelId } from '../engine';
import { DefeatScreen, RebirthScreen } from '../components/Screens';
import { STRATEGIES } from '../engine/__tests__/strategies/index';
import { inaction } from '../engine/__tests__/strategies/helpers';

const COURSE: Record<LevelId, string> = {
  rome: 'romeCourse',
  germany: 'germanyCourse',
  france1945: 'france1945Course',
  uk: 'ukCourse',
  us: 'usCourse',
  france1983: 'france1983Course',
  japan: 'japanCourse',
  eurozone: 'eurozoneCourse',
};

export function Preview({ kind, level }: { kind: string; level: LevelId }) {
  const strat = kind === 'rebirth' ? STRATEGIES[level][COURSE[level]] : inaction;
  const { final } = simulate(level, strat ?? inaction);
  const noop = (): void => undefined;
  return kind === 'rebirth' ? <RebirthScreen game={final} onMap={noop} onRetry={noop} onNext={noop} /> : <DefeatScreen game={final} onMap={noop} onRetry={noop} />;
}
