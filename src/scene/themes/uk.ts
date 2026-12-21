// N3 — Royaume-Uni, 1958-1968 : quartier londonien lumineux et dense (esprit « maquette architecturale »).
// Tour horloge type Big Ben, Bank of England monumentale (colonnade, fronton, symbole doré), usines en briques rouges
// et cheminées fumantes, place du marché colorée, bus rouges à impériale, chantier à grue jaune.

import * as THREE from 'three';
import { apartment, colonnade, factory, house, shade, stall } from '../buildings';
import type { GeoBuilder } from '../kit';
import { pick } from '../kit';
import { clockTower, flag, glassTower, phoneBox, streetTree } from '../props';
import type { BlockCtx, CityOut, Palette, Theme } from '../types';

const P: Palette = {
  sky: '#eef7f1',
  ground: '#dce8cf',
  grass: '#c6e0a4',
  grass2: '#b9d896',
  road: '#a1a6ae',
  roadLine: '#f7f6ef',
  sidewalk: '#e8e5de',
  curb: '#d3cfc6',
  plaza: '#f0e8d8',
  plaza2: '#e2d8c4',
  walls: ['#ecdfc6', '#dcc7a2', '#c98d6c', '#b9644a', '#e3cfae', '#d2dbe2', '#f1e6d1'],
  roofs: ['#7b8691', '#6c7580', '#a1665a'],
  trim: '#fbf7ec',
  window: '#9cc0d8',
  door: '#4a3d6b',
  brick: '#b5523b',
  stone: '#ebdfc4',
  foliage: ['#7fb36a', '#6da45e', '#8dc176', '#78ae64'],
  trunk: '#7b5d45',
  awnings: [
    ['#e4533f', '#fff4e0'],
    ['#f3c24b', '#fff4e0'],
    ['#3f8f5a', '#fff4e0'],
    ['#3d73c4', '#fff4e0'],
    ['#e07aa0', '#fff4e0'],
  ],
  people: ['#d9473e', '#3d73c4', '#f3c24b', '#4f9d5d', '#f2f2f2', '#8a5bb0', '#e88b4a', '#2f3a4a'],
  vehicles: ['#2b2f36', '#c9362f', '#3f6fb0', '#e9e6dc', '#4f7d5a', '#8a8f98', '#2f3a44', '#d9a441'],
  gold: '#e3b33b',
};

