// Point d'entrée public du moteur (logique économique pure : aucune dépendance React, Three.js ou DOM).

export * from './types';
export { EngineError } from './errors';
export type { EngineErrorCode } from './errors';
export { createGame, simulate } from './game';
export type { GameOptions, Strategy, SimulationResult } from './game';
export { advance, applyAction, step } from './step';
export { getLevel, LEVEL_ORDER } from './levels/index';
export type { LevelDef } from './levels/types';
export { CARDS, isCardActive } from './cards';
export { objectiveOf } from './objective';
export { addMonths } from './math';
export type { CardDef } from './cards';
export { GLOBAL, VOLCKER_SACRIFICE } from './params/global';
