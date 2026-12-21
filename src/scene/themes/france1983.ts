// N5 — France, 1983-1993 (désinflation compétitive) : ville industrielle et portuaire des années 1980, lumière de fin
// d'après-midi. Bassin maritime en bordure de carte (eau pastel), portiques et piles de conteneurs, cargos, usines,
// immeubles haussmanniens et siège administratif. Les quais s'animent avec le solde commercial B (indice `pace`).

import * as THREE from 'three';
import { apartment, factory, house, shade, stall } from '../buildings';
import type { GeoBuilder } from '../kit';
import { pick, prng } from '../kit';
import { buildHarbor } from '../port';
import { flag, glassTower, streetTree } from '../props';
import type { BlockCtx, CityOut, Palette, Theme } from '../types';

const P: Palette = {
  sky: '#e9f2fb',
  ground: '#dfe6d6',
  grass: '#c5dfa6',
  grass2: '#b8d799',
  road: '#8f979f',
  roadLine: '#f7f6ef',
  sidewalk: '#e3e2dc',
  curb: '#cfcdc4',
  plaza: '#ece8de',
  plaza2: '#ddd8cb',
  walls: ['#ece4d2', '#e3d8c2', '#d9ccb2', '#f0e9da', '#d7dde3', '#c9d3da'],
  roofs: ['#7f8a94', '#6f7a85', '#8f867a'],
  trim: '#f8f5ec',
  window: '#9dbbd1',
  door: '#4b3f3a',
  brick: '#b4624a',
  stone: '#ece6d8',
  foliage: ['#80b56b', '#6da45e', '#8ec276', '#76ad62'],
  trunk: '#7b5d45',
  awnings: [
    ['#d9534f', '#fff6e6'],
    ['#4a78c2', '#fff6e6'],
    ['#f2c14e', '#fff6e6'],
    ['#4f9d5d', '#fff6e6'],
  ],
  people: ['#d9534f', '#4a78c2', '#f2c14e', '#5aa36b', '#f2f2f2', '#8a5bb0', '#e88b4a', '#3f4a5a'],
  vehicles: ['#e9e6dc', '#d9534f', '#4a78c2', '#f4f4f4', '#9aa4b1', '#2f3a44', '#e9c93a', '#5aa36b'],
  gold: '#e3b33b',
};

/** Siège administratif (ministère / SME) : long corps haussmannien à mansarde de zinc, avant-corps à fronton, drapeaux. */
function ministry(b: GeoBuilder, c: BlockCtx): void {
  const { cx, cz } = c;
  const stone = '#ebe1c9';
  const top = apartment(b, cx, cz - 0.6, 10.8, 6.6, { floors: 5, floorH: 2.6, wall: stone, trim: P.trim, window: P.window, roofKind: 'mansard', roof: '#7f8a94', chimneys: 4, balconies: true });
  b.box(cx, 0.2, cz + 3.4, 4.2, 5 * 2.6 + 0.4, 1.0, shade(stone, 0.05));
  b.windows(cx, cz + 3.4, 4.2, 1.0, 0.2, 5, 2.6, P.window, { ww: 0.7, wh: 1.3, spacing: 1.4 });
  b.gable(cx, 0.2 + 5 * 2.6 + 0.4, cz + 3.4, 4.6, 1.4, 1.3, shade(stone, 0.1), 0);
  b.panel(cx, 2.2, cz + 3.92, 1.6, 2.4, 'z', '#4b3f3a');
  b.coin(cx, 0.2 + 5 * 2.6 + 0.95, cz + 4.1, 0.5, 0.08, P.gold);
  // mâts : tricolore et fanion bleu à étoiles dorées (monnaie commune)
  flag(b, cx - 5.4, cz + 3.4, 7.0);
  flag(b, cx + 5.4, cz + 3.4, 7.0, ['#3f5f9e', '#3f5f9e', '#3f5f9e']);
  b.coin(cx + 5.62, 6.6, cz + 3.43, 0.26, 0.04, P.gold);
  c.out.anchors['bank'] = new THREE.Vector3(cx, top + 4, cz + 1);
}

/** Immeubles de bureaux des années 1980 (verre et pierre) autour d'un parvis. */
function offices(b: GeoBuilder, c: BlockCtx): void {
  const { cx, cz } = c;
  glassTower(b, cx - 2.4, cz - 2.0, 5.4, 5.0, 10, '#d7dde3', '#8fb4cf');
  glassTower(b, cx + 3.2, cz + 2.4, 4.0, 4.0, 7, '#ece4d6', '#9fbfd6');
  apartment(b, cx - 2.6, cz + 3.6, 5, 3.2, { floors: 3, wall: '#e6d6c0', trim: P.trim, window: P.window, shopFront: '#4a78c2', roofKind: 'mansard', roof: '#7f8a94' });
  c.out.anchors['offices'] = new THREE.Vector3(cx - 2.4, 28, cz - 2);
}

/** Usines portuaires : halle à sheds, cheminées, silos, entrepôt de stockage. */
function industry(b: GeoBuilder, c: BlockCtx): void {
  const { cx, cz, rnd } = c;
  const flip = rnd() < 0.5 ? 1 : -1;
  factory(b, c, cx - 1.4, cz + 1.0 * flip, 8, 6, '#cdb59c', '#7f8a94', P.brick, P, 2, 13);
  for (let k = 0; k < 2; k++) {
    const sx = cx + 2.4 + k * 2.1;
    b.cyl(sx, 0.22, cz - 3.8 * flip, 0.95, 6.4, '#e7e9ec', 14);
    b.dome(sx, 6.62, cz - 3.8 * flip, 0.95, '#cfd4da', 0.6);
  }
  b.box(cx + 4.6, 0.22, cz + 3.0 * flip, 2.2, 3.2, 3.6, '#e6e0d2');
  b.gable(cx + 4.6, 3.42, cz + 3.0 * flip, 2.4, 1.0, 3.8, '#7f8a94', Math.PI / 2);
  c.out.anchors['factory'] = c.out.anchors['factory'] ?? new THREE.Vector3(cx - 1.4, 16, cz + 1.0 * flip);
}