/** Bank of England : soubassement à bossages, colonnade corinthienne, fronton, lanterne et statue dorée sur le toit. */
function bankOfEngland(b: GeoBuilder, c: BlockCtx): void {
  const { cx, cz } = c;
  const stone = '#ece0c6';
  const w = 10.8;
  const d = 8.2;
  // soubassement à bossages
  b.box(cx, 0.22, cz, w + 0.3, 2.2, d + 0.3, shade(stone, -0.16));
  for (let k = 0; k < 4; k++) b.box(cx, 0.55 + k * 0.5, cz, w + 0.36, 0.07, d + 0.36, shade(stone, -0.28));
  // corps : mur plein presque aveugle, fenêtres hautes et rares (la Banque est célèbre pour sa façade fermée)
  b.box(cx, 2.42, cz, w, 4.8, d, stone);
  b.windows(cx, cz, w, d, 2.42, 1, 4.8, '#8196ab', { ww: 0.6, wh: 1.6, spacing: 2.1 });
  for (let k = -5; k <= 5; k++) b.box(cx + k * 1.0, 2.42, cz + d / 2 + 0.06, 0.26, 4.6, 0.14, shade(stone, 0.12));
  for (let k = -3; k <= 3; k++) b.box(cx + w / 2 + 0.06, 2.42, cz + k * 1.1, 0.14, 4.6, 0.26, shade(stone, 0.12));
  // perron et colonnade de façade (8 colonnes) sous un entablement et un fronton
  for (let k = 0; k < 3; k++) b.box(cx, 0.22 + k * 0.26, cz + d / 2 + 1.7 - k * 0.45, 8.2 - k * 0.3, 0.26, 0.5, shade(stone, -0.08 - k * 0.02));
  b.box(cx, 0.22, cz + d / 2 + 0.5, 8.2, 0.9, 2.0, shade(stone, -0.05));
  colonnade(b, cx - 3.5, 1.12, cz + d / 2 + 1.1, 8, 1.0, 6.1, 0.26, '#fffaf0');
  b.box(cx, 7.22, cz + d / 2 + 0.7, 8.6, 0.6, 2.2, '#f4ead2');
  b.gable(cx, 7.82, cz + d / 2 + 0.7, 8.6, 1.5, 2.2, '#f0e5cc', 0);
  b.panel(cx, 3.3, cz + d / 2 + 0.07, 1.7, 2.8, 'z', '#473a63');
  // corniche et attique
  const top = 7.22;
  b.box(cx, top, cz, w + 0.6, 0.5, d + 0.6, shade(stone, 0.08));
  b.box(cx, top + 0.5, cz, w - 1.0, 0.9, d - 1.0, shade(stone, -0.04));
  // tambour, lanterne et dôme
  b.cyl(cx - 0.4, top + 1.4, cz - 0.6, 2.6, 1.8, '#f2e8d0', 16);
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    b.box(cx - 0.4 + Math.cos(a) * 2.6, top + 1.5, cz - 0.6 + Math.sin(a) * 2.6, 0.25, 1.5, 0.25, '#fffaf0');
  }
  b.dome(cx - 0.4, top + 3.2, cz - 0.6, 2.6, '#a8c3b3', 0.55);
  b.cyl(cx - 0.4, top + 4.6, cz - 0.6, 0.6, 0.9, '#f2e8d0', 10);
  // symbole doré : statue sur socle, bras levés, globe
  const gx = cx - 0.4;
  const gz = cz - 0.6;
  const gy = top + 5.5;
  b.cyl(gx, gy, gz, 0.35, 0.5, '#d4a93a', 8);
  b.cone(gx, gy + 0.5, gz, 0.42, 1.5, P.gold, 8);
  b.blob(gx, gy + 2.15, gz, 0.26, P.gold, 1, true);
  b.box(gx - 0.45, gy + 1.7, gz, 0.9, 0.12, 0.12, P.gold, -0.5);
  b.box(gx + 0.45, gy + 1.7, gz, 0.9, 0.12, 0.12, P.gold, 0.5);
  b.blob(gx + 0.78, gy + 2.1, gz, 0.2, '#f2cf62', 1, true);
  // mâts et drapeaux de part et d'autre du perron
  flag(b, cx - 4.9, cz + d / 2 + 2.1, 6.2, ['#3f5f9e', '#fbfbf7', '#d9473e']);
  flag(b, cx + 4.9, cz + d / 2 + 2.1, 6.2, ['#d9473e', '#fbfbf7', '#3f5f9e']);
  c.out.anchors['bank'] = new THREE.Vector3(cx - 0.4, gy + 4, cz - 0.6);
}

/** Tour horloge et palais néo-gothique en pierre dorée (lot signature à l'ouest de la place). */
function bigBen(b: GeoBuilder, c: BlockCtx): void {
  const { cx, cz } = c;
  const stone = '#e8d9a8';
  // palais : long corps à façade de contreforts, créneaux et pavillons
  const w = 10.2;
  const d = 3.8;
  const px = cx + 0.2;
  const pz = cz + 2.5;
  b.box(px, 0.22, pz, w + 0.3, 1.0, d + 0.3, shade(stone, -0.16));
  b.box(px, 1.22, pz, w, 6.4, d, stone);
  b.windows(px, pz, w, d, 1.22, 2, 3.2, '#8aa0b5', { ww: 0.55, wh: 1.5, spacing: 1.2 });
  for (let k = -4; k <= 4; k++) b.box(px + k * 1.2, 1.22, pz + d / 2 + 0.1, 0.34, 6.4, 0.2, shade(stone, 0.12));
  for (let k = -4; k <= 4; k++) b.box(px + k * 1.2, 7.62, pz + d / 2 + 0.05, 0.16, 0.7, 0.16, shade(stone, 0.16));
  b.box(px, 7.62, pz, w + 0.4, 0.3, d + 0.4, shade(stone, 0.1));
  for (let k = -8; k <= 8; k++) b.box(px + k * 0.6, 7.92, pz + d / 2 + 0.1, 0.34, 0.55, 0.34, shade(stone, 0.06));
  b.gable(px, 7.92, pz, w - 0.6, 1.9, d - 0.6, '#728f88', 0);
  for (const k of [-3.6, 0, 3.6]) {
    b.box(px + k, 7.92, pz + 0.4, 0.9, 1.4, 0.9, shade(stone, 0.05));
    b.pyramid(px + k, 9.32, pz + 0.4, 1.0, 2.2, 1.0, '#728f88');
  }
  // petit pavillon d'angle (victoria tower miniature)
  b.box(px + w / 2 - 0.6, 0.22, pz + 0.2, 2.4, 9.2, 2.4, shade(stone, 0.04));
  b.pyramid(px + w / 2 - 0.6, 9.4, pz + 0.2, 2.7, 2.6, 2.7, '#728f88');
  // la tour horloge au fond du lot (ne masque pas le palais)
  const tx = cx - 3.6;
  const tz = cz - 3.6;
  const top = clockTower(b, tx, tz, stone, '#6f9187', P.gold);
  // pelouse et haie devant le palais
  b.box(cx, 0.22, cz + 5.0, size(c) * 0.9, 0.05, 0.9, '#9fc88a');
  c.out.anchors['bigben'] = new THREE.Vector3(tx, top, tz);
}

