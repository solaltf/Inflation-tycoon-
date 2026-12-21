// Grille urbaine complète : routes (marquages, passages piétons), trottoirs surélevés, lots (place du marché,
// banque centrale, industrie, chantier, parcs, logements). Produit une géométrie statique fusionnée + les points
// d'intérêt (CityOut) utilisés par les acteurs animés et les bulles. Purement visuel.

import * as THREE from 'three';
import { lamp, park, shade, tree } from './buildings';
import { GeoBuilder, prng } from './kit';
import type { BlockCtx, BlockKind, CityOut, Theme, ThemeId } from './types';

/** Pas de la grille (lot + rue), largeur de chaussée, largeur de trottoir, nombre de lots de part et d'autre du centre. */
export const PITCH = 20;
export const ROAD = 6;
export const WALK = 1.4;
export const N = 3;
export const HALF = (N + 0.5) * PITCH + ROAD / 2;
/** Lignes de rue (axe) : ±10, ±30, ±50, ±70. */
export const ROAD_LINES: number[] = Array.from({ length: 2 * N + 2 }, (_, k) => (k - N - 0.5) * PITCH);

type Kind = BlockKind;

function kindOf(i: number, j: number): Kind {
  if (i === 0 && j === 0) return 'market';
  if (i === 0 && j === -1) return 'bank';
  if (i === -1 && j === 0) return 'signature';
  if ((i === -1 && j === 1) || (i === -2 && j === 1)) return 'industry';
  if (i === 1 && j === 0) return 'construction';
  if ((i === 1 && j === 1) || (i === -2 && j === 2) || (i === 2 && j === -2) || (i === -3 && j === -3) || (i === 3 && j === 2)) return 'park';
  return 'filler';
}

export function emptyOut(): CityOut {
  return {
    chimneys: [],
    anchors: {},
    goods: [],
    plaza: { x0: -4.6, z0: -4.6, x1: 4.6, z1: 4.6 },
    protest: { x: 0, z: -9.6, face: Math.PI / 2 },
    queue: { x: 4.9, z: -3.8, dx: 0, dz: 1 },
    cranes: [],
    barrowLoop: [],
    tractorSpots: [],
    tractorEntry: { x: 46, z: -11.4 },
    edict: null,
    gantries: [],
    turbines: [],
    ships: null,
    rebuild: [],
  };
}

function roads(b: GeoBuilder, t: Theme): void {
  const p = t.palette;
  const L = HALF * 2;
  // dalle de chaussée sous toute la ville
  b.box(0, -0.05, 0, L, 0.06, L, p.road);
  if (t.roads === 'stone') {
    // dallage clair : joints espacés
    for (const zk of ROAD_LINES) {
      for (let s = -HALF; s < HALF; s += 2.2) {
        b.panel(s, 0.02, zk, 0.08, ROAD - 0.4, 'y', shade(p.road, -0.08));
        b.panel(zk, 0.02, s, ROAD - 0.4, 0.08, 'y', shade(p.road, -0.08));
      }
    }
    return;
  }
  const isect = (v: number): boolean => ROAD_LINES.some((r) => Math.abs(v - r) < ROAD / 2 + 1.6);
  for (const zk of ROAD_LINES) {
    // pointillés d'axe
    for (let s = -HALF + 1; s < HALF - 1; s += 3) {
      if (isect(s)) continue;
      if (t.roads === 'asphalt') {
        b.panel(s, 0.02, zk, 1.4, 0.16, 'y', p.roadLine);
        b.panel(zk, 0.02, s, 0.16, 1.4, 'y', p.roadLine);
      } else {
        // pavés : rails de tramway sombres sur l'axe
        b.panel(s, 0.02, zk - 0.6, 3.05, 0.1, 'y', shade(p.road, -0.35));
        b.panel(s, 0.02, zk + 0.6, 3.05, 0.1, 'y', shade(p.road, -0.35));
      }
    }
    if (t.roads !== 'asphalt') continue;
    // passages piétons de part et d'autre de chaque carrefour
    for (const xi of ROAD_LINES) {
      for (const side of [-1, 1]) {
        const cx = xi + side * (ROAD / 2 + 0.9);
        for (let k = 0; k < 6; k++) {
          const off = -ROAD / 2 + 0.55 + k * ((ROAD - 1.1) / 5);
          b.panel(cx, 0.025, zk + off, 1.4, 0.42, 'y', '#f7f7f2');
          b.panel(zk + off, 0.025, cx, 0.42, 1.4, 'y', '#f7f7f2');
        }
      }
    }
  }
}

