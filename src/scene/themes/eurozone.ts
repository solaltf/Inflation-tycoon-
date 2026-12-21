// N7 — Zone euro, 2015-2023 (lowflation, Covid, choc énergétique) : quartier européen contemporain, vitré et verdoyant.
// Tour vitrée type BCE, esplanade européenne et ses mâts, centrale énergétique, parc d'éoliennes (rotors animés) et
// terminal logistique avec porte-conteneurs (chaînes de valeur mondiales). Le choc Covid ralentit éoliennes et
// logistique (indice `pace`) ; le choc d'offre importé 2021-2022 allume des balises sur la centrale et le marché.

import * as THREE from 'three';
import { apartment, house, stall } from '../buildings';
import type { GeoBuilder } from '../kit';
import { pick, prng } from '../kit';
import { buildHarbor, turbineTower } from '../port';
import { glassTower, streetTree } from '../props';
import type { BlockCtx, CityOut, Palette, Theme } from '../types';

const P: Palette = {
  sky: '#eef1fc',
  ground: '#dfe9d2',
  grass: '#bfe0a2',
  grass2: '#b2d794',
  road: '#8f969e',
  roadLine: '#ffffff',
  sidewalk: '#e6e9ea',
  curb: '#d1d6d9',
  plaza: '#eceee9',
  plaza2: '#dfe3dd',
  walls: ['#eef0f2', '#e2e6ea', '#d6dde3', '#f4efe6', '#dfe8e0', '#e8eef2'],
  roofs: ['#a8cc8e', '#9fb7a0', '#8f9aa5'],
  trim: '#ffffff',
  window: '#a8c8dc',
  door: '#4b5560',
  brick: '#c07a5a',
  stone: '#e9ece9',
  foliage: ['#6fbf73', '#5fae66', '#86cc7c', '#74c283'],
  trunk: '#7b6a55',
  awnings: [
    ['#3f6fb8', '#fff6e6'],
    ['#f2c14e', '#fff6e6'],
    ['#4f9d5d', '#fff6e6'],
    ['#e0705a', '#fff6e6'],
  ],
  people: ['#3f6fb8', '#f2c14e', '#4f9d5d', '#e0705a', '#f2f2f2', '#8a5bb0', '#3f4a5a', '#e88b4a'],
  vehicles: ['#f4f4f4', '#d6dde4', '#3f6fb8', '#2f3a44', '#4f9d5d', '#e0705a', '#9fb3c7'],
  gold: '#e3b33b',
};

const GLASS = '#a8c8dc';
const EU_BLUE = '#3f6fb8';

/** Drapeau européen miniature : mât, fanion bleu, étoile dorée. */
function euFlag(b: GeoBuilder, x: number, z: number, h: number, rotY = 0): void {
  b.cyl(x, 0.2, z, 0.05, h, '#c9ccd2', 5);
  b.box(x + 0.45, 0.2 + h - 0.8, z, 0.85, 0.55, 0.04, EU_BLUE, rotY);
  b.coin(x + 0.45, 0.2 + h - 0.52, z + 0.03, 0.14, 0.04, P.gold);
}

/** Tour vitrée jumelée type BCE : deux lames de verre décalées et pivotées, atrium central, toits verts, euro doré. */
function ecb(b: GeoBuilder, c: BlockCtx): void {
  const { cx, cz } = c;
  const slab = (x: number, z: number, rot: number, floors: number, w: number, d: number): number => {
    const fh = 2.4;
    b.push(x, 0, z, rot);
    b.box(0, 0.2, 0, w, floors * fh, d, '#dfe8f0');
    for (let f = 0; f < floors; f++) {
      const y = 0.2 + f * fh + fh * 0.2;
      b.panel(0, y, d / 2 + 0.03, w - 0.2, fh * 0.65, 'z', GLASS);
      b.panel(w / 2 + 0.03, y, 0, d - 0.2, fh * 0.65, 'x', GLASS);
    }
    for (let k = -1; k <= 1; k++) b.box(k * (w / 2 - 0.1), 0.2, d / 2 + 0.05, 0.1, floors * fh, 0.08, '#c3d0da');
    b.box(0, 0.2 + floors * fh, 0, w + 0.2, 0.3, d + 0.2, '#cfdbe4');
    b.box(0, 0.5 + floors * fh, 0, w - 0.6, 0.12, d - 0.6, '#a8cc8e');
    b.pop();
    return 0.5 + floors * fh;
  };
  // socle et parvis
  b.box(cx, 0.22, cz + 1.4, 9.8, 1.4, 6.6, '#e3e8ec');
  b.panel(cx, 1.0, cz + 4.72, 8.6, 1.0, 'z', GLASS);
  const t1 = slab(cx - 1.9, cz - 1.0, 0.38, 13, 3.2, 6.6);
  slab(cx + 1.7, cz - 0.7, -0.3, 11, 3.2, 6.0);
  // atrium vitré entre les deux lames
  b.push(cx, 0, cz - 0.9, 0.04);
  b.box(0, 0.2, 0, 3.6, 11 * 2.4 * 0.86, 3.0, '#c8e3f0');
  for (let f = 0; f < 9; f++) b.panel(0, 0.6 + f * 2.8, 1.53, 3.2, 1.6, 'z', '#e4f2f9');
  b.pop();
  // euro doré (disque sur socle) et mâts
  b.box(cx + 3.9, 0.22, cz + 4.7, 1.2, 0.5, 1.2, '#d1d6d9');
  b.coin(cx + 3.9, 2.0, cz + 4.7, 0.95, 0.2, P.gold);
  b.box(cx + 3.9, 2.18, cz + 4.82, 0.9, 0.1, 0.05, '#fff6d6');
  b.box(cx + 3.9, 1.82, cz + 4.82, 0.9, 0.1, 0.05, '#fff6d6');
  euFlag(b, cx - 4.7, cz + 4.6, 6.2);
  euFlag(b, cx - 3.6, cz + 4.6, 6.2);
  c.out.anchors['bank'] = new THREE.Vector3(cx - 1.9, t1 + 4, cz - 1.0);
}

