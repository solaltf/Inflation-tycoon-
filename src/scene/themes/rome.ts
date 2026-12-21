// Tuto — Rome, 301 ap. J.-C. (édit du maximum de Dioclétien) : forum pavé clair, temple de la Monnaie à colonnes,
// insulae à toits de tuiles, ateliers de frappe, aqueduc en bordure, cyprès et pins parasols ; lumière méditerranéenne.

import * as THREE from 'three';
import { colonnade, cypress, shade, stall, umbrellaPine } from '../buildings';
import type { GeoBuilder } from '../kit';
import { pick } from '../kit';
import type { BlockCtx, CityOut, Palette, Theme } from '../types';

const P: Palette = {
  sky: '#fdf4e6',
  ground: '#e8ddbc',
  grass: '#d3e1a9',
  grass2: '#c7da9b',
  road: '#e6d9bf',
  roadLine: '#d6c7a8',
  sidewalk: '#f2e8d4',
  curb: '#ddceb2',
  plaza: '#f6eee0',
  plaza2: '#ece0c9',
  walls: ['#f4ddc0', '#efd1af', '#f7e8d2', '#eac9a6', '#f3e2ca', '#f0d6bc'],
  roofs: ['#d9825b', '#cd7350', '#e2916a', '#c9694a'],
  trim: '#fbf4e8',
  window: '#8f6c53',
  door: '#7b5a44',
  brick: '#c97c56',
  stone: '#f0e8d8',
  foliage: ['#93b56d', '#86aa62', '#a0c078'],
  trunk: '#8b6b4d',
  awnings: [
    ['#d9533f', '#f7ead0'],
    ['#e6b23b', '#f7ead0'],
    ['#5f9d5a', '#f7ead0'],
  ],
  people: ['#c9553f', '#e2c48f', '#f3eee2', '#6f8fbf', '#a8b86a', '#b97a9a', '#d98c4a'],
  vehicles: ['#a77b51', '#93683f', '#b88c5e'],
  gold: '#e7b83b',
};

/** Temple de la Monnaie : podium à degrés, péristyle de colonnes, cella, fronton + pièce d'or au faîte. */
function temple(b: GeoBuilder, c: BlockCtx): void {
  const { cx, cz } = c;
  const marble = '#fbf6ec';
  // podium à degrés
  b.box(cx, 0.22, cz, 10.4, 0.5, 9.6, shade(P.stone, -0.06));
  b.box(cx, 0.72, cz, 9.8, 0.5, 9.0, P.stone);
  b.box(cx, 1.22, cz - 0.4, 9.2, 0.5, 8.0, marble);
  // escalier frontal (+Z, vers la place)
  for (let k = 0; k < 4; k++) b.box(cx, 0.22 + k * 0.35, cz + 4.6 - k * 0.35, 5.2, 0.35, 0.8, marble);
  // cella
  b.box(cx, 1.72, cz - 1.0, 6.4, 5.2, 5.4, '#f6efe1');
  b.panel(cx, 3.4, cz + 1.74, 1.6, 3.2, 'z', '#a57d58');
  // colonnes : façade 6, côtés 5
  const h = 5.4;
  colonnade(b, cx - 3.9, 1.72, cz + 3.0, 6, 1.56, h, 0.32, marble);
  colonnade(b, cx - 3.9, 1.72, cz - 3.4, 5, 1.6, h, 0.32, marble, 'z');
  colonnade(b, cx + 3.9, 1.72, cz - 3.4, 5, 1.6, h, 0.32, marble, 'z');
  // entablement + fronton (faîtage selon Z)
  b.box(cx, 1.72 + h, cz - 0.4, 9.0, 0.7, 8.2, marble);
  b.box(cx, 2.42 + h, cz - 0.4, 9.3, 0.18, 8.5, shade(marble, -0.08));
  b.gable(cx, 2.6 + h, cz - 0.4, 8.6, 1.9, 9.0, P.roofs[0] ?? '#d9825b', Math.PI / 2);
  b.panel(cx, 3.2 + h, cz + 4.06, 3.2, 0.7, 'z', marble);
  // pièce d'or (Moneta) au faîte du fronton
  b.coin(cx, 5.2 + h, cz + 4.0, 0.85, 0.25, P.gold);
  b.box(cx, 4.45 + h, cz + 4.0, 0.25, 0.4, 0.25, P.gold);
  // statues de part et d'autre de l'escalier
  for (const s of [-1, 1]) {
    b.box(cx + s * 3.6, 0.22, cz + 4.6, 0.9, 1.4, 0.9, P.stone);
    b.blob(cx + s * 3.6, 2.2, cz + 4.6, 0.4, '#e9dcc4', 1.6);
  }
  c.out.anchors['bank'] = new THREE.Vector3(cx, 11.5, cz + 2);
}

