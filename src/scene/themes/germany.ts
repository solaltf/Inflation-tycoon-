// N1 — Allemagne, 1922-1924 (hyperinflation) : briques industrielles sombres, Reichsbank massive, hôtel de ville
// à beffroi, rues pavées à rails de tramway, usines à hautes cheminées, gazomètre ; lumière ocre, ambiance tendue.

import * as THREE from 'three';
import { apartment, colonnade, factory, grove, shade, stall } from '../buildings';
import type { GeoBuilder } from '../kit';
import { pick } from '../kit';
import type { BlockCtx, CityOut, Palette, Theme } from '../types';

const P: Palette = {
  sky: '#f1ebe0',
  ground: '#dcd3bd',
  grass: '#c2c99d',
  grass2: '#b5bf90',
  road: '#aaa196',
  roadLine: '#8b8378',
  sidewalk: '#d9d0c2',
  curb: '#c2b8a8',
  plaza: '#dbd0bb',
  plaza2: '#cec2ab',
  walls: ['#b8674c', '#a95a42', '#c47a5a', '#9f5c47', '#cfa77f', '#d9b98f', '#bf8d66'],
  roofs: ['#5f6872', '#6d5c54', '#525d66', '#7a6a60'],
  trim: '#ece0cb',
  window: '#59636f',
  door: '#4b3b31',
  brick: '#9b4b37',
  stone: '#d2c9b7',
  foliage: ['#8e9e5e', '#7f9154', '#9aa86a'],
  trunk: '#6b5541',
  awnings: [
    ['#b9493b', '#efe3cb'],
    ['#d3a33b', '#efe3cb'],
    ['#5d8050', '#efe3cb'],
  ],
  people: ['#5b5f6b', '#6f5b4b', '#8a7b66', '#3f4a5a', '#9b6b4b', '#7b7f72', '#b59a72'],
  vehicles: ['#3f4650', '#5b4a3e', '#6b7262', '#2f3a44', '#7d5a46'],
  gold: '#d8a92f',
};

/** Reichsbank : bloc massif à soubassement à bossages, pilastres, portique central à fronton, toit mansardé de cuivre,
 *  lanternon + symbole doré. */
function reichsbank(b: GeoBuilder, c: BlockCtx): void {
  const { cx, cz } = c;
  const stone = '#d8cdb6';
  const w = 10.6;
  const d = 8.6;
  const fh = 2.7;
  const floors = 4;
  b.box(cx, 0.22, cz, w + 0.3, 2.2, d + 0.3, shade(stone, -0.14));
  for (let k = 0; k < 4; k++) b.box(cx, 0.6 + k * 0.5, cz, w + 0.36, 0.08, d + 0.36, shade(stone, -0.24));
  b.box(cx, 2.42, cz, w, floors * fh - 2.2, d, stone);
  b.windows(cx, cz, w, d, 0.22, floors, fh, '#6b7480', { ww: 0.6, wh: 1.4, spacing: 1.3, skipGround: true });
  // pilastres
  for (let k = -4; k <= 4; k++) {
    b.box(cx + k * 1.2, 2.42, cz + d / 2 + 0.08, 0.3, floors * fh - 2.4, 0.16, shade(stone, 0.12));
  }
  for (let k = -3; k <= 3; k++) b.box(cx + w / 2 + 0.08, 2.42, cz + k * 1.2, 0.16, floors * fh - 2.4, 0.3, shade(stone, 0.12));
  // portique central
  b.box(cx, 0.22, cz + d / 2 + 1.0, 5.6, 0.6, 2.2, shade(stone, -0.05));
  colonnade(b, cx - 2.25, 0.82, cz + d / 2 + 1.4, 4, 1.5, 7.2, 0.3, '#efe6d3');
  b.box(cx, 8.02, cz + d / 2 + 1.1, 5.8, 0.7, 2.4, '#efe6d3');
  b.gable(cx, 8.72, cz + d / 2 + 1.1, 5.8, 1.4, 2.4, '#e7dcc6');
  b.panel(cx, 3.4, cz + d / 2 + 0.05, 1.6, 2.6, 'z', '#4b3b31');
  // corniche lourde + mansarde cuivre
  const top = 0.22 + floors * fh;
  b.box(cx, top, cz, w + 0.6, 0.45, d + 0.6, shade(stone, 0.08));
  b.box(cx, top + 0.45, cz, w - 0.4, 1.8, d - 0.4, '#7fa293');
  b.pyramid(cx, top + 2.25, cz, w - 0.4, 1.2, d - 0.4, '#6f9484');
  for (let k = -3; k <= 3; k += 1.5) {
    b.box(cx + k * 1.3, top + 0.7, cz + d / 2 - 0.3, 0.8, 1.0, 0.5, stone);
    b.panel(cx + k * 1.3, top + 1.15, cz + d / 2 - 0.04, 0.45, 0.55, 'z', '#6b7480');
  }
  // lanternon + symbole doré
  b.cyl(cx, top + 3.4, cz, 1.0, 1.4, '#efe6d3', 12);
  b.dome(cx, top + 4.8, cz, 1.05, '#7fa293', 0.9);
  b.coin(cx, top + 6.5, cz - 0.08, 0.75, 0.18, P.gold);
  b.box(cx, top + 5.7, cz, 0.2, 0.5, 0.2, P.gold);
  c.out.anchors['bank'] = new THREE.Vector3(cx, top + 8, cz + 2);
}

