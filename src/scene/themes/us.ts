// N4 — États-Unis, 1980-1983 (désinflation Volcker) : grandes avenues asphaltées, Eccles Building (Fed) en marbre
// blanc à colonnes, tours de bureaux, brownstones, silos et usines ; ciel de fin d'été.

import * as THREE from 'three';
import { apartment, colonnade, factory, house, shade, stall } from '../buildings';
import type { GeoBuilder } from '../kit';
import { pick } from '../kit';
import type { BlockCtx, CityOut, Palette, Theme } from '../types';

const P: Palette = {
  sky: '#f4f7fb',
  ground: '#dfe8cf',
  grass: '#c3dea2',
  grass2: '#b6d693',
  road: '#8f959d',
  roadLine: '#f3d35c',
  sidewalk: '#e6e4de',
  curb: '#d0cdc5',
  plaza: '#f1ebdf',
  plaza2: '#e4ddce',
  walls: ['#ebe5d9', '#dcd2c2', '#cbbba6', '#bfcad4', '#e6d6c0', '#a95c43', '#c98e6c'],
  roofs: ['#7e8893', '#8f867a', '#6f7a85'],
  trim: '#f7f4ed',
  window: '#94b8d0',
  door: '#5a4a3e',
  brick: '#b4624a',
  stone: '#efebe2',
  foliage: ['#80b56b', '#6da45e', '#8ec276', '#76ad62'],
  trunk: '#7b5d45',
  awnings: [
    ['#e0533f', '#fff6e6'],
    ['#f2c14e', '#fff6e6'],
    ['#4f9d5d', '#fff6e6'],
  ],
  people: ['#e0533f', '#4a78c2', '#f2c14e', '#5aa36b', '#f2f2f2', '#8a5bb0', '#e88b4a', '#3f4a5a'],
  vehicles: ['#e9c93a', '#d9534f', '#4a78c2', '#f4f4f4', '#5aa36b', '#9aa4b1', '#2f3a44', '#e88b4a'],
  gold: '#e3b33b',
};

/** Eccles Building : marbre blanc, corps central en avant-corps, colonnes carrées, perron large, aigle doré. */
function eccles(b: GeoBuilder, c: BlockCtx): void {
  const { cx, cz } = c;
  const marble = '#f8f6f0';
  const w = 11;
  const d = 7.6;
  const fh = 2.8;
  // ailes
  b.box(cx, 0.22, cz - 0.6, w, 3 * fh, d, '#f1eee6');
  b.windows(cx, cz - 0.6, w, d, 0.22, 3, fh, '#a9c1d2', { ww: 0.6, wh: 1.5, spacing: 1.25 });
  b.box(cx, 0.22 + 3 * fh, cz - 0.6, w + 0.4, 0.35, d + 0.4, marble);
  // avant-corps central plus haut
  b.box(cx, 0.22, cz + 2.4, 5.2, 4 * fh, 2.6, marble);
  colonnade(b, cx - 2.1, 1.0, cz + 3.85, 4, 1.4, 3 * fh, 0.26, '#ffffff');
  b.box(cx, 0.22, cz + 4.2, 6.4, 0.78, 2.0, shade(marble, -0.04));
  for (let k = 0; k < 3; k++) b.box(cx, 0.22 + k * 0.26, cz + 5.6 - k * 0.45, 6.8, 0.26, 0.5, shade(marble, -0.08));
  b.box(cx, 0.22 + 4 * fh, cz + 2.4, 5.6, 0.4, 3.0, marble);
  b.panel(cx, 9.4, cz + 3.72, 3.2, 1.0, 'z', '#e9e4d8');
  // toit plat + édicule technique
  b.box(cx - 3, 0.57 + 3 * fh, cz - 1.2, 2.4, 1.0, 2.2, shade(marble, -0.1));
  // aigle doré : disque + ailes
  const top = 0.62 + 4 * fh;
  b.box(cx, top, cz + 2.4, 0.5, 0.9, 0.5, marble);
  b.coin(cx, top + 1.5, cz + 2.3, 0.6, 0.2, P.gold);
  b.box(cx - 1.0, top + 1.5, cz + 2.4, 1.4, 0.35, 0.2, P.gold, -0.35);
  b.box(cx + 1.0, top + 1.5, cz + 2.4, 1.4, 0.35, 0.2, P.gold, 0.35);
  // mâts
  for (const s of [-1, 1]) {
    b.cyl(cx + s * 4.6, 0.22, cz + 5.2, 0.06, 6.5, '#c9ccd2', 5);
    b.box(cx + s * 4.6 + 0.5, 5.6, cz + 5.2, 1.0, 0.6, 0.04, s < 0 ? '#c0453e' : '#3f5f9e');
  }
  c.out.anchors['bank'] = new THREE.Vector3(cx, top + 4, cz + 2);
}

