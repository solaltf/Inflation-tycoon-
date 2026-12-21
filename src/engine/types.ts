// Types du moteur Inflation Tycoon : objets purs et sérialisables (JSON).
// Aucune dépendance à React, Three.js, au DOM, à Date.now() ou à Math.random().
// Pas de temps = 1 mois. Taux en fraction annualisée (0.143 = 14,3 %/an), sauf mention « _m » (mensuel).

export type LevelId =
  | 'rome'
  | 'germany'
  | 'france1945'
  | 'uk'
  | 'us'
  | 'france1983'
  | 'japan'
  | 'eurozone';

/** normal ; lucas = anticipations rationnelles (E2′, ×1,5) ; lucasShocks = Lucas + chocs aléatoires à graine fixe (×2). */
export type Difficulty = 'normal' | 'lucas' | 'lucasShocks';

export type LeverGroup = 'monetaire' | 'budgetaire' | 'travail' | 'structurel';

export type LeverKind = 'range' | 'toggle' | 'oneshot';

export interface LeverDef {
  id: string;
  group: LeverGroup;
  /** Badge-auteur `Auteur · mot-clé` (2-3 mots, charte §5 des specs). */
  badge: string;
  kind: LeverKind;
  min: number;
  max: number;
  initial: number;
  /** Déclencher ce levier provoque une défaite immédiate (ex. dévaluation dans le SME) : l'UI demande confirmation. */
  fatal?: boolean;
  /** Levier présent mais verrouillé (ex. dévaluation externe dans le SME) : le moteur lève une erreur. */
  locked?: boolean;
  lockedReason?: string;
  /** Premier mois (index t) où le levier est utilisable. */
  availableFrom?: number;
}

export type CardId = 'C1' | 'C2' | 'C3' | 'C4' | 'C5' | 'C6' | 'C7' | 'C8' | 'C9' | 'C10' | 'C11' | 'C12';

export type Action =
  | { type: 'setLever'; lever: string; value: number }
  | { type: 'trigger'; lever: string }
  | { type: 'playCard'; card: CardId }
  | { type: 'answerQuiz'; correct: boolean };

export interface Macro {
  /** Inflation réalisée du mois, annualisée (ex post, après blocage éventuel). */
  pi: number;
  /** Inflation latente du mois (avant blocage des prix), annualisée. */
  piLatent: number;
  /** Inflation mensuelle réalisée. */
  piM: number;
  /** Glissement annuel P_t / P_{t−12} − 1 (✅ π = (I_{t+n} − I_t)/I_t). */
  pi12: number;
  piCore: number;
  piMeasured: number;
  piPerceived: number;
  /** Inflation anticipée (annualisée). */
  piE: number;
  /** Crédibilité de la banque centrale [0 ; 1]. */
  C: number;
  u: number;
  uStar: number;
  /** Écart de production (fraction du PIB potentiel). */
  gap: number;
  g: number;
  gPot: number;
  i: number;
  /** Taux réel ex ante (1+i)/(1+πᵉ) − 1 : demande. */
  rE: number;
  /** Taux réel ex post (1+i^d)/(1+π) − 1 : dette. */
  r: number;
  debt: number;
  /** Déficit primaire / PIB (positif = déficit). */
  def: number;
  pop: number;
  /** Pénurie [0 ; 100]. */
  S: number;
  /** Choc d'offre (annualisé). */
  s: number;
  /** Log de l'indice des prix (base 0 au départ). */
  logP: number;
}

export interface MonthRecord {
  t: number;
  year: number;
  month: number;
  pi: number;
  piM: number;
  pi12: number;
  piCore: number;
  piE: number;
  u: number;
  uStar: number;
  gap: number;
  i: number;
  rE: number;
  r: number;
  debt: number;
  pop: number;
  S: number;
  C: number;
  logP: number;
  /** Variables propres au niveau (q, B, V, confiance…), pour les graphiques. */
  ext: Record<string, number>;
}

export type AlertSeverity = 'critical' | 'warning';

export interface Alert {
  code: string;
  severity: AlertSeverity;
  /** Libellé court (≤ 4 mots), jamais de chiffre ⚙️. */
  label: string;
  since: number;
}

export interface GameEvent {
  t: number;
  code: string;
  label: string;
}

export interface QuizTrigger {
  id: string;
  t: number;
  reason: 'periodic' | 'critical';
  /** Notion visée (code d'alerte ou thème du niveau) pour choisir la question. */
  topic: string;
}

export interface ActiveCard {
  id: CardId;
  /** Mois restants (Infinity interdit : −1 = permanent). */
  remaining: number;
}

export interface CardsState {
  slots: number;
  hand: CardId[];
  active: ActiveCard[];
  cooldown: Partial<Record<CardId, number>>;
}

export interface VisualSignals {
  factorySmoke: number;
  protestLevel: number;
  shortageLevel: number;
  frostLevel: number;
  marczewskiLoopIntensity: number;
  velocitySpeed: number;
  constructionActivity: number;
}

