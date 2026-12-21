// N2 — France, 1945-1948 (guerre & reconstruction) : ville de pierre claire et d'ardoise en cours de relèvement.
// Îlots éventrés entourés d'échafaudages, grues de reconstruction, place du marché sous tension, camions rares.
// Les étages manquants « repoussent » (acteur Rebuild) à mesure que la capacité productive O remonte (indice `rebuild`).

import * as THREE from 'three';
import { apartment, factory, house, shade, stall } from '../buildings';
import type { GeoBuilder } from '../kit';
import { pick } from '../kit';
import { STOREY } from '../actorsExtra';
import { flag, rubble, scaffold } from '../props';
import type { BlockCtx, CityOut, Palette, Theme } from '../types';

const P: Palette = {
  sky: '#f6eee6',
  ground: '#d9d1bf',
  grass: '#c9cf9e',
  grass2: '#bcc590',
  road: '#b0a79a',
  roadLine: '#8f877b',
  sidewalk: '#d8d0c3',
  curb: '#c5bbab',
  plaza: '#dccfb9',
  plaza2: '#cfc1a8',
  walls: ['#e6dcc6', '#d8ccb4', '#cfc0a4', '#e0d2b8', '#c9b99a', '#bdb7a8'],
  roofs: ['#6e7782', '#59636f', '#7c828a'],
  trim: '#f2ebdc',
  window: '#7c8a98',
  door: '#4b3b31',
  brick: '#b0654a',
  stone: '#e0d6c2',
  foliage: ['#97aa6e', '#869a62', '#a3b57a'],
  trunk: '#6b5541',
  awnings: [
    ['#c0473b', '#efe3cb'],
    ['#d9a441', '#efe3cb'],
    ['#5f8a5a', '#efe3cb'],
    ['#4f78a8', '#efe3cb'],
  ],
  people: ['#6b6f7a', '#8a7b66', '#4f5a6b', '#9b6b4b', '#7a8a6a', '#b59a72', '#5b4a3e'],
  vehicles: ['#6f7a5e', '#7d8794', '#8a7358', '#5b6670', '#a8573f'],
  gold: '#d8a92f',
};

const FH = STOREY.h;
const WALLS_NEW = ['#efe6d2', '#f1e9d6', '#e9dfc9', '#f3ecda'];

/** Îlot éventré : rez intact, pans de mur déchiquetés, gravats, échafaudage ; les étages manquants sont des emplacements
 *  `rebuild` (instances animées) qui apparaissent par seuils croissants de reconstruction. */
function ruinSite(b: GeoBuilder, c: BlockCtx, x: number, z: number, intactFloors: number, totalFloors: number, order: number, wall: string): void {
  const { rnd, out } = c;
  const w = STOREY.w;
  const d = STOREY.d;
  const base = 0.2;
  b.box(x, base, z, w + 0.2, 0.5, d + 0.2, shade(wall, -0.18));
  b.box(x, base, z, w, intactFloors * FH, d, wall);
  b.windows(x, z, w, d, base, intactFloors, FH, P.window, { ww: 0.62, wh: 1.2, spacing: 1.3 });
  // pans de mur restants (dents) au-dessus du dernier étage intact
  const top = base + intactFloors * FH;
  const teeth: [number, number, number, number][] = [
    [-w / 2 + 0.2, -d / 2 + 0.2, 1.8 + rnd() * 1.4, 1.4],
    [w / 2 - 0.2, -d / 2 + 0.2, 1.0 + rnd() * 1.2, 0.9],
    [-w / 2 + 0.2, d / 2 - 0.2, 0.8 + rnd() * 1.0, 0.7],
    [0.4, -d / 2 + 0.2, 1.4 + rnd() * 1.0, 1.6],
  ];
  for (const [tx, tz, th, tw] of teeth) {
    b.box(x + tx, top, z + tz, tw, th, 0.4, shade(wall, -0.08));
    b.panel(x + tx, top + th * 0.55, z + tz + 0.21, 0.5, 0.7, 'z', '#5d6772');
  }
  b.box(x, top, z - d / 2 + 0.2, w, 0.3, 0.4, shade(wall, -0.14));
  rubble(b, x + w / 2 + 0.4, z + d / 2 - 0.4, 1.3, rnd);
  scaffold(b, x, z, w, d, totalFloors, FH, base);
  // étages et toit à reconstruire : seuil d'apparition croissant avec l'ordre du chantier
  const start = 0.04 + order * 0.045;
  for (let k = intactFloors; k < totalFloors; k++) {
    out.rebuild.push({ x, y: base + k * FH, z, rotY: 0, color: pick(rnd, WALLS_NEW), at: Math.min(0.9, start + (k - intactFloors) * 0.11), roof: false });
  }
  out.rebuild.push({ x, y: base + totalFloors * FH, z, rotY: 0, color: '#ffffff', at: Math.min(0.97, start + (totalFloors - intactFloors) * 0.11 + 0.05), roof: true });
}

