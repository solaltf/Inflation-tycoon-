// Contrat d'un niveau : paramètres, leviers, état initial, dynamique mensuelle, conditions de fin.

import type { CardMods } from '../cards';
import type {
  CardId,
  Difficulty,
  GameState,
  LevelId,
  LeverDef,
  Macro,
  PhillipsView,
  VisualSignals,
} from '../types';

export interface PopParams {
  anchor: number; // ⚙️ popularité vers laquelle l'opinion revient
  recovery: number; // ⚙️ vitesse de retour mensuelle
  aPi: number; // ⚙️ colère par unité de ln(1 + inflation perçue excédentaire)
  piTolerance: number; // ⚙️
  aU: number; // ⚙️ colère par point de chômage excédentaire
  uTolerance: number; // ⚙️
  aS: number; // ⚙️ colère quand S = 100
}

export interface LevelContext {
  readonly prev: GameState;
  readonly draft: GameState;
  readonly mods: CardMods;
  readonly lucas: boolean;
  /** Index (0-based) du mois simulé et sa date. */
  readonly tSim: number;
  readonly year: number;
  readonly month: number;
  readonly freezeActive: boolean;
  /** Choc d'offre aléatoire du mode lucasShocks (0 sinon). */
  readonly randomShock: number;
  popDelta(x: number): void;
  event(code: string, label: string): void;
  /** Applique le blocage éventuel (E11) à l'inflation latente annualisée ; met à jour π, π_m, log P, S. */
  realize(piLatent: number): number;
  /** Version mensuelle (Allemagne) : inflation latente mensuelle → réalisée mensuelle. */
  realizeMonthly(piLatentM: number): number;
  /** Valeur d'un champ du mois tSim − L (ou de l'état initial). */
  lag(field: 'rE' | 'i' | 'gap' | 'pi' | 'u', L: number): number;
  lagExt(field: string, L: number): number;
  /** Pénalité d'activité due à la pénurie (γ_S·S/100). */
  shortageDrag(): number;
}

export interface OutcomeCheck {
  status: 'victory' | 'defeat';
  cause: string;
}

export interface AlertCandidate {
  code: string;
  severity: 'critical' | 'warning';
  label: string;
}

export interface LevelInit {
  macro: Partial<Macro>;
  ext: Record<string, number>;
  flags?: Record<string, number>;
}

export interface LevelDef {
  id: LevelId;
  title: string;
  start: { year: number; month: number };
  months: number;
  seed: number;
  cardSlots: number;
  cardPool: CardId[];
  /** Mode Lucas applicable (niveaux dotés d'une courbe de Phillips). */
  lucasApplicable: boolean;
  usesSacrifice: boolean;
  sacrificeReference: { production: number; unemployment: number } | null;
  historicalRef: string;
  pop: PopParams;
  levers: LeverDef[];
  init(difficulty: Difficulty): LevelInit;
  dynamics(ctx: LevelContext): void;
  /** Effet d'un levier ponctuel (validé : disponible, non utilisé). Peut lever une EngineError. */
  onTrigger?(state: GameState, lever: string, emit: (code: string, label: string) => void): void;
  /** Effet instantané d'une carte (ex. C7 Rentenmark). */
  onCard?(state: GameState, card: CardId, emit: (code: string, label: string) => void): void;
  /** Met à jour les séries (streaks) et renvoie l'issue propre au niveau, ou null. */
  evaluate(state: GameState): OutcomeCheck | null;
  alerts(state: GameState): AlertCandidate[];
  signals(state: GameState): Partial<VisualSignals>;
  phillips(state: GameState): Omit<PhillipsView, 'player'> | null;
}