/** Hôtel de ville en brique à beffroi + boulangerie (file d'attente). */
function rathaus(b: GeoBuilder, c: BlockCtx): void {
  const { cx, cz } = c;
  apartment(b, cx - 1.6, cz - 1.2, 7, 6.6, { floors: 3, wall: P.walls[0] ?? '#b8674c', roof: '#5f6872', roofKind: 'gable', trim: P.trim, window: P.window, chimneys: 2, chimneyColor: P.brick });
  // beffroi
  const tx = cx + 3.2;
  const tz = cz + 2.4;
  b.box(tx, 0.22, tz, 2.6, 13, 2.6, shade(P.brick, 0.05));
  for (let k = 1; k < 5; k++) b.box(tx, 0.22 + k * 2.6, tz, 2.75, 0.18, 2.75, P.trim);
  b.coin(tx, 10.4, tz + 1.3, 0.75, 0.12, '#fbf4e6');
  b.coin(tx, 10.4, tz + 1.36, 0.1, 0.12, '#2f3a44');
  b.box(tx, 13.22, tz, 3.0, 0.3, 3.0, P.trim);
  b.pyramid(tx, 13.52, tz, 2.8, 4.6, 2.8, '#6f9484');
  b.cyl(tx, 18.1, tz, 0.06, 1.0, P.gold, 5);
  // boulangerie
  apartment(b, cx - 2.6, cz + 3.6, 4.6, 3.2, { floors: 2, wall: '#d9b98f', roofKind: 'gable', roof: '#7a6a60', trim: P.trim, window: P.window, shopFront: '#c06a3a' });
  c.out.anchors['bakery'] = new THREE.Vector3(cx - 2.6, 7, cz + 3.6);
}

function industry(b: GeoBuilder, c: BlockCtx): void {
  const { cx, cz } = c;
  factory(b, c, cx - 1.2, cz + 0.8, 8.4, 6.4, '#9f5844', '#4f5a63', '#87412f', P, 3, 15);
  // gazomètre
  b.cyl(cx + 3.6, 0.22, cz - 3.4, 2.0, 4.2, '#7d8792', 16);
  for (let k = 1; k <= 3; k++) b.cyl(cx + 3.6, 0.22 + k * 1.2, cz - 3.4, 2.08, 0.12, '#5f6872', 16);
  b.dome(cx + 3.6, 4.42, cz - 3.4, 2.0, '#6d7781', 0.25);
  // tas de charbon
  b.cone(cx + 4.2, 0.22, cz + 3.8, 1.4, 1.0, '#3d3a38', 7);
  c.out.anchors['factory'] = c.out.anchors['factory'] ?? new THREE.Vector3(cx - 1.2, 17, cz - 3);
}

