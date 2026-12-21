// N6 — Japon, 1991-2016 (déflation par la dette, trappe à liquidité) : métropole contemporaine claire, tours d'affaires,
// enseignes verticales pastel, voies urbaines propres, parc aux cerisiers, siège de la Banque du Japon aux volets
// baissés. L'ambiance est pilotée par le gel (frostLevel + givre de fond) : lumière froide, givre, grues et trafic
// figés ; au dégel (π > 0 et crédit qui repart) la lumière se réchauffe et la ville s'anime.

import * as THREE from 'three';
import { apartment, factory, house, shade, stall } from '../buildings';
import type { GeoBuilder } from '../kit';
import { pick } from '../kit';
import { glassTower, streetTree, vertSign } from '../props';
import type { BlockCtx, CityOut, Palette, Theme } from '../types';

const P: Palette = {
  sky: '#e8f5f9',
  ground: '#dde8e6',
  grass: '#c7dfc0',
  grass2: '#b9d6b4',
  road: '#9aa3ab',
  roadLine: '#ffffff',
  sidewalk: '#e8ecee',
  curb: '#d3d9dd',
  plaza: '#eef0f0',
  plaza2: '#dfe4e6',
  walls: ['#e6ebef', '#dfe5ea', '#d3dbe2', '#eceff1', '#cfd8df', '#e9e4dc'],
  roofs: ['#9aa7b3', '#8795a1', '#a8b3bd'],
  trim: '#ffffff',
  window: '#a8c6da',
  door: '#5d6772',
  brick: '#c9a79a',
  stone: '#e4e6e3',
  foliage: ['#f4c2d0', '#f7d3dc', '#a6cf96', '#f1b8c8', '#93c488'],
  trunk: '#7b5d4f',
  awnings: [
    ['#f4a6b8', '#fffafa'],
    ['#9fd0e6', '#ffffff'],
    ['#bfe3c0', '#ffffff'],
    ['#f6d98f', '#ffffff'],
  ],
  people: ['#3f4a5a', '#5a6676', '#8a96a6', '#e7a6b4', '#f2f2f2', '#7aa3c2', '#2f3a4a'],
  vehicles: ['#f4f4f4', '#d6dde4', '#b5c2cf', '#2f3a44', '#e8c2ce', '#9fb3c7'],
  gold: '#e3b33b',
};

const SIGNS = ['#f4a6b8', '#9fd0e6', '#bfe3c0', '#f6d98f', '#c6b6e8', '#f8b88a'];