/** Esplanade européenne : parvis dallé, bassin, cercle de mâts, pavillon de verre. */
function esplanade(b: GeoBuilder, c: BlockCtx): void {
  const { cx, cz, size } = c;
  b.box(cx, 0.22, cz, size, 0.05, size, '#eceee9');
  for (let k = -2; k <= 2; k++) b.box(cx + k * 2.2, 0.28, cz, 0.06, 0.02, size, '#dfe3dd');
  b.cyl(cx, 0.26, cz + 0.6, 2.4, 0.18, '#d1d6d9', 20);
  b.cyl(cx, 0.3, cz + 0.6, 2.1, 0.16, '#9ccfe6', 20);
  b.cyl(cx, 0.46, cz + 0.6, 0.2, 1.2, '#eef2f4', 8);
  // 12 mâts en cercle
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    euFlag(b, cx + Math.cos(a) * 4.5, cz + 0.6 + Math.sin(a) * 4.5, 4.4, Math.PI / 4);
  }
  // pavillon vitré
  b.box(cx, 0.22, cz - 4.2, 7.0, 2.6, 1.8, '#cfe6f2');
  b.panel(cx, 1.5, cz - 3.28, 6.6, 1.8, 'z', '#e4f2f9');
  b.box(cx, 2.82, cz - 4.2, 7.4, 0.25, 2.2, '#a8cc8e');
  c.out.anchors['esplanade'] = new THREE.Vector3(cx, 6, cz);
}