/** Tour de bureaux : bandeaux vitrés continus, retraits successifs. */
function tower(b: GeoBuilder, x: number, z: number, w: number, d: number, floors: number, wall: string, glass: string): void {
  const fh = 2.4;
  b.box(x, 0.22, z, w + 0.3, 1.2, d + 0.3, shade(wall, -0.2));
  const lower = Math.ceil(floors * 0.7);
  b.box(x, 1.42, z, w, lower * fh, d, wall);
  for (let f = 0; f < lower; f++) {
    const y = 1.42 + f * fh + fh * 0.55;
    b.panel(x, y, z + d / 2 + 0.03, w - 0.3, fh * 0.55, 'z', glass);
    b.panel(x + w / 2 + 0.03, y, z, d - 0.3, fh * 0.55, 'x', glass);
    b.panel(x, y, z - d / 2 - 0.03, w - 0.3, fh * 0.55, '-z', glass);
    b.panel(x - w / 2 - 0.03, y, z, d - 0.3, fh * 0.55, '-x', glass);
  }
  const y2 = 1.42 + lower * fh;
  b.box(x, y2, z, w + 0.2, 0.3, d + 0.2, shade(wall, 0.2));
  const up = floors - lower;
  const w2 = w * 0.72;
  const d2 = d * 0.72;
  b.box(x, y2 + 0.3, z, w2, up * fh, d2, wall);
  for (let f = 0; f < up; f++) {
    const y = y2 + 0.3 + f * fh + fh * 0.55;
    b.panel(x, y, z + d2 / 2 + 0.03, w2 - 0.3, fh * 0.55, 'z', glass);
    b.panel(x + w2 / 2 + 0.03, y, z, d2 - 0.3, fh * 0.55, 'x', glass);
  }
  b.box(x, y2 + 0.3 + up * fh, z, w2 * 0.5, 1.2, d2 * 0.5, shade(wall, -0.1));
  b.cyl(x + w2 * 0.15, y2 + 1.5 + up * fh, z, 0.05, 2.4, '#c9ccd2', 4);
}

function offices(b: GeoBuilder, c: BlockCtx): void {
  const { cx, cz } = c;
  tower(b, cx - 2.2, cz - 2.0, 5.6, 5.2, 11, '#d7dde3', '#8fb4cf');
  tower(b, cx + 3.0, cz + 2.4, 4.0, 4.0, 8, '#ece4d6', '#9fbfd6');
  apartment(b, cx - 2.6, cz + 3.6, 5, 3, { floors: 2, wall: '#e6d6c0', trim: P.trim, window: P.window, shopFront: '#4f9d5d' });
  c.out.anchors['offices'] = new THREE.Vector3(cx - 2.2, 30, cz - 2);
}

function industry(b: GeoBuilder, c: BlockCtx): void {
  const { cx, cz } = c;
  factory(b, c, cx - 1.4, cz + 1.0, 8, 6, '#c9a48a', '#7e8893', P.brick, P, 2, 12);
  // silos à grain
  for (let k = 0; k < 3; k++) {
    const sx = cx + 1.6 + k * 1.9;
    b.cyl(sx, 0.22, cz - 3.8, 0.9, 7, '#e7e9ec', 14);
    b.dome(sx, 7.22, cz - 3.8, 0.9, '#cfd4da', 0.6);
  }
  b.box(cx + 3.5, 7.4, cz - 3.8, 5.6, 0.5, 0.6, '#b9bec6');
  c.out.anchors['factory'] = c.out.anchors['factory'] ?? new THREE.Vector3(cx - 1.4, 15, cz - 2);
}