/** Banque du Japon : corps de pierre en fer à cheval autour d'une cour, pavillon central à dôme de cuivre, volets baissés. */
function bankOfJapan(b: GeoBuilder, c: BlockCtx): void {
  const { cx, cz } = c;
  const stone = '#d9d3c4';
  const fh = 2.7;
  // aile de fond + deux ailes latérales
  b.box(cx, 0.22, cz - 2.6, 10.8, 3 * fh, 3.0, stone);
  b.box(cx - 4.2, 0.22, cz + 0.9, 2.4, 3 * fh - 0.6, 5.4, shade(stone, 0.02));
  b.box(cx + 4.2, 0.22, cz + 0.9, 2.4, 3 * fh - 0.6, 5.4, shade(stone, 0.02));
  b.windows(cx, cz - 2.6, 10.8, 3.0, 0.22, 3, fh, '#8aa0b5', { ww: 0.6, wh: 1.4, spacing: 1.25 });
  b.windows(cx - 4.2, cz + 0.9, 2.4, 5.4, 0.22, 3, fh, '#8aa0b5', { ww: 0.6, wh: 1.3, spacing: 1.3 });
  b.windows(cx + 4.2, cz + 0.9, 2.4, 5.4, 0.22, 3, fh, '#8aa0b5', { ww: 0.6, wh: 1.3, spacing: 1.3 });
  b.box(cx, 0.22, cz + 1.6, 6.0, 0.08, 6.8, '#ebe7dd');
  // corniches et toits de cuivre patiné
  for (const [x, z, w, d, h] of [
    [cx, cz - 2.6, 10.8, 3.0, 3 * fh],
    [cx - 4.2, cz + 0.9, 2.4, 5.4, 3 * fh - 0.6],
    [cx + 4.2, cz + 0.9, 2.4, 5.4, 3 * fh - 0.6],
  ] as const) {
    b.box(x, 0.22 + h, z, w + 0.4, 0.34, d + 0.4, shade(stone, 0.1));
    b.pyramid(x, 0.56 + h, z, w + 0.2, 1.6, d + 0.2, '#8fb5a6');
  }
  // pavillon central : fronton, dôme de cuivre, lanterne, symbole doré
  b.box(cx, 0.22, cz - 1.0, 4.0, 3 * fh + 1.6, 1.6, shade(stone, 0.06));
  b.windows(cx, cz - 1.0, 4.0, 1.6, 0.22, 3, fh, '#8aa0b5', { ww: 0.55, wh: 1.4, spacing: 1.3 });
  b.cyl(cx, 0.22 + 3 * fh + 1.6, cz - 2.6, 1.6, 1.0, '#e5e0d2', 14);
  b.dome(cx, 0.22 + 3 * fh + 2.6, cz - 2.6, 1.7, '#8fb5a6', 0.8);
  b.cyl(cx, 0.22 + 3 * fh + 4.0, cz - 2.6, 0.3, 0.9, '#e5e0d2', 8);
  b.coin(cx, 0.22 + 3 * fh + 5.4, cz - 2.6, 0.55, 0.14, P.gold);
  // volets roulants baissés sur les guichets (banque « figée ») et grille d'enceinte
  for (const [x, z, face] of [
    [cx - 4.2, cz + 3.62, 'z'],
    [cx + 4.2, cz + 3.62, 'z'],
  ] as const)
    b.panel(x, 1.5, z, 2.0, 2.4, face, '#aab3bb');
  for (let k = -5; k <= 5; k++) b.box(cx + k * 1.0, 0.22, cz + 5.2, 0.08, 1.1, 0.08, '#6f7882');
  b.box(cx, 1.2, cz + 5.2, 10.4, 0.07, 0.07, '#6f7882');
  c.out.anchors['bank'] = new THREE.Vector3(cx, 0.22 + 3 * fh + 7, cz - 2.4);
}

/** Quartier d'affaires : tours effilées claires et enseignes verticales pastel sur les façades. */
function offices(b: GeoBuilder, c: BlockCtx): void {
  const { cx, cz } = c;
  glassTower(b, cx - 2.4, cz - 2.2, 4.4, 4.2, 14, '#e6ebef', '#a8c6da');
  glassTower(b, cx + 2.8, cz + 2.0, 3.6, 3.6, 9, '#dfe5ea', '#b4cfe2');
  apartment(b, cx - 3.0, cz + 3.6, 4.2, 3.0, { floors: 3, wall: '#e9e4dc', trim: P.trim, window: P.window, shopFront: '#f4a6b8', roofKind: 'flat' });
  vertSign(b, cx - 0.8, 3.4, cz - 0.0, 0.9, 5.4, SIGNS[0] ?? '#f4a6b8', 'z');
  vertSign(b, cx - 0.2, 4.4, cz - 2.2, 0.9, 6.0, SIGNS[1] ?? '#9fd0e6', 'x');
  vertSign(b, cx + 4.7, 3.0, cz + 2.0, 0.9, 5.2, SIGNS[3] ?? '#f6d98f', 'x');
  vertSign(b, cx + 3.4, 2.6, cz + 3.95, 0.8, 4.6, SIGNS[2] ?? '#bfe3c0', 'z');
  c.out.anchors['offices'] = new THREE.Vector3(cx - 2.4, 36, cz - 2.2);
}