const size = (c: BlockCtx): number => c.size;

/** Gazomètre : cuve en treillis, colonnes-guides. */
function gasHolder(b: GeoBuilder, x: number, z: number): void {
  b.cyl(x, 0.22, z, 2.5, 1.2, '#8f98a1', 16);
  b.cyl(x, 1.4, z, 2.35, 3.0, '#b9c1c8', 16);
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * Math.PI * 2;
    b.box(x + Math.cos(a) * 2.5, 0.22, z + Math.sin(a) * 2.5, 0.14, 5.4, 0.14, '#6f7882');
  }
  b.cyl(x, 5.5, z, 2.62, 0.18, '#6f7882', 16);
}

/** Usines en briques rouges, sheds, hautes cheminées fumantes, gazomètre. */
function industry(b: GeoBuilder, c: BlockCtx): void {
  const { cx, cz, rnd } = c;
  const flip = rnd() < 0.5 ? 1 : -1;
  factory(b, c, cx - 1.2, cz + 1.2 * flip, 8.4, 6, '#b5523b', '#6f7a85', '#a9442f', P, 2, 14);
  b.box(cx + 4.6, 0.22, cz - 3.4 * flip, 3.4, 3.6, 3.4, '#c9694f');
  b.gable(cx + 4.6, 3.82, cz - 3.4 * flip, 3.7, 1.1, 3.7, '#6f7a85', Math.PI / 2);
  gasHolder(b, cx - 3.2, cz - 3.2 * flip);
  c.out.anchors['factory'] = c.out.anchors['factory'] ?? new THREE.Vector3(cx - 1.2, 15, cz + 1.2 * flip);
}

