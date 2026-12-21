// Erreurs explicites du moteur : un levier verrouillé ou indisponible n'est pas seulement masqué par l'UI.

export type EngineErrorCode =
  | 'UNKNOWN_LEVER'
  | 'LOCKED_LEVER'
  | 'LEVER_NOT_YET_AVAILABLE'
  | 'LEVER_KIND_MISMATCH'
  | 'ONESHOT_ALREADY_USED'
  | 'PRECONDITION_FAILED'
  | 'CARD_NOT_IN_HAND'
  | 'CARD_NOT_IN_POOL'
  | 'CARD_SLOTS_FULL'
  | 'CARD_COOLDOWN'
  | 'NO_QUIZ_PENDING'
  | 'GAME_OVER'
  | 'MODE_NOT_APPLICABLE';

export class EngineError extends Error {
  readonly code: EngineErrorCode;
  constructor(code: EngineErrorCode, message: string) {
    super(`${code}: ${message}`);
    this.code = code;
    this.name = 'EngineError';
  }
}
