// Registre des stratégies scriptées par niveau.

import type { Strategy } from '../../game';
import type { LevelId } from '../../types';
import * as france1945 from './france1945';
import * as france1983 from './france1983';
import * as eurozone from './eurozone';
import * as germany from './germany';
import * as japan from './japan';
import * as rome from './rome';
import * as uk from './uk';
import * as us from './us';

export const STRATEGIES: Record<LevelId, Record<string, Strategy>> = {
  rome,
  germany,
  france1945,
  uk,
  us,
  france1983,
  japan,
  eurozone,
};