function filler(b: GeoBuilder, c: BlockCtx, ring: number): void {
  const { cx, cz, size, rnd } = c;
  if (ring >= 3 && rnd() < 0.35) {
    // jardins ouvriers + entrepôt
    b.box(cx, 0.22, cz, size, 0.04, size, P.grass2);
    for (let k = -2; k <= 2; k++) b.box(cx - 2, 0.26, cz + k * 2, 6, 0.12, 1.4, k % 2 === 0 ? '#a7b47c' : '#8f7f62');
    apartment(b, cx + 3.2, cz, 3.6, 8, { floors: 1, floorH: 3.4, wall: shade(P.brick, 0.1), roofKind: 'gable', roof: P.roofs[1], trim: P.trim, window: P.window });
    grove(b, cx - 2, cz - 4, 1.5, 2, P, rnd);
    return;
  }
  // îlot fermé d'immeubles en brique / enduit ocre, 4 bâtiments en périphérie du lot
  const q = size / 4;
  const kinds: ('gable' | 'mansard' | 'hip')[] = ['gable', 'mansard', 'hip'];
  for (const [ox, oz] of [
    [-q, -q],
    [q, -q],
    [-q, q],
    [q, q],
  ] as const) {
    apartment(b, cx + ox, cz + oz, 4.6 + rnd() * 0.6, 4.4 + rnd() * 0.6, {
      floors: ring <= 1 ? 4 + Math.floor(rnd() * 2) : 3 + Math.floor(rnd() * 2),
      wall: pick(rnd, P.walls),
      roof: pick(rnd, P.roofs),
      roofKind: pick(rnd, kinds),
      trim: P.trim,
      window: P.window,
      chimneys: 1 + Math.floor(rnd() * 2),
      chimneyColor: P.brick,
      shopFront: ring <= 1 && rnd() < 0.6 ? pick(rnd, ['#b9493b', '#5d8050', '#c98d3a', '#5b6f8a']) : null,
    });
  }
}

/** Voie ferrée et dépôt au sud (bordure), quelques peupliers. */
function decor(b: GeoBuilder, out: CityOut, half: number): void {
  void out;
  const z = half + 6;
  b.box(0, 0, z, half * 2 + 40, 0.25, 4.4, '#b6ab98');
  for (const dz of [-1, 1]) b.box(0, 0.25, z + dz * 0.8, half * 2 + 40, 0.12, 0.12, '#5f646b');
  for (let x = -half - 20; x < half + 20; x += 1.2) b.box(x, 0.2, z, 0.3, 0.08, 2.6, '#7a6552');
  for (let k = 0; k < 4; k++) {
    const x = -24 + k * 6;
    b.box(x, 0.4, z, 5.2, 2.2, 2.2, k === 0 ? '#3f4650' : '#7d5a46');
    b.gable(x, 2.6, z, 5.2, 0.4, 2.2, '#4f5a63');
  }
}

export const germanyTheme: Theme = {
  id: 'germany',
  palette: P,
  light: { sun: '#ffdcb0', sunIntensity: 2.3, sunDir: [-30, 52, 30], hemiSky: '#efe6d6', hemiGround: '#cbbda4', hemiIntensity: 1.2 },
  roads: 'cobble',
  lamps: true,
  vehicle: 'oldcar',
  bank: reichsbank,
  signature: rathaus,
  industry,
  filler,
  stall: (b, c, x, z, rotY, k) => stall(b, c, x, z, P.awnings[k % P.awnings.length] ?? ['#b9493b', '#efe3cb'], '#8f6a48', ['#c79a5a', '#a8553f', '#8f9a52', '#d9b46a'], rotY),
  decor,
};