/** Centrale énergétique : tours aéroréfrigérantes (vapeur), cheminée à bandes, halle des turbines, poste de transformation. */
function powerPlant(b: GeoBuilder, c: BlockCtx): void {
  const { cx, cz } = c;
  for (const [dx, dz] of [
    [-2.4, -2.6],
    [2.8, -2.4],
  ] as const) {
    const x = cx + dx;
    const z = cz + dz;
    b.cyl(x, 0.22, z, 2.7, 3.2, '#e4e7ea', 18);
    b.cyl(x, 3.42, z, 2.2, 3.2, '#e9ecef', 18);
    b.cyl(x, 6.62, z, 2.0, 3.0, '#e4e7ea', 18);
    b.cyl(x, 9.62, z, 2.4, 2.6, '#e9ecef', 18);
    b.cyl(x, 12.2, z, 2.5, 0.2, '#cfd4d9', 18);
    c.out.chimneys.push(new THREE.Vector3(x, 12.6, z));
  }
  // cheminée à bandes rouges et blanches
  b.cyl(cx + 4.6, 0.22, cz + 1.0, 0.7, 14, '#f4f4f1', 10);
  for (let k = 0; k < 4; k++) b.cyl(cx + 4.6, 2.2 + k * 3.4, cz + 1.0, 0.72, 1.4, '#d9534f', 10);
  c.out.chimneys.push(new THREE.Vector3(cx + 4.6, 14.4, cz + 1.0));
  // halle des turbines et chaudière
  b.box(cx - 2.2, 0.22, cz + 2.4, 7.6, 3.8, 3.8, '#dfe5ea');
  b.panel(cx - 2.2, 3.0, cz + 4.33, 7.0, 0.9, 'z', GLASS);
  b.gable(cx - 2.2, 4.02, cz + 2.4, 7.8, 1.0, 4.0, '#9aa7b3', 0);
  b.box(cx + 1.6, 0.22, cz + 2.8, 2.2, 5.4, 2.4, '#cdd6dd');
  // poste de transformation : transformateurs et pylônes
  for (let k = 0; k < 3; k++) {
    b.box(cx - 4.4 + k * 1.3, 0.22, cz - 5.0 + 1.5, 0.9, 1.0, 1.0, '#9fb3c7');
    b.cyl(cx - 4.4 + k * 1.3, 1.2, cz - 3.5, 0.12, 1.3, '#e9ecef', 6);
  }
  c.out.anchors['factory'] = new THREE.Vector3(cx, 15, cz);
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
      if (rnd() < 0.55) glassTower(b, cx + ox, cz + oz, 4.4, 4.4, 7 + Math.floor(rnd() * 6), pick(rnd, ['#eef0f2', '#e2e6ea', '#d6dde3']), pick(rnd, ['#a8c8dc', '#b4d2e2', '#9fc3d8']), { setback: rnd() < 0.5 });
      else apartment(b, cx + ox, cz + oz, 4.6, 4.4, { floors: 5 + Math.floor(rnd() * 3), wall: pick(rnd, P.walls), trim: P.trim, window: GLASS, roofKind: 'flat', roof: '#a8cc8e', balconies: true, waterTank: false, shopFront: rnd() < 0.4 ? pick(rnd, ['#3f6fb8', '#f2c14e', '#4f9d5d']) : null });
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
      apartment(b, cx + ox, cz + oz, 4.4 + rnd() * 0.6, 4.2 + rnd() * 0.6, { floors: 3 + Math.floor(rnd() * 3), wall: pick(rnd, P.walls), trim: P.trim, window: GLASS, roofKind: 'flat', roof: '#a8cc8e', balconies: rnd() < 0.7 });
    return;
  }
  for (const [ox, oz] of [
    [-q, -q],
    [q, -q],
    [-q, q],
    [q, q],
  ] as const)
    house(b, cx + ox, cz + oz, 3.6, 3.0, pick(rnd, ['#f4f1ea', '#e6eaee', '#eaf0e4', '#e9eef0']), pick(rnd, ['#8f9aa5', '#7e8c99', '#9fb7a0']), P, rnd() < 0.5 ? 0 : Math.PI / 2);
}

/** Terminal logistique au nord (cargos, portiques), parc d'éoliennes à l'ouest, alignements d'arbres. */
function decor(b: GeoBuilder, out: CityOut, half: number): void {
  const rnd = prng(2023);
  buildHarbor(b, {
    side: '-z',
    quay: 43.4,
    style: 'logistics',
    rnd,
    out,
    water: '#a6cde4',
    waterLight: '#c9e5f3',
    apron: '#dcdedd',
    gantry: '#5e86b4',
    hulls: ['#3f6fb8', '#e9e6dc', '#4a9aa5', '#5f7fa6'],
    gantryX: [-14, 22, 56],
  });
  // parc éolien à l'ouest : pelouse sur les deux colonnes libres, 8 éoliennes en quinconce, rotors face à la caméra
  b.box(-50, 0, 20, 34, 0.2, 106, '#c3e0a6');
  for (let k = 0; k < 4; k++) {
    turbineTower(b, out, -42, -20 + k * 20, 15, 7.5, Math.PI / 4);
    turbineTower(b, out, -60, -10 + k * 20, 15, 7.5, Math.PI / 4);
  }
  for (let s = -half + 10; s <= half; s += 8) {
    for (const [x, z] of [
      [s, half + 4],
      [half + 4, s],
    ] as const)
      streetTree(b, x, z, 1.0 + rnd() * 0.4, P.foliage, P.trunk, rnd);
  }
}

export const eurozoneTheme: Theme = {
  id: 'eurozone',
  palette: P,
  light: { sun: '#fff6e8', sunIntensity: 2.6, sunDir: [-32, 60, 22], hemiSky: '#f1f5fc', hemiGround: '#dfe8d2', hemiIntensity: 1.3 },
  roads: 'asphalt',
  lamps: true,
  vehicle: 'car',
  traffic: 0.95,
  bounds: { x0: -31, x1: 83, z0: -31, z1: 83 },
  focus: { x: -8, z: -8 },
  fleets: [{ kind: 'container', count: 6, speed: 4.4, colors: ['#e9e6dc', '#3f6fb8', '#f2f2f2', '#4f9d5d'], driver: 'pace', min: 0.2 }],
  extras: ['ships', 'gantries', 'turbines', 'beacons'],
  layout: (i, j) => (j <= -2 || i <= -2 ? 'void' : undefined),
  bank: ecb,
  signature: esplanade,
  industry: powerPlant,
  filler,
  stall: (b, c, x, z, rotY, k) => stall(b, c, x, z, P.awnings[k % P.awnings.length] ?? ['#3f6fb8', '#fff6e6'], '#d9c3a0', ['#e0533f', '#f2c14e', '#6aa35d', '#e88b4a'], rotY),
  decor,
};