/** Basilique / portique du forum : longue halle, claire-voie, colonnade, colonne honorifique. */
function basilica(b: GeoBuilder, c: BlockCtx): void {
  const { cx, cz } = c;
  b.box(cx, 0.22, cz, 10, 0.4, 8, P.stone);
  b.box(cx - 0.4, 0.62, cz - 0.6, 8.4, 4.6, 5.6, '#f5ead8');
  b.box(cx - 0.4, 5.22, cz - 0.6, 6, 2.2, 3.4, '#f8eedf');
  b.windows(cx - 0.4, cz - 0.6, 6, 3.4, 5.22, 1, 2.2, P.window, { ww: 0.5, wh: 0.9, spacing: 1.2 });
  b.gable(cx - 0.4, 7.42, cz - 0.6, 6.4, 1.3, 3.8, P.roofs[1] ?? '#cd7350');
  b.gable(cx - 0.4, 5.22, cz - 0.6, 8.8, 0.9, 6.0, P.roofs[2] ?? '#e2916a');
  colonnade(b, cx - 4.4, 0.62, cz + 3.0, 8, 1.15, 3.8, 0.22, '#fbf6ec');
  colonnade(b, cx + 4.4, 0.62, cz - 3.2, 6, 1.15, 3.8, 0.22, '#fbf6ec', 'z');
  b.box(cx - 0.4, 4.42, cz + 3.0, 9.2, 0.35, 0.8, '#fbf6ec');
  b.box(cx + 4.4, 4.42, cz - 0.3, 0.8, 0.35, 6.4, '#fbf6ec');
  // colonne honorifique
  b.box(cx + 4.2, 0.62, cz + 4.2, 1.2, 1.0, 1.2, P.stone);
  b.cyl(cx + 4.2, 1.62, cz + 4.2, 0.35, 7, '#fbf6ec', 10);
  b.blob(cx + 4.2, 9.0, cz + 4.2, 0.4, P.gold, 1.4);
}

/** Atelier de frappe et fours : bâtiments bas à tuiles, fours en coupole fumants. */
function mint(b: GeoBuilder, c: BlockCtx): void {
  const { cx, cz } = c;
  b.box(cx - 1.5, 0.22, cz - 1, 7, 3.2, 5, '#efd3b2');
  b.windows(cx - 1.5, cz - 1, 7, 5, 0.22, 1, 3.2, P.window, { ww: 0.5, wh: 0.8, spacing: 1.6 });
  b.pyramid(cx - 1.5, 3.42, cz - 1, 7.4, 1.2, 5.4, P.roofs[3] ?? '#c9694a');
  b.box(cx - 1.5, 0.22, cz + 2.6, 7, 0.2, 1.8, '#d7c3a3');
  colonnade(b, cx - 4.6, 0.22, cz + 3.3, 5, 1.55, 2.6, 0.14, '#e9dcc4');
  b.box(cx - 1.5, 2.82, cz + 2.6, 7.2, 0.2, 2.0, '#b97a52');
  for (const [kx, kz] of [
    [3.6, -2.6],
    [3.6, 1.6],
  ] as const) {
    b.cyl(cx + kx, 0.22, cz + kz, 1.5, 1.4, '#d8a37c', 12);
    b.dome(cx + kx, 1.62, cz + kz, 1.5, '#cf946c', 0.8);
    b.cyl(cx + kx, 2.4, cz + kz, 0.35, 2.4, shade(P.brick, -0.1), 8);
    c.out.chimneys.push(new THREE.Vector3(cx + kx, 5.0, cz + kz));
  }
  // lingots / tas de bois
  b.box(cx + 1.2, 0.22, cz + 4.4, 1.6, 0.5, 0.8, '#9b7653');
  c.out.anchors['factory'] = c.out.anchors['factory'] ?? new THREE.Vector3(cx + 3.6, 7, cz - 0.4);
}

/** Insula : immeuble de rapport 2-4 niveaux, rez-de-chaussée à boutiques (tabernae), toit en croupe de tuiles. */
function insula(b: GeoBuilder, x: number, z: number, w: number, d: number, floors: number, c: BlockCtx): void {
  const wall = pick(c.rnd, P.walls);
  const roof = pick(c.rnd, P.roofs);
  const fh = 2.5;
  b.box(x, 0.22, z, w, floors * fh, d, wall);
  b.box(x, 0.22, z, w + 0.08, fh * 0.9, d + 0.08, shade(wall, -0.06));
  // arcades des tabernae
  for (let k = -1; k <= 1; k++) {
    b.panel(x + k * (w / 3.2), 1.1, z + d / 2 + 0.06, w / 4.2, 1.7, 'z', shade(wall, -0.45));
    b.panel(x + w / 2 + 0.06, 1.1, z + k * (d / 3.2), d / 4.2, 1.7, 'x', shade(wall, -0.45));
  }
  b.windows(x, z, w, d, 0.22, floors, fh, P.window, { ww: 0.5, wh: 0.8, spacing: 1.4, skipGround: true });
  // balcon de bois
  if (floors >= 3) b.box(x, 0.22 + fh * 1.05, z + d / 2 + 0.35, w * 0.7, 0.12, 0.7, '#9b7653');
  b.box(x, 0.22 + floors * fh, z, w + 0.3, 0.16, d + 0.3, P.trim);
  b.pyramid(x, 0.38 + floors * fh, z, w + 0.5, 1.2, d + 0.5, roof);
}