/** Banque de France : hôtel de pierre à avant-corps, toit d'ardoise ; une aile encore sous échafaudage. */
function bank(b: GeoBuilder, c: BlockCtx): void {
  const { cx, cz } = c;
  const stone = '#e3d9c1';
  const top = apartment(b, cx, cz - 0.4, 10.6, 6.8, { floors: 3, floorH: 2.8, wall: stone, trim: P.trim, window: P.window, roofKind: 'mansard', roof: '#59636f', chimneys: 4 });
  b.box(cx, 0.2, cz + 3.6, 4.0, 3 * 2.8 + 0.4, 1.0, shade(stone, 0.06));
  b.windows(cx, cz + 3.6, 4.0, 1.0, 0.2, 3, 2.8, P.window, { ww: 0.7, wh: 1.3, spacing: 1.4 });
  b.gable(cx, 0.2 + 3 * 2.8 + 0.4, cz + 3.6, 4.4, 1.3, 1.3, shade(stone, 0.1), 0);
  b.panel(cx, 2.6, cz + 4.12, 1.5, 2.6, 'z', '#4b3b31');
  for (const sx of [-1.4, 1.4]) b.box(cx + sx, 0.2, cz + 4.3, 0.34, 3.4, 0.34, '#f3ecdc');
  b.coin(cx, 0.2 + 3 * 2.8 + 0.9, cz + 4.34, 0.45, 0.08, P.gold);
  flag(b, cx - 5.2, cz + 3.8, 6.4);
  scaffold(b, cx - 3.2, cz - 0.4, 4.2, 6.8, 3, 2.8);
  c.out.anchors['bank'] = new THREE.Vector3(cx, top + 4, cz + 1);
}

/** Hôtel de ville à beffroi, aile droite en ruine. */
function townHall(b: GeoBuilder, c: BlockCtx): void {
  const { cx, cz } = c;
  const stone = '#ddd0b4';
  b.box(cx - 1.4, 0.22, cz + 0.6, 7.2, 8.4, 5.0, stone);
  b.windows(cx - 1.4, cz + 0.6, 7.2, 5.0, 0.22, 3, 2.8, P.window, { ww: 0.6, wh: 1.4, spacing: 1.3 });
  b.box(cx - 1.4, 8.62, cz + 0.6, 7.6, 0.4, 5.4, shade(stone, 0.1));
  b.gable(cx - 1.4, 9.02, cz + 0.6, 7.2, 2.2, 5.0, '#59636f', 0);
  // beffroi à horloge
  b.box(cx - 4.4, 0.22, cz + 0.6, 2.4, 11.4, 2.4, shade(stone, 0.04));
  b.coin(cx - 4.4, 9.2, cz + 1.85, 0.8, 0.1, '#fbf8ef');
  b.coin(cx - 3.15, 9.2, cz + 0.6, 0.8, 0.1, '#fbf8ef', Math.PI / 2);
  b.pyramid(cx - 4.4, 11.62, cz + 0.6, 2.7, 3.4, 2.7, '#59636f');
  flag(b, cx - 4.4, cz + 0.6, 4.0, undefined, 15.0);
  // aile effondrée : rez éventré, poutres, échafaudage
  ruinSite(b, c, cx + 3.3, cz + 0.6, 1, 3, 3, stone);
  rubble(b, cx + 3.0, cz - 4.2, 1.6, c.rnd);
  c.out.anchors['hall'] = new THREE.Vector3(cx - 4.4, 17, cz + 0.6);
}

/** Usine endommagée : halle à sheds, une cheminée debout et une cheminée tronquée, quai, gravats. */
function industry(b: GeoBuilder, c: BlockCtx): void {
  const { cx, cz, rnd } = c;
  factory(b, c, cx - 1.2, cz + 1.2, 8, 6, '#c9a48a', '#6e7782', P.brick, P, 1, 12);
  b.cyl(cx - 1.2 + 2.2, 0.2, cz + 1.2 - 3.9, 0.62, 3.6, P.brick, 8);
  b.cone(cx - 1.2 + 2.2, 3.8, cz + 1.2 - 3.9, 0.7, 0.5, shade(P.brick, -0.3), 7);
  scaffold(b, cx - 1.2, cz + 1.2, 8, 6, 2, 2.6);
  rubble(b, cx + 3.6, cz - 3.4, 1.6, rnd);
  rubble(b, cx - 4.4, cz - 3.8, 1.2, rnd);
  c.out.anchors['factory'] = c.out.anchors['factory'] ?? new THREE.Vector3(cx - 1.2, 15, cz + 1.2);
}

