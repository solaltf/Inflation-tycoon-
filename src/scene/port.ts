// Quai maritime / terminal logistique procédural (N5 port industriel, N7 terminal de chaînes de valeur).
// Construit dans un repère local : le quai court le long de l'axe X local, la terre est du côté z local < QUAY,
// l'eau du côté z local > QUAY. Le repère est ensuite pivoté pour poser le port sur un bord de la carte.
// Les portiques (structure) et piles de conteneurs sont fusionnés ; chariots et cargos sont animés (actorsExtra.ts).

import { shade } from './buildings';
import { CONTAINER_COLORS } from './actorsExtra';
import type { GeoBuilder } from './kit';
import type { CityOut } from './types';

const GANTRY_H = 10.6;
const GANTRY_REACH = 15;

export interface HarborOpts {
  /** Bord de la carte occupé : −z (haut-droite à l'écran) ou −x (haut-gauche). */
  side: '-z' | '-x';
  /** Distance du centre de la carte à la ligne d'eau : la rue de ceinture (±30 ou ±50) borde le terre-plein. */
  quay: number;
  style: 'maritime' | 'logistics';
  rnd: () => number;
  out: CityOut;
  water: string;
  waterLight: string;
  apron: string;
  gantry: string;
  hulls: string[];
  /** Positions (x local) des portiques ; les deux premiers ont un cargo à quai. */
  gantryX: number[];
}

const rotOf = (side: HarborOpts['side']): number => (side === '-z' ? Math.PI : -Math.PI / 2);

/** Repère local → monde (rotation Y). */
export function toWorld(side: HarborOpts['side'], lx: number, lz: number): { x: number; z: number } {
  const r = rotOf(side);
  return { x: lx * Math.cos(r) + lz * Math.sin(r), z: -lx * Math.sin(r) + lz * Math.cos(r) };
}

/** Pile de conteneurs (longueur le long de X local). */
function stack(b: GeoBuilder, x: number, z: number, nx: number, nz: number, layers: number, rnd: () => number): void {
  for (let ix = 0; ix < nx; ix++) {
    for (let iz = 0; iz < nz; iz++) {
      const h = 1 + Math.floor(rnd() * layers);
      const col = CONTAINER_COLORS[Math.floor(rnd() * CONTAINER_COLORS.length)] ?? '#5b86c4';
      for (let k = 0; k < h; k++) {
        const px = x + ix * 3.15;
        const pz = z + iz * 1.32;
        b.box(px, 0.2 + k * 1.2, pz, 3.0, 1.18, 1.2, k % 2 === 0 ? col : shade(col, 0.1));
        // nervures de tôle ondulée (face visible)
        for (let r = -4; r <= 4; r += 2) b.box(px + r * 0.3, 0.2 + k * 1.2, pz + 0.61, 0.06, 1.18, 0.03, shade(col, -0.18));
      }
    }
  }
}

/** Structure d'un portique à conteneurs (pieds, poutres, flèche à la mer, cabine) ; le chariot est animé à part. */
function gantryFrame(b: GeoBuilder, x: number, color: string, RAIL_LAND: number, RAIL_SEA: number): void {
  const steel = shade(color, -0.12);
  for (const sx of [-2.5, 2.5]) {
    for (const lz of [RAIL_LAND, RAIL_SEA]) {
      b.box(x + sx, 0.2, lz, 0.55, GANTRY_H - 0.2, 0.55, color);
      b.box(x + sx, 0.2, lz, 0.9, 0.35, 0.9, '#4c5560');
    }
    // traverses de portique
    b.box(x + sx, 3.2, (RAIL_LAND + RAIL_SEA) / 2, 0.3, 0.3, RAIL_SEA - RAIL_LAND, steel);
    b.box(x + sx, 7.0, (RAIL_LAND + RAIL_SEA) / 2, 0.3, 0.3, RAIL_SEA - RAIL_LAND, steel);
  }
  // poutres de roulement sur toute la portée
  const mid = RAIL_LAND + GANTRY_REACH / 2 - 1.2;
  for (const sx of [-0.55, 0.55]) b.box(x + sx, GANTRY_H - 0.35, mid, 0.5, 0.7, GANTRY_REACH + 2.4, color);
  b.box(x, GANTRY_H + 0.2, mid, 1.9, 0.12, GANTRY_REACH + 2.4, steel);
  // portiques transversaux et haubans de flèche
  for (let k = 0; k < 4; k++) b.box(x, GANTRY_H - 0.1, RAIL_SEA + 1.6 + k * 3.4, 1.9, 0.14, 0.14, steel);
  b.box(x, GANTRY_H + 0.2, RAIL_LAND - 1.4, 5.8, 0.4, 0.5, color);
  // cabine de machines et de conduite
  b.box(x, GANTRY_H + 0.35, RAIL_LAND - 0.2, 2.8, 1.4, 2.4, shade(color, 0.12));
  b.panel(x, GANTRY_H + 1.05, RAIL_LAND + 1.01, 2.2, 0.55, 'z', '#a9c6da');
  b.box(x + 3.2, 0.2, RAIL_LAND + 1.7, 0.4, 0.2, 5.4, '#4c5560');
}

