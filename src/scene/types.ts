// Types partagés de la scène 3D (aucune dépendance au moteur hormis les identifiants et signaux en lecture seule).

import type * as THREE from 'three';
import type { GeoBuilder } from './kit';

export type ThemeId = 'rome' | 'germany' | 'us';

export interface Palette {
  /** Fond (ciel clair, jamais sombre). */
  sky: string;
  /** Campagne autour de la ville. */
  ground: string;
  grass: string;
  grass2: string;
  road: string;
  roadLine: string;
  sidewalk: string;
  curb: string;
  plaza: string;
  plaza2: string;
  walls: string[];
  roofs: string[];
  trim: string;
  window: string;
  door: string;
  brick: string;
  stone: string;
  foliage: string[];
  trunk: string;
  /** Paires de couleurs des auvents rayés. */
  awnings: [string, string][];
  people: string[];
  vehicles: string[];
  gold: string;
}

export interface ThemeLight {
  sun: string;
  sunIntensity: number;
  /** Direction d'où vient le soleil (vecteur non normalisé). */
  sunDir: [number, number, number];
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
}

/** Points d'intérêt produits par la construction de la ville (lus par les acteurs animés et les bulles). */
export interface CityOut {
  /** Sommets de cheminées d'usine (émetteurs de fumée). */
  chimneys: THREE.Vector3[];
  /** Ancres nommées (bulles DOM projetées) : market, bank, factory, homes, crane… */
  anchors: Record<string, THREE.Vector3>;
  /** Emplacements de marchandises sur les étals (se vident avec la pénurie). */
  goods: { pos: THREE.Vector3; color: string }[];
  /** Zone de flânerie de la place du marché (rectangle au sol). */
  plaza: { x0: number; z0: number; x1: number; z1: number };
  /** Point de rassemblement des manifestants et orientation (vers le bâtiment visé). */
  protest: { x: number; z: number; face: number };
  /** File d'attente (pénurie) : départ et direction. */
  queue: { x: number; z: number; dx: number; dz: number };
  /** Grues : pied et hauteur du mât. */
  cranes: { x: number; z: number; h: number; jib: number }[];
  /** Boucle de circulation des brouettes de billets (Allemagne). */
  barrowLoop: THREE.Vector3[];
  /** Places de stationnement des tracteurs devant la Fed (États-Unis) et point d'arrivée. */
  tractorSpots: { x: number; z: number; face: number }[];
  tractorEntry: { x: number; z: number };
  /** Édit / panneau sur le marché (Rome). */
  edict: THREE.Vector3 | null;
}

export interface BlockCtx {
  /** Centre du lot constructible. */
  cx: number;
  cz: number;
  /** Côté du lot constructible (hors trottoir). */
  size: number;
  out: CityOut;
  rnd: () => number;
}

export interface Theme {
  id: ThemeId;
  palette: Palette;
  light: ThemeLight;
  roads: 'stone' | 'cobble' | 'asphalt';
  lamps: boolean;
  vehicle: 'cart' | 'oldcar' | 'car';
  /** Banque centrale / institution monétaire (lot à l'est de la place). */
  bank: (b: GeoBuilder, c: BlockCtx) => void;
  /** Bâtiment-signature secondaire (lot au nord de la place). */
  signature: (b: GeoBuilder, c: BlockCtx) => void;
  /** Zone industrielle / ateliers (cheminées). */
  industry: (b: GeoBuilder, c: BlockCtx) => void;
  /** Lot ordinaire (logements, commerces, bureaux). */
  filler: (b: GeoBuilder, c: BlockCtx, ring: number) => void;
  /** Étal de marché (auvent rayé) centré en (x, z), orienté rotY. */
  stall: (b: GeoBuilder, c: BlockCtx, x: number, z: number, rotY: number, k: number) => void;
  /** Décor de bordure propre à l'époque (aqueduc, voie ferrée, parc…). */
  decor: (b: GeoBuilder, out: CityOut, half: number) => void;
}