/** Chantier de reconstruction avec grue (fixe : mât + flèche animés par Cranes). */
function crane(c: BlockCtx, x: number, z: number): void {
  c.out.cranes.push({ x, z, h: 14, jib: 9 });
}

const CRANE_BLOCKS: [number, number][] = [
  [-20, -20],
  [20, -40],
  [40, 20],
];

function filler(b: GeoBuilder, c: BlockCtx, ring: number): void {
  const { cx, cz, size, rnd } = c;
  const q = size / 4;
  let order = Math.floor(rnd() * 6);
  const hasCrane = CRANE_BLOCKS.some(([x, z]) => x === cx && z === cz);
  const ruined = ring === 1 ? 0.5 : ring === 2 ? 0.5 : 0.18;
  let k = 0;
  for (const [ox, oz] of [
    [-q, -q],
    [q, -q],
    [-q, q],
    [q, q],
  ] as const) {
    const x = cx + ox;
    const z = cz + oz;
    k += 1;
    if (hasCrane && ox > 0 && oz < 0) {
      // fouille et grue
      b.box(x, 0.2, z, STOREY.w, 0.1, STOREY.d, '#a89a82');
      rubble(b, x - 1, z + 1, 1.2, rnd);
      scaffold(b, x, z, 2.6, 2.4, 2, FH);
      crane(c, x + 0.6, z - 0.4);
      continue;
    }
    if (ring <= 2) {
      if (rnd() < ruined) {
        order += 1;
        ruinSite(b, c, x, z, 1 + Math.floor(rnd() * 2), 4, order % 14, pick(rnd, P.walls));
      } else {
        apartment(b, x, z, STOREY.w, STOREY.d, { floors: 4, floorH: FH, wall: pick(rnd, P.walls), trim: P.trim, window: P.window, roofKind: 'mansard', roof: pick(rnd, P.roofs), chimneys: 2, shopFront: k === 1 && rnd() < 0.4 ? '#8a5a3c' : null });
      }
    } else if (rnd() < ruined) {
      order += 1;
      ruinSite(b, c, x, z, 1, 3, order % 14, pick(rnd, P.walls));
    } else {
      house(b, x, z, 3.6, 3.0, pick(rnd, ['#e8dfc9', '#d9cdb4', '#e0d6bf']), pick(rnd, ['#6e7782', '#59636f', '#7c828a']), P, rnd() < 0.5 ? 0 : Math.PI / 2);
    }
  }
}

/** Baraquements provisoires, gravats et arbres secs aux abords de la ville. */
function decor(b: GeoBuilder, out: CityOut, half: number): void {
  void out;
  const r = (() => {
    let a = 45;
    return () => {
      a = (a * 16807) % 2147483647;
      return a / 2147483647;
    };
  })();
  for (let k = 0; k < 7; k++) {
    const x = half + 8 + (k % 2) * 7;
    const z = -half + 12 + k * 17;
    b.box(x, 0, z, 9, 2.6, 4.6, '#aeb5bb');
    b.gable(x, 2.6, z, 9.4, 1.5, 5.0, '#8a929a', 0);
    b.box(x - 4.55, 0, z, 0.1, 2.0, 1.4, '#6f5a46');
  }
  for (let k = 0; k < 10; k++) rubble(b, -half - 6 - r() * 10, -half + 10 + k * 13, 2.2, r);
  for (let k = 0; k < 14; k++) {
    const x = -half - 4 - r() * 16;
    const z = -half + r() * 2 * half;
    b.cyl(x, 0, z, 0.16, 2.6, P.trunk, 5);
    b.blob(x, 3.0, z, 1.0 + r() * 0.5, pick(r, P.foliage), 0.9);
  }
}

export const france1945Theme: Theme = {
  id: 'france1945',
  palette: P,
  light: { sun: '#fff0d8', sunIntensity: 2.3, sunDir: [-34, 54, 24], hemiSky: '#f4eee6', hemiGround: '#d8d0bf', hemiIntensity: 1.25 },
  roads: 'cobble',
  lamps: false,
  vehicle: 'oldcar',
  traffic: 0.4,
  craneColor: '#e3a23b',
  fleets: [{ kind: 'truck', count: 8, speed: 3.4, colors: ['#6f7a5e', '#7d8794', '#8a7358', '#5b6670'], driver: 'rebuild', min: 0.1 }],
  extras: ['rebuild'],
  bank,
  signature: townHall,
  industry,
  filler,
  stall: (b, c, x, z, rotY, k) => stall(b, c, x, z, P.awnings[k % P.awnings.length] ?? ['#c0473b', '#efe3cb'], '#b08a5e', ['#c98a4a', '#a9b36a', '#d8c08a', '#9a6a4a'], rotY),
  decor,
};