export type PhillipsMode = 'none' | 'salaires' | 'friedman' | 'lucas' | 'geerolf-fixe' | 'geerolf-flexible';

export interface PhillipsPoint {
  u: number;
  pi: number;
}

export interface PhillipsView {
  available: boolean;
  mode: PhillipsMode;
  player: PhillipsPoint;
  /** Courbe de court terme courante (échantillonnée). */
  shortRun: PhillipsPoint[];
  /** Pente effective de court terme (valeur absolue). */
  slope: number;
  /** Abscisse de la verticale de long terme (u*). */
  longRunU: number;
  nairu: number;
  /** NAWRU (Royaume-Uni uniquement), sinon null. */
  nawru: number | null;
  geerolf: GeerolfView | null;
}

/** Décomposition de Geerolf (2021) : courbe agrégée, non-échangeables (Phillips vérifiée), échangeables (aplatie). */
export interface GeerolfView {
  regime: 'fixe' | 'flexible';
  kappaT: number;
  aggregateSlope: number;
  slopeNonTradables: number;
  slopeTradables: number;
  curves: { aggregate: PhillipsPoint[]; nonTradables: PhillipsPoint[]; tradables: PhillipsPoint[] };
}

/** Une condition de victoire du niveau (lecture seule, pour la barre d'objectif de l'interface). */
export interface ObjectiveCheck {
  id: string;
  /** Libellé court (≤ 3 mots). */
  label: string;
  ok: boolean;
  /** Valeur courante et cible, dans l'unité de `unit` (pct : fraction ; pb : points de base ; idx/pt : nombre brut). */
  value: number;
  target: number;
  unit: 'pct' | 'idx' | 'pt' | 'pb' | 'mds' | 'flag';
  /** Borne haute pour `dir: 'band'` (value ∈ [target ; target2]). */
  target2?: number;
  /** min : value ≥ target ; max : value ≤ target ; band : entre target et target2 ; flag : booléen. */
  dir: 'min' | 'max' | 'band' | 'flag';
  /** Avancement [0 ; 1] vers la cible depuis la valeur de départ. */
  progress: number;
}

export interface ObjectiveView {
  /** Titre court (≤ 4 mots). */
  title: string;
  checks: ObjectiveCheck[];
  /** Mois consécutifs requis (null si la victoire est immédiate) ; `have` ≤ `need`. */
  hold: { have: number; need: number } | null;
  /** Avancement global [0 ; 1] (1 = victoire imminente). */
  progress: number;
}

export type OutcomeStatus = 'playing' | 'victory' | 'defeat';

export interface Snapshot {
  t: number;
  year: number;
  month: number;
  pi12: number;
  piM: number;
  u: number;
  pop: number;
  debt: number;
  S: number;
  ext: Record<string, number>;
}

export interface SacrificeRatio {
  production: number | null;
  unemployment: number | null;
  disinflationPts: number;
}

export interface RebirthSummary {
  level: LevelId;
  status: OutcomeStatus;
  failureCause: string | null;
  snapshot: Snapshot;
  sacrifice: SacrificeRatio | null;
  /** Référence ✅ (Volcker : 1,14 / 0,71) quand le niveau en a une. */
  sacrificeReference: { production: number; unemployment: number } | null;
  scoreMultiplier: number;
  score: number;
  /** Identifiant du fichier de repères historiques (src/data/historical/<id>.json). */
  historicalRef: string;
}

export interface Outcome {
  status: OutcomeStatus;
  failureCause: string | null;
  snapshot: Snapshot | null;
  rebirth: RebirthSummary | null;
}

export interface Accumulators {
  /** Σ écart de production négatif (points·années). */
  sumNegGap: number;
  /** Σ (u − u*)⁺ (points·années). */
  sumUGap: number;
  piStart: number;
  piMin12: number;
  quizCorrect: number;
  quizTotal: number;
  lastQuizT: number;
  streaks: Record<string, number>;
}

export interface GameState {
  level: LevelId;
  difficulty: Difficulty;
  seed: number;
  rng: number;
  /** Mois écoulés depuis le départ (0 = état initial). */
  t: number;
  year: number;
  /** 0 = janvier. */
  month: number;
  macro: Macro;
  ext: Record<string, number>;
  levers: Record<string, number>;
  /** Leviers du mois précédent (mode Lucas : politique anticipée). */
  prevLevers: Record<string, number>;
  flags: Record<string, number>;
  freezeBacklog: number;
  /** État initial (avant le premier mois simulé), pour les retards et les glissements annuels. */
  base: MonthRecord;
  /** history[k] = mois simulé n° k (date de départ + k). */
  history: MonthRecord[];
  cards: CardsState;
  alerts: Alert[];
  eventsQueue: GameEvent[];
  quizTrigger: QuizTrigger | null;
  acc: Accumulators;
  visualSignals: VisualSignals;
  phillipsView: PhillipsView;
  outcome: Outcome;
}