/** Domus : maison à atrium (4 ailes autour d'une cour avec bassin). */
function domus(b: GeoBuilder, x: number, z: number, s: number, c: BlockCtx): void {
  const wall = pick(c.rnd, P.walls);
  const roof = pick(c.rnd, P.roofs);
  const t = s * 0.3;
  for (const [ox, oz, w, d] of [
    [0, -(s - t) / 2, s, t],
    [0, (s - t) / 2, s, t],
    [-(s - t) / 2, 0, t, s - 2 * t],
    [(s - t) / 2, 0, t, s - 2 * t],
  ] as const) {
    b.box(x + ox, 0.22, z + oz, w, 2.8, d, wall);
    b.gable(x + ox, 3.02, z + oz, w + 0.3, 0.9, d + 0.3, roof, w >= d ? 0 : Math.PI / 2);
  }
  b.box(x, 0.22, z, s - 2 * t, 0.05, s - 2 * t, '#e6d8be');
  b.box(x, 0.25, z, 1.2, 0.08, 1.2, '#9cc9e6');
  b.panel(x, 1.2, z + s / 2 + 0.05, 0.9, 1.8, 'z', P.door);
}

function filler(b: GeoBuilder, c: BlockCtx, ring: number): void {
  const { cx, cz, size, rnd } = c;
  const q = size / 4;
  if (ring >= 3 && rnd() < 0.45) {
    // jardins, vignes, cyprès
    b.box(cx, 0.22, cz, size, 0.04, size, P.grass2);
    for (let r = -2; r <= 2; r++) b.box(cx, 0.26, cz + r * 2, size - 1.5, 0.35, 0.35, '#8fae62');
    for (let k = 0; k < 4; k++) cypress(b, cx - size / 2 + 0.8 + k * 3.2, cz - size / 2 + 0.6, 2.2, '#5f8a4a', P.trunk);
    domus(b, cx + q, cz + q, 4.6, c);
    return;
  }
  const lots: [number, number][] = [
    [-q, -q],
    [q, -q],
    [-q, q],
    [q, q],
  ];
  for (const [ox, oz] of lots) {
    const r = rnd();
    if (ring <= 1 || r < 0.55) insula(b, cx + ox, cz + oz, 4.4 + rnd() * 0.8, 4.2 + rnd() * 0.8, ring <= 1 ? 3 + Math.floor(rnd() * 2) : 2 + Math.floor(rnd() * 2), c);
    else if (r < 0.85) domus(b, cx + ox, cz + oz, 4.8, c);
    else {
      umbrellaPine(b, cx + ox, cz + oz, 1.1, '#6f9a52', P.trunk);
      cypress(b, cx + ox + 1.6, cz + oz + 1.2, 1.8, '#5f8a4a', P.trunk);
    }
  }
}

/** Aqueduc en bordure nord (z = −50) : piles, arcs, canal ; campagne au-delà. */
function decor(b: GeoBuilder, out: CityOut, half: number): void {
  void out;
  const z = -50;
  const pierH = 7;
  const span = 4;
  for (let x = -half - 20; x <= half + 20; x += span) {
    b.box(x, 0, z, 1.0, pierH, 1.6, '#e3cfae');
    b.arch(x + span / 2, pierH, z, (span - 1.0) / 2, 0.45, '#e9d7b8');
  }
  b.box(0, pierH, z, half * 2 + 44, 1.4, 1.8, '#ead9bb');
  b.box(0, pierH + 1.4, z, half * 2 + 44, 0.6, 1.2, '#d9c3a0');
  b.box(0, pierH + 1.4, z, half * 2 + 44, 0.62, 0.7, '#9cc9e6');
  // champs et oliviers hors les murs
  for (let k = 0; k < 10; k++) {
    const x = -half - 8 + ((k * 37) % 30);
    const zz = -half + 6 + ((k * 23) % (half * 2 - 12));
    umbrellaPine(b, x, zz, 1.0, '#7aa05a', P.trunk);
  }
}

export const romeTheme: Theme = {
  id: 'rome',
  palette: P,
  light: { sun: '#fff0d4', sunIntensity: 2.7, sunDir: [-34, 60, 26], hemiSky: '#fff6e8', hemiGround: '#e9d6b4', hemiIntensity: 1.25 },
  roads: 'stone',
  lamps: false,
  vehicle: 'cart',
  bank: temple,
  signature: basilica,
  industry: mint,
  filler,
  stall: (b, c, x, z, rotY, k) => stall(b, c, x, z, P.awnings[k % P.awnings.length] ?? ['#d9533f', '#f7ead0'], '#b08458', ['#d9a45a', '#c0563f', '#8fae4a', '#e8c26a'], rotY),
  decor,
};