/** Terrasses géorgiennes, bureaux, maisons mitoyennes selon l'éloignement du centre. */
function filler(b: GeoBuilder, c: BlockCtx, ring: number): void {
  const { cx, cz, size: sz, rnd } = c;
  const q = sz / 4;
  const shop = (): string => pick(rnd, ['#e4533f', '#3f8f5a', '#f3c24b', '#3d73c4', '#e07aa0']);
  if (ring === 1) {
    if (rnd() < 0.35) {
      glassTower(b, cx - q, cz - q, 4.8, 4.6, 8 + Math.floor(rnd() * 4), pick(rnd, ['#e7e3d8', '#d9dde0']), '#8fb4cf');
      apartment(b, cx + q, cz + q, 4.8, 4.6, { floors: 5, wall: pick(rnd, P.walls), trim: P.trim, window: P.window, shopFront: shop(), roofKind: 'mansard', roof: '#6c7580', chimneys: 2 });
      apartment(b, cx + q, cz - q, 4.6, 4.6, { floors: 4, wall: pick(rnd, P.walls), trim: P.trim, window: P.window, roofKind: 'mansard', roof: '#7b8691', chimneys: 2 });
      apartment(b, cx - q, cz + q, 4.6, 4.6, { floors: 4, wall: pick(rnd, P.walls), trim: P.trim, window: P.window, shopFront: shop(), chimneys: 2 });
    } else {
      for (const [ox, oz] of [
        [-q, -q],
        [q, -q],
        [-q, q],
        [q, q],
      ] as const) {
        apartment(b, cx + ox, cz + oz, 4.8, 4.6, {
          floors: 4 + Math.floor(rnd() * 2),
          wall: pick(rnd, P.walls),
          trim: P.trim,
          window: P.window,
          roofKind: rnd() < 0.6 ? 'mansard' : 'flat',
          roof: pick(rnd, P.roofs),
          shopFront: rnd() < 0.55 ? shop() : null,
          chimneys: 2,
          balconies: rnd() < 0.3,
        });
      }
    }
    phoneBox(b, cx + sz / 2 - 0.5, cz + sz / 2 - 0.7, 0);
    return;
  }
  if (ring === 2) {
    for (const [ox, oz] of [
      [-q, -q],
      [q, -q],
      [-q, q],
      [q, q],
    ] as const) {
      apartment(b, cx + ox, cz + oz, 4.6 + rnd() * 0.5, 4.4 + rnd() * 0.5, {
        floors: 3 + Math.floor(rnd() * 2),
        wall: pick(rnd, ['#b9644a', '#c47a5a', '#b5523b', '#cfa77f', '#ecdfc6']),
        trim: P.trim,
        window: P.window,
        roofKind: rnd() < 0.5 ? 'gable' : 'flat',
        roof: pick(rnd, P.roofs),
        chimneys: 2,
        chimneyColor: '#a9442f',
        shopFront: rnd() < 0.25 ? shop() : null,
      });
    }
    phoneBox(b, cx - sz / 2 + 0.6, cz - sz / 2 + 0.6, Math.PI / 2);
    return;
  }
  for (const [ox, oz] of [
    [-q, -q],
    [q, -q],
    [-q, q],
    [q, q],
  ] as const) {
    house(b, cx + ox, cz + oz, 3.6, 3.0, pick(rnd, ['#f4efe4', '#e9d9bd', '#d7a58a', '#e6eedf', '#f2e4cf']), pick(rnd, ['#8a6f5e', '#6f7a85', '#9a5f4a']), P, rnd() < 0.5 ? 0 : Math.PI / 2);
  }
}

/** Marronniers de l'enceinte et foule de la place (revendications) : la foule se masse au sud de la place. */
function decor(b: GeoBuilder, out: CityOut, half: number): void {
  const r = (() => {
    let a = 58;
    return () => {
      a = (a * 16807) % 2147483647;
      return a / 2147483647;
    };
  })();
  for (let s = -half; s <= half; s += 7) {
    for (const [x, z] of [
      [s, -half - 4],
      [s, half + 4],
      [-half - 4, s],
      [half + 4, s],
    ] as const)
      streetTree(b, x, z, 1.0 + r() * 0.5, P.foliage, P.trunk, r);
  }
  // la foule revendicative se rassemble devant le marché
  out.protest = { x: 0, z: 6.0, face: Math.PI / 2 };
}

export const ukTheme: Theme = {
  id: 'uk',
  palette: P,
  light: { sun: '#fff1dc', sunIntensity: 2.6, sunDir: [-30, 58, 26], hemiSky: '#f1f7fc', hemiGround: '#dfe6d0', hemiIntensity: 1.3 },
  roads: 'asphalt',
  lamps: true,
  vehicle: 'oldcar',
  traffic: 0.75,
  fleets: [{ kind: 'bus', count: 7, speed: 4.4, colors: ['#d83a34', '#cf3430', '#e0453d'], driver: 'const', min: 1 }],
  protestBy: 'claims',
  bank: bankOfEngland,
  signature: bigBen,
  industry,
  filler,
  stall: (b, c, x, z, rotY, k) => stall(b, c, x, z, P.awnings[k % P.awnings.length] ?? ['#e4533f', '#fff4e0'], '#c79a6a', ['#e0533f', '#f2c14e', '#6aa35d', '#e88b4a', '#d86fa0'], rotY),
  decor,
};