/** Complexe industriel moderne : halle blanche, cheminées courtes, réservoirs. */
function industry(b: GeoBuilder, c: BlockCtx): void {
  const { cx, cz, rnd } = c;
  const flip = rnd() < 0.5 ? 1 : -1;
  factory(b, c, cx - 1.4, cz + 1.2 * flip, 8, 6, '#e3e7ea', '#9aa7b3', '#c9d1d7', P, 2, 9);
  for (let k = 0; k < 3; k++) b.cyl(cx + 2.0 + k * 1.9, 0.22, cz - 3.6 * flip, 0.85, 4.6, '#f2f4f6', 12);
  b.box(cx + 4.6, 0.22, cz + 3.2 * flip, 2.4, 2.8, 3.4, '#dfe5ea');
  c.out.anchors['factory'] = c.out.anchors['factory'] ?? new THREE.Vector3(cx - 1.4, 12, cz + 1.2 * flip);
}

function filler(b: GeoBuilder, c: BlockCtx, ring: number): void {
  const { cx, cz, size, rnd } = c;
  const q = size / 4;
  if (ring === 1) {
    for (const [ox, oz] of [
      [-q, -q],
      [q, -q],
      [-q, q],
      [q, q],
    ] as const) {
      const x = cx + ox;
      const z = cz + oz;
      if (rnd() < 0.55) {
        glassTower(b, x, z, 4.4, 4.4, 8 + Math.floor(rnd() * 6), pick(rnd, ['#e6ebef', '#dfe5ea', '#d3dbe2', '#eceff1']), pick(rnd, ['#a8c6da', '#b4cfe2', '#9fbfd6']), { setback: rnd() < 0.5 });
      } else {
        apartment(b, x, z, 4.6, 4.4, { floors: 5 + Math.floor(rnd() * 3), wall: pick(rnd, P.walls), trim: P.trim, window: P.window, roofKind: 'flat', balconies: true, shopFront: pick(rnd, SIGNS), waterTank: false });
      }
      if (rnd() < 0.6) vertSign(b, x + 1.7, 2.4, z + 2.35, 0.8, 3.6 + rnd() * 2, pick(rnd, SIGNS), 'z');
      if (rnd() < 0.4) vertSign(b, x + 2.35, 2.8, z - 0.4, 0.8, 3.6 + rnd() * 2, pick(rnd, SIGNS), 'x');
    }
    return;
  }
  if (ring === 2) {
    for (const [ox, oz] of [
      [-q, -q],
      [q, -q],
      [-q, q],
      [q, q],
    ] as const)
      apartment(b, cx + ox, cz + oz, 4.4 + rnd() * 0.6, 4.2 + rnd() * 0.6, { floors: 3 + Math.floor(rnd() * 3), wall: pick(rnd, P.walls), trim: P.trim, window: P.window, roofKind: 'flat', balconies: rnd() < 0.6, shopFront: rnd() < 0.3 ? pick(rnd, SIGNS) : null, waterTank: false });
    return;
  }
  for (const [ox, oz] of [
    [-q, -q],
    [q, -q],
    [-q, q],
    [q, q],
  ] as const)
    house(b, cx + ox, cz + oz, 3.6, 3.0, pick(rnd, ['#f4f1ea', '#e6eaee', '#efe8dc', '#e9eef0']), pick(rnd, ['#7e8c99', '#6f7c88', '#8795a1']), P, rnd() < 0.5 ? 0 : Math.PI / 2);
}