export function buildHarbor(b: GeoBuilder, o: HarborOpts): void {
  const { rnd, out } = o;
  const QUAY = o.quay;
  const RAIL_LAND = QUAY - 5.1;
  const RAIL_SEA = QUAY - 1.2;
  b.push(0, 0, 0, rotOf(o.side));
  // eau (grande dalle, surface au-dessus des marquages de la chaussée) + reflets pastel
  b.box(0, -0.04, QUAY + 150, 700, 0.1, 300, o.water);
  for (let k = 0; k < 90; k++) {
    const lx = (rnd() * 2 - 1) * 110;
    const lz = QUAY + 3 + rnd() * 70;
    b.panel(lx, 0.07, lz, 2.2 + rnd() * 3.4, 0.12, 'y', o.waterLight);
  }
  // quai : terre-plein, bordure, bollards, rails des portiques
  b.box(0, 0, (RAIL_LAND - 5.3 + QUAY) / 2, 150, 0.2, QUAY - (RAIL_LAND - 5.3), o.apron);
  b.box(0, 0.12, QUAY + 0.2, 150, 0.3, 0.7, shade(o.apron, -0.16));
  for (let x = -70; x <= 70; x += 7) b.cyl(x, 0.2, QUAY - 0.5, 0.18, 0.5, '#4c5560', 6);
  for (const lz of [RAIL_LAND, RAIL_SEA]) b.box(0, 0.2, lz, 150, 0.06, 0.18, '#6a727c');
  if (o.style === 'logistics') {
    // voies ferrées parallèles au quai, terminal rail-route
    for (const lz of [QUAY - 7.2, QUAY - 6.0]) b.box(0, 0.2, lz, 150, 0.05, 0.14, '#6a727c');
    for (let x = -72; x < 72; x += 1.2) b.box(x, 0.2, QUAY - 6.6, 0.34, 0.04, 1.9, '#9b8d7a');
  }
  // piles de conteneurs entre la route et les pieds de portique, laissant un couloir à chaque portique
  const sx = o.style === 'maritime' ? [-68, -50, -12, 4, 30, 52] : [-70, -48, -10, 8, 34, 56];
  for (const x0 of sx) {
    const skip = o.gantryX.some((g) => Math.abs(x0 + 5 - g) < 7.5);
    if (skip) continue;
    stack(b, x0, QUAY - 9.3, 3, o.style === 'logistics' ? 1 : 2, o.style === 'logistics' ? 3 : 4, rnd);
  }
  // portiques
  const world: CityOut['gantries'] = [];
  for (const gx of o.gantryX) {
    gantryFrame(b, gx, o.gantry, RAIL_LAND, RAIL_SEA);
    const w = toWorld(o.side, gx, 0);
    world.push({ x: w.x, z: w.z, rotY: rotOf(o.side), reach: RAIL_LAND + GANTRY_REACH - 1, h: GANTRY_H });
  }
  if (o.style === 'maritime') {
    // phare au bout de la jetée
    b.box(-66, 0.1, QUAY + 12, 3.2, 0.3, 26, o.apron);
    b.cyl(-66, 0.4, QUAY + 24, 0.9, 5.2, '#f6f2ea', 10);
    b.cyl(-66, 3.0, QUAY + 24, 0.95, 1.1, '#d9534f', 10);
    b.cyl(-66, 5.6, QUAY + 24, 0.55, 0.9, '#ffe9a8', 8);
    b.cone(-66, 6.5, QUAY + 24, 0.8, 0.9, '#d9534f', 8);
  } else {
    // entrepôt frigorifique et cuves en bout de terminal
    b.box(-66, 0.2, QUAY - 5.5, 8, 4.2, 4.4, '#e6eaee');
    b.panel(-66, 4.5, QUAY - 5.5, 7.6, 4.0, 'y', '#5d86b4');
    b.cyl(66, 0.2, QUAY - 6, 1.6, 4.4, '#dde3e8', 12);
    b.cyl(66, 0.2, QUAY - 2.5, 1.6, 4.4, '#dde3e8', 12);
  }
  b.pop();

  // route maritime des cargos (repère monde) et amarrages sous les deux premiers portiques
  const yaw = rotOf(o.side);
  const ber = (lx: number): { x: number; z: number; yaw: number } => {
    const w = toWorld(o.side, lx, QUAY + 3.4);
    return { x: w.x, z: w.z, yaw };
  };
  const from = toWorld(o.side, -190, QUAY + 17);
  const to = toWorld(o.side, 190, QUAY + 17);
  out.ships = { berths: o.gantryX.slice(0, 2).map((x) => ber(x - 2)), from, to, hulls: o.hulls };
  out.gantries.push(...world);
}

/** Pieds d'éolienne : mât conique, nacelle ; le rotor est animé (Turbines). */
export function turbineTower(b: GeoBuilder, out: CityOut, x: number, z: number, hub: number, blade: number, yaw: number): void {
  b.cyl(x, 0.2, z, 0.9, 0.5, '#d9dde2', 10);
  b.cone(x, 0.7, z, 0.62, hub - 0.7, '#f1f4f6', 10);
  b.cyl(x, hub - 0.4, z, 0.36, 0.5, '#e3e8ec', 8);
  b.box(x, hub - 0.5, z, 0.9, 0.95, 2.0, '#eef1f4', yaw);
  out.turbines.push({ x, z, hub, blade, yaw });
}