function filler(b: GeoBuilder, c: BlockCtx, ring: number): void {
  const { cx, cz, size, rnd } = c;
  const q = size / 4;
  if (ring === 1) {
    // centre-ville : bureaux + immeubles
    if (rnd() < 0.5) {
      tower(b, cx - q, cz - q, 4.6, 4.6, 7 + Math.floor(rnd() * 6), pick(rnd, ['#d7dde3', '#ece4d6', '#cfd6dd', '#e3dccf']), pick(rnd, ['#8fb4cf', '#9fbfd6', '#a7c3d5']));
      apartment(b, cx + q, cz + q, 4.6, 4.4, { floors: 4, wall: pick(rnd, P.walls), trim: P.trim, window: P.window, shopFront: pick(rnd, ['#e0533f', '#4f9d5d', '#f2c14e', '#4a78c2']), waterTank: true });
      apartment(b, cx + q, cz - q, 4.4, 4.6, { floors: 5, wall: pick(rnd, P.walls), trim: P.trim, window: P.window, waterTank: rnd() < 0.5 });
      apartment(b, cx - q, cz + q, 4.4, 4.4, { floors: 3, wall: pick(rnd, P.walls), trim: P.trim, window: P.window, shopFront: '#e0533f' });
    } else {
      tower(b, cx, cz, 7, 6.4, 9 + Math.floor(rnd() * 6), pick(rnd, ['#d7dde3', '#e3dccf', '#c7d0d8']), '#8fb4cf');
    }
    return;
  }
  if (ring === 2) {
    // brownstones et immeubles à réservoir d'eau
    for (const [ox, oz] of [
      [-q, -q],
      [q, -q],
      [-q, q],
      [q, q],
    ] as const) {
      apartment(b, cx + ox, cz + oz, 4.4 + rnd() * 0.6, 4.4 + rnd() * 0.6, {
        floors: 3 + Math.floor(rnd() * 3),
        wall: pick(rnd, P.walls),
        trim: P.trim,
        window: P.window,
        roofKind: rnd() < 0.2 ? 'mansard' : 'flat',
        roof: pick(rnd, P.roofs),
        waterTank: rnd() < 0.5,
        shopFront: rnd() < 0.4 ? pick(rnd, ['#e0533f', '#4f9d5d', '#f2c14e', '#4a78c2']) : null,
        balconies: rnd() < 0.3,
      });
    }
    return;
  }
  // banlieue : maisons à pignon et jardins
  for (const [ox, oz] of [
    [-q, -q],
    [q, -q],
    [-q, q],
    [q, q],
  ] as const) {
    house(b, cx + ox, cz + oz, 3.6, 3.0, pick(rnd, ['#f4efe4', '#dfe6ee', '#f2e4cf', '#e6eedf', '#f6dccf']), pick(rnd, ['#8a6f5e', '#6f7a85', '#9a5f4a', '#7d8a6a']), P, rnd() < 0.5 ? 0 : Math.PI / 2);
  }
}

/** Champs de blé et grange hors de la ville (les fermiers et leurs tracteurs). */
function decor(b: GeoBuilder, out: CityOut, half: number): void {
  void out;
  const x0 = half + 4;
  for (let k = 0; k < 6; k++) b.box(x0 + 14, 0.02, -half + 10 + k * 9, 24, 0.3, 7.6, k % 2 === 0 ? '#e9cf7a' : '#d9c06a');
  b.box(x0 + 8, 0, -half - 6, 6, 4, 4.4, '#c0453e');
  b.gable(x0 + 8, 4, -half - 6, 6.2, 2.2, 4.6, '#7e8893', Math.PI / 2);
  b.cyl(x0 + 12.4, 0, -half - 6, 1.1, 7, '#dfe3e8', 12);
  b.dome(x0 + 12.4, 7, -half - 6, 1.1, '#c9ced5', 0.7);
}

export const usTheme: Theme = {
  id: 'us',
  palette: P,
  light: { sun: '#fff3df', sunIntensity: 2.6, sunDir: [-32, 58, 24], hemiSky: '#f2f6fb', hemiGround: '#dfe3cf', hemiIntensity: 1.3 },
  roads: 'asphalt',
  lamps: true,
  vehicle: 'car',
  bank: eccles,
  signature: offices,
  industry,
  filler,
  stall: (b, c, x, z, rotY, k) => stall(b, c, x, z, P.awnings[k % P.awnings.length] ?? ['#e0533f', '#fff6e6'], '#c79a6a', ['#e0533f', '#f2c14e', '#6aa35d', '#e88b4a'], rotY),
  decor,
};