/** Parc aux cerisiers : étang, pont rouge, allées de gravier, lanterne de pierre, cerisiers stylisés. */
function sakuraPark(b: GeoBuilder, c: BlockCtx): void {
  const { cx, cz, size, rnd } = c;
  b.box(cx, 0.2, cz, size, 0.06, size, P.grass2);
  b.box(cx, 0.26, cz, size, 0.02, 1.0, '#efe9dc');
  b.box(cx, 0.26, cz, 1.0, 0.02, size, '#efe9dc');
  // étang et pont en arc rouge
  b.cyl(cx - 2.2, 0.26, cz + 1.8, 2.0, 0.06, '#9ccfe6', 18);
  b.box(cx - 2.2, 0.36, cz + 1.8, 3.6, 0.12, 0.9, '#d9534f');
  b.arch(cx - 2.2, 0.36, cz + 1.8, 1.7, 0.1, '#d9534f', 0);
  b.box(cx + 2.8, 0.26, cz - 2.6, 0.5, 1.0, 0.5, '#c9ccd0');
  b.box(cx + 2.8, 1.26, cz - 2.6, 0.9, 0.2, 0.9, '#b5b9be');
  // cerisiers stylisés : tronc tordu + nuage de pétales
  const spots: [number, number][] = [
    [-3.8, -3.6],
    [3.4, 3.4],
    [3.8, -0.8],
    [-3.6, 3.6],
    [0.6, -3.6],
    [-1.0, 3.8],
    [3.2, -4.2],
  ];
  for (const [ox, oz] of spots) {
    const x = cx + ox;
    const z = cz + oz;
    b.cyl(x, 0.26, z, 0.14, 1.6, P.trunk, 5);
    b.box(x + 0.25, 1.4, z, 0.12, 1.0, 0.12, P.trunk, 0.6);
    const pink = pick(rnd, ['#f4c2d0', '#f7d3dc', '#f1b8c8']);
    b.blob(x, 2.3, z, 1.15, pink, 0.8, true);
    b.blob(x + 0.7, 1.9, z + 0.3, 0.7, shade(pink, 0.08), 0.8, true);
    b.blob(x - 0.6, 2.7, z - 0.3, 0.6, shade(pink, -0.06), 0.8, true);
  }
  for (const [ox, oz] of [
    [-1.2, 0.8],
    [1.2, -0.8],
  ] as const)
    b.box(cx + ox, 0.28, cz + oz, 1.1, 0.4, 0.4, '#a98a6a');
}

/** Viaduc urbain (voie express surélevée) à l'horizon nord et cerisiers d'alignement. */
function decor(b: GeoBuilder, out: CityOut, half: number): void {
  void out;
  const z = -half - 9;
  const L = 2 * half + 40;
  b.box(0, 5.0, z, L, 0.8, 6.6, '#d9dee3');
  b.box(0, 5.8, z - 3.1, L, 0.5, 0.3, '#c9d0d6');
  b.box(0, 5.8, z + 3.1, L, 0.5, 0.3, '#c9d0d6');
  b.box(0, 5.81, z, L, 0.02, 0.14, '#ffffff');
  for (let x = -half - 10; x <= half + 20; x += 9) {
    b.box(x, 0, z, 1.1, 5.0, 1.1, '#cfd6dc');
    b.box(x, 4.3, z, 2.6, 0.8, 1.6, '#cfd6dc');
  }
  let a = 91;
  const r = (): number => {
    a = (a * 16807) % 2147483647;
    return a / 2147483647;
  };
  for (let s = -half; s <= half; s += 8) {
    for (const [x, zz] of [
      [s, half + 4],
      [-half - 4, s],
      [half + 4, s],
    ] as const)
      streetTree(b, x, zz, 1.0 + r() * 0.4, P.foliage, P.trunk, r);
  }
}

export const japanTheme: Theme = {
  id: 'japan',
  palette: P,
  light: {
    sun: '#fff1dd',
    sunIntensity: 2.6,
    sunDir: [-30, 58, 26],
    hemiSky: '#eef6fb',
    hemiGround: '#dfe6e0',
    hemiIntensity: 1.3,
    cold: { sun: '#d3e2f3', sunIntensity: 2.05, hemiSky: '#dce8f4', hemiGround: '#c5d1dd' },
  },
  roads: 'asphalt',
  lamps: true,
  vehicle: 'car',
  traffic: 0.9,
  bank: bankOfJapan,
  signature: offices,
  industry,
  filler,
  park: sakuraPark,
  stall: (b, c, x, z, rotY, k) => stall(b, c, x, z, P.awnings[k % P.awnings.length] ?? ['#f4a6b8', '#fffafa'], '#d9c3a0', ['#f4a6b8', '#f6d98f', '#bfe3c0', '#f8b88a'], rotY),
  decor,
};