function block(b: GeoBuilder, t: Theme, i: number, j: number, out: CityOut, rnd: () => number): void {
  const p = t.palette;
  const cx = i * PITCH;
  const cz = j * PITCH;
  const lot = PITCH - ROAD;
  const size = lot - 2 * WALK;
  const kind = t.layout?.(i, j) ?? kindOf(i, j);
  // lot libre : rempli par le décor de l'époque (quai, parc éolien…)
  if (kind === 'void') return;
  // trottoir surélevé + bordure
  b.box(cx, 0, cz, lot, 0.2, lot, p.sidewalk);
  b.box(cx, 0, cz, lot + 0.12, 0.12, lot + 0.12, p.curb);
  // lot
  const lotColor = kind === 'market' ? p.plaza : kind === 'industry' || kind === 'construction' ? p.plaza2 : p.grass;
  b.box(cx, 0.2, cz, size, 0.02, size, lotColor);
  const ctx: BlockCtx = { cx, cz, size, out, rnd };
  switch (kind) {
    case 'market':
      market(b, t, ctx);
      break;
    case 'bank':
      t.bank(b, ctx);
      break;
    case 'signature':
      t.signature(b, ctx);
      break;
    case 'industry':
      t.industry(b, ctx);
      break;
    case 'construction':
      (t.construction ?? ((bb, cc) => construction(bb, t, cc)))(b, ctx);
      break;
    case 'park':
      (t.park ?? ((bb, cc) => park(bb, cc, p)))(b, ctx);
      break;
    default:
      t.filler(b, ctx, Math.max(Math.abs(i), Math.abs(j)));
  }
  // mobilier de rue : réverbères aux angles, arbres d'alignement
  if (t.lamps) {
    for (const [sx, sz] of [
      [-1, -1],
      [1, 1],
    ] as const) {
      lamp(b, cx + sx * (lot / 2 - 0.5), cz + sz * (lot / 2 - 0.5), shade(p.trim, -0.6), '#fff4cf');
    }
  }
  if (kind !== 'market' && kind !== 'bank' && t.id !== 'rome') {
    for (let k = -1; k <= 1; k += 2) {
      if (rnd() < 0.75) tree(b, cx + k * 3.5, cz + lot / 2 - 0.6, 0.6, p, rnd);
      if (rnd() < 0.75) tree(b, cx + lot / 2 - 0.6, cz + k * 3.5, 0.6, p, rnd);
    }
  }
}

/** Place du marché centrale : dallage, étals rayés (2 rangées), fontaine/édicule, bancs. */
function market(b: GeoBuilder, t: Theme, c: BlockCtx): void {
  const p = t.palette;
  const { cx, cz, size } = c;
  // dallage en damier très doux
  const n = 6;
  const s = size / n;
  for (let a = 0; a < n; a++) for (let d = 0; d < n; d++) if ((a + d) % 2 === 0) b.panel(cx - size / 2 + s * (a + 0.5), 0.23, cz - size / 2 + s * (d + 0.5), s, s, 'y', p.plaza2);
  let k = 0;
  for (const row of [-2.6, 1.6]) {
    for (const col of [-3.2, 0, 3.2]) {
      t.stall(b, c, cx + col, cz + row, 0, k);
      k += 1;
    }
  }
  // édicule central (colonne / horloge / fontaine selon l'époque, couleur neutre)
  b.cyl(cx - 4.6, 0.22, cz + 4.6, 0.7, 0.3, p.stone, 10);
  b.cyl(cx - 4.6, 0.5, cz + 4.6, 0.18, 2.6, p.trim, 8);
  c.out.anchors['market'] = new THREE.Vector3(cx, 4.2, cz);
  c.out.anchors['stalls'] = new THREE.Vector3(cx + 3.2, 3.2, cz + 1.6);
  c.out.edict = new THREE.Vector3(cx - 4.6, 3.6, cz + 4.6);
}