function filler(b: GeoBuilder, c: BlockCtx, ring: number): void {
  const { cx, cz, size, rnd } = c;
  const q = size / 4;
  if (ring === 1) {
    if (rnd() < 0.4) {
      glassTower(b, cx - q, cz - q, 4.6, 4.6, 7 + Math.floor(rnd() * 5), pick(rnd, ['#d7dde3', '#e3dccf', '#cfd6dd']), pick(rnd, ['#8fb4cf', '#9fbfd6']));
      apartment(b, cx + q, cz + q, 4.8, 4.6, { floors: 5, wall: pick(rnd, P.walls), trim: P.trim, window: P.window, roofKind: 'mansard', roof: '#7f8a94', chimneys: 2, balconies: true, shopFront: pick(rnd, ['#d9534f', '#4a78c2', '#f2c14e']) });
      apartment(b, cx + q, cz - q, 4.6, 4.6, { floors: 6, wall: pick(rnd, P.walls), trim: P.trim, window: P.window, roofKind: 'mansard', roof: '#6f7a85', chimneys: 2, balconies: true });
      apartment(b, cx - q, cz + q, 4.6, 4.6, { floors: 5, wall: pick(rnd, P.walls), trim: P.trim, window: P.window, roofKind: 'mansard', roof: '#7f8a94', chimneys: 2, balconies: true });
    } else {
      for (const [ox, oz] of [
        [-q, -q],
        [q, -q],
        [-q, q],
        [q, q],
      ] as const)
        apartment(b, cx + ox, cz + oz, 4.8, 4.6, { floors: 5 + Math.floor(rnd() * 2), wall: pick(rnd, P.walls), trim: P.trim, window: P.window, roofKind: 'mansard', roof: pick(rnd, P.roofs), chimneys: 2, balconies: true, shopFront: rnd() < 0.4 ? pick(rnd, ['#d9534f', '#4a78c2', '#f2c14e', '#4f9d5d']) : null });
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
      apartment(b, cx + ox, cz + oz, 4.4 + rnd() * 0.6, 4.4 + rnd() * 0.6, { floors: 3 + Math.floor(rnd() * 3), wall: pick(rnd, P.walls), trim: P.trim, window: P.window, roofKind: rnd() < 0.5 ? 'mansard' : 'gable', roof: pick(rnd, P.roofs), chimneys: 1, balconies: rnd() < 0.4 });
    return;
  }
  for (const [ox, oz] of [
    [-q, -q],
    [q, -q],
    [-q, q],
    [q, q],
  ] as const)
    house(b, cx + ox, cz + oz, 3.6, 3.0, pick(rnd, ['#f4efe4', '#dfe6ee', '#f2e4cf', '#e6eedf', '#f6dccf']), pick(rnd, ['#8a6f5e', '#6f7a85', '#9a5f4a', '#7d8a6a']), P, rnd() < 0.5 ? 0 : Math.PI / 2);
}

/** Port : bassin sur le bord ouest de la carte (eau pastel), quai, portiques, conteneurs, jetée et phare. */
function decor(b: GeoBuilder, out: CityOut, half: number): void {
  const rnd = prng(83);
  buildHarbor(b, {
    side: '-x',
    quay: 43.4,
    style: 'maritime',
    rnd,
    out,
    water: '#a9d4e8',
    waterLight: '#c9e7f3',
    apron: '#d6d4cc',
    gantry: '#e0705a',
    hulls: ['#5f7fa6', '#8a5f4a', '#4f8a82', '#9aa4b1'],
    gantryX: [-34, -2, 30],
  });
  // alignement d'arbres sur les autres côtés
  for (let s = -half; s <= half; s += 8) {
    for (const [x, z] of [
      [s, half + 4],
      [s, -half - 4],
      [half + 4, s],
    ] as const)
      streetTree(b, x, z, 1.0 + rnd() * 0.4, P.foliage, P.trunk, rnd);
  }
}

export const france1983Theme: Theme = {
  id: 'france1983',
  palette: P,
  light: { sun: '#ffe6c8', sunIntensity: 2.5, sunDir: [-48, 44, 18], hemiSky: '#eef3fa', hemiGround: '#e0ddcb', hemiIntensity: 1.25 },
  roads: 'asphalt',
  lamps: true,
  vehicle: 'car',
  traffic: 0.85,
  bounds: { x0: -31, x1: 83, z0: -83, z1: 83 },
  focus: { x: -12, z: 2 },
  fleets: [{ kind: 'container', count: 5, speed: 4.2, colors: ['#e9e6dc', '#4a78c2', '#d9534f', '#f2c14e'], driver: 'pace', min: 0.2 }],
  extras: ['ships', 'gantries'],
  layout: (i) => (i <= -2 ? 'void' : undefined),
  bank: ministry,
  signature: offices,
  industry,
  filler,
  stall: (b, c, x, z, rotY, k) => stall(b, c, x, z, P.awnings[k % P.awnings.length] ?? ['#d9534f', '#fff6e6'], '#c79a6a', ['#e0533f', '#f2c14e', '#6aa35d', '#e88b4a'], rotY),
  decor,
};