/** Chantier : immeuble à moitié construit, échafaudage, palettes, grue (animée à part). */
function construction(b: GeoBuilder, t: Theme, c: BlockCtx): void {
  const p = t.palette;
  const { cx, cz } = c;
  const fh = 2.6;
  const floors = 3;
  // dalles et poteaux
  for (let f = 0; f <= floors; f++) b.box(cx - 1, 0.22 + f * fh, cz, 7, 0.22, 6, p.stone);
  for (let f = 0; f < floors; f++) {
    for (const [sx, sz] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ] as const) {
      b.box(cx - 1 + sx * 3.2, 0.44 + f * fh, cz + sz * 2.7, 0.35, fh - 0.22, 0.35, shade(p.stone, -0.1));
    }
  }
  // échafaudage côté visible
  for (let f = 0; f < floors + 1; f++) b.box(cx - 1, 0.3 + f * fh, cz + 3.4, 7.4, 0.08, 0.6, '#c9a46a');
  for (let k = -3; k <= 3; k += 1.5) b.box(cx - 1 + k, 0.22, cz + 3.6, 0.08, floors * fh + 0.6, 0.08, '#b58a4a');
  // palettes, sable
  b.box(cx + 3.6, 0.22, cz - 3.4, 1.6, 0.5, 1.2, '#c79d68');
  b.box(cx + 3.6, 0.72, cz - 3.4, 1.4, 0.4, 1.0, '#d9c3a0');
  b.cone(cx + 3.8, 0.22, cz + 3.6, 1.3, 1.0, '#e7d2a8', 8);
  // palissade
  b.box(cx, 0.22, cz + c.size / 2 - 0.15, c.size, 1.0, 0.12, '#f1c95b');
  c.out.cranes.push({ x: cx + 3.2, z: cz - 0.6, h: 15, jib: 10 });
  c.out.anchors['crane'] = new THREE.Vector3(cx + 3.2, 17, cz - 0.6);
}

export interface CityBuild {
  geometry: THREE.BufferGeometry;
  out: CityOut;
}

/** Graines de variété visuelle (aspect stable d'une partie à l'autre). */
const SEEDS: Record<ThemeId, number> = { rome: 301, germany: 1923, france1945: 1945, uk: 1958, us: 1980, france1983: 1983, japan: 1991, eurozone: 2015 };

export function buildCity(t: Theme, out: CityOut): CityBuild {
  const b = new GeoBuilder();
  const rnd = prng(SEEDS[t.id]);
  roads(b, t);
  for (let i = -N; i <= N; i++) for (let j = -N; j <= N; j++) block(b, t, i, j, out, rnd);
  t.decor(b, out, HALF);
  // boucle des brouettes : tour de la place puis aller-retour vers la banque (trottoirs)
  const w = PITCH / 2 - ROAD / 2 - WALK / 2;
  out.barrowLoop = [
    new THREE.Vector3(-w, 0.2, w),
    new THREE.Vector3(w, 0.2, w),
    new THREE.Vector3(w, 0.2, -PITCH + w),
    new THREE.Vector3(-w, 0.2, -PITCH + w),
  ];
  // places des tracteurs : sur la chaussée devant la banque (rue z = −10)
  out.tractorSpots = Array.from({ length: 8 }, (_, k) => ({ x: -9 + (k % 4) * 5.4 + (k >= 4 ? 2.4 : 0), z: -PITCH / 2 + (k >= 4 ? 1.5 : -1.3), face: k % 2 === 0 ? 0.25 : -0.2 }));
  return { geometry: b.build(), out };
}
