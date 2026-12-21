// Bibliothèque de bâtiments procéduraux multi-éléments (fenêtres, corniches, toits, cheminées, colonnes, dômes).
// Tout est ajouté au GeoBuilder statique (fusion = 1 appel de dessin). Aucune logique économique.

import * as THREE from 'three';
import type { GeoBuilder } from './kit';
import { pick } from './kit';
import type { BlockCtx, Palette } from './types';

const shade = (hex: string, k: number): string => {
  const c = new THREE.Color(hex);
  const t = k < 0 ? new THREE.Color('#2a2420') : new THREE.Color('#ffffff');
  return `#${c.lerp(t, Math.abs(k)).getHexString()}`;
};
export { shade };

export interface ApartmentOpts {
  floors: number;
  floorH?: number;
  wall: string;
  roof?: string;
  roofKind?: 'flat' | 'gable' | 'hip' | 'mansard';
  trim: string;
  window: string;
  chimneys?: number;
  chimneyColor?: string;
  shopFront?: string | null;
  balconies?: boolean;
  waterTank?: boolean;
}

/** Immeuble : socle, étages fenêtrés, bandeaux, corniche, toit (plat / deux pans / croupe / mansardé), cheminées. */
export function apartment(b: GeoBuilder, x: number, z: number, w: number, d: number, o: ApartmentOpts): number {
  const fh = o.floorH ?? 2.6;
  const h = o.floors * fh;
  const base = 0.2;
  // socle légèrement débordant
  b.box(x, base, z, w + 0.2, 0.5, d + 0.2, shade(o.wall, -0.18));
  b.box(x, base, z, w, h, d, o.wall);
  // bandeaux d'étage
  for (let f = 1; f < o.floors; f += 2) b.box(x, base + f * fh - 0.08, z, w + 0.12, 0.16, d + 0.12, o.trim);
  // rez-de-chaussée commerçant
  if (o.shopFront) {
    b.box(x, base, z, w + 0.06, fh * 0.85, d + 0.06, shade(o.wall, -0.06));
    b.panel(x, base + fh * 0.4, z + d / 2 + 0.05, w * 0.8, fh * 0.55, 'z', o.window);
    b.panel(x + w / 2 + 0.05, base + fh * 0.4, z, d * 0.8, fh * 0.55, 'x', o.window);
    // auvent du commerce
    b.box(x, base + fh * 0.78, z + d / 2 + 0.35, w * 0.86, 0.12, 0.7, o.shopFront);
    b.box(x + w / 2 + 0.35, base + fh * 0.78, z, 0.7, 0.12, d * 0.86, o.shopFront);
  }
  b.windows(x, z, w, d, base, o.floors, fh, o.window, { skipGround: !!o.shopFront });
  if (o.balconies) {
    for (let f = 1; f < o.floors; f++) b.box(x, base + f * fh + 0.05, z + d / 2 + 0.3, w * 0.5, 0.12, 0.6, o.trim);
  }
  // corniche
  const top = base + h;
  b.box(x, top, z, w + 0.45, 0.28, d + 0.45, o.trim);
  const roof = o.roof ?? shade(o.wall, -0.3);
  switch (o.roofKind ?? 'flat') {
    case 'gable':
      b.gable(x, top + 0.28, z, w + 0.3, Math.min(w, d) * 0.45, d + 0.3, roof, w >= d ? 0 : Math.PI / 2);
      break;
    case 'hip':
      b.pyramid(x, top + 0.28, z, w + 0.3, Math.min(w, d) * 0.38, d + 0.3, roof);
      break;
    case 'mansard':
      b.box(x, top + 0.28, z, w - 0.2, 1.3, d - 0.2, roof);
      b.pyramid(x, top + 1.58, z, w - 0.2, 0.8, d - 0.2, shade(roof, -0.1));
      // lucarnes
      for (let i = -1; i <= 1; i++) {
        b.box(x + i * (w / 3.2), top + 0.6, z + d / 2 - 0.2, 0.7, 0.8, 0.5, o.trim);
        b.panel(x + i * (w / 3.2), top + 0.95, z + d / 2 + 0.06, 0.4, 0.45, 'z', o.window);
      }
      break;
    default:
      // acrotère
      b.box(x, top + 0.28, z + d / 2 - 0.1, w, 0.4, 0.2, o.trim);
      b.box(x, top + 0.28, z - d / 2 + 0.1, w, 0.4, 0.2, o.trim);
      b.box(x + w / 2 - 0.1, top + 0.28, z, 0.2, 0.4, d, o.trim);
      b.box(x - w / 2 + 0.1, top + 0.28, z, 0.2, 0.4, d, o.trim);
      b.box(x, top + 0.28, z, w - 0.4, 0.05, d - 0.4, roof);
      if (o.waterTank) {
        b.cyl(x - w * 0.2, top + 0.3, z - d * 0.15, 0.7, 1.4, '#a98a6a', 10);
        b.cone(x - w * 0.2, top + 1.7, z - d * 0.15, 0.8, 0.6, '#8a6d52', 10);
      } else {
        b.box(x + w * 0.2, top + 0.3, z - d * 0.2, 1.2, 0.8, 1.0, shade(o.trim, -0.1));
      }
  }
  const cc = o.chimneyColor ?? '#a4553f';
  for (let i = 0; i < (o.chimneys ?? 0); i++) {
    const cx = x + (i % 2 === 0 ? -1 : 1) * w * 0.28;
    const cz = z + (i < 2 ? -1 : 1) * d * 0.2;
    b.box(cx, top, cz, 0.55, 2.2, 0.55, cc);
    b.box(cx, top + 2.2, cz, 0.7, 0.18, 0.7, shade(cc, -0.2));
  }
  return top;
}

/** Maison individuelle à toit à deux pans + cheminée en brique. */
export function house(b: GeoBuilder, x: number, z: number, w: number, d: number, wall: string, roof: string, p: Palette, rotY = 0): void {
  b.push(x, 0, z, rotY);
  const h = 3;
  b.box(0, 0.2, 0, w, h, d, wall);
  b.windows(0, 0, w, d, 0.2, 1, h, p.window, { spacing: 1.8 });
  b.panel(0, 1.0, d / 2 + 0.04, 0.8, 1.5, 'z', p.door);
  b.box(0, 3.2, 0, w + 0.5, 0.12, d + 0.5, p.trim);
  b.gable(0, 3.3, 0, w + 0.5, 1.8, d + 0.5, roof);
  b.box(w * 0.25, 3.6, -d * 0.15, 0.5, 1.8, 0.5, p.brick);
  b.pop();
}

/** Usine : halle à toit en sheds, bureaux, 1-2 cheminées en brique cerclées (émetteurs de fumée). */
export function factory(b: GeoBuilder, c: BlockCtx, x: number, z: number, w: number, d: number, wall: string, roof: string, brick: string, p: Palette, stacks = 2, stackH = 13): void {
  const base = 0.2;
  const h = 5;
  b.box(x, base, z, w, h, d, wall);
  b.windows(x, z, w, d, base, 1, h, p.window, { ww: 1.2, wh: 2.2, spacing: 2.2 });
  // sheds (dents de scie)
  const n = Math.max(2, Math.floor(w / 2.6));
  const sw = w / n;
  for (let i = 0; i < n; i++) {
    const sx = x - w / 2 + sw * (i + 0.5);
    b.gable(sx, base + h, z, sw, 1.6, d, roof, Math.PI / 2);
    b.panel(sx + sw * 0.18, base + h + 0.75, z, d * 0.9, 0.9, 'y', p.window);
  }
  // quai et portes
  b.box(x + w / 2 + 0.5, base, z, 1, 0.6, d * 0.7, shade(wall, -0.2));
  b.panel(x + w / 2 + 0.03, base + 1.4, z - d * 0.2, 1.8, 2.6, 'x', shade(wall, -0.45));
  b.panel(x + w / 2 + 0.03, base + 1.4, z + d * 0.2, 1.8, 2.6, 'x', shade(wall, -0.45));
  for (let i = 0; i < stacks; i++) {
    const sx = x - w / 2 + 1.2 + i * 2.2;
    const sz = z - d / 2 - 0.9;
    b.box(sx, base, sz, 1.6, 1.2, 1.6, shade(brick, -0.15));
    b.cyl(sx, base, sz, 0.62, stackH, brick, 10);
    for (let k = 1; k < 4; k++) b.cyl(sx, base + (stackH * k) / 4, sz, 0.7, 0.22, shade(brick, -0.25), 10);
    b.cyl(sx, base + stackH, sz, 0.75, 0.35, shade(brick, -0.3), 10);
    c.out.chimneys.push(new THREE.Vector3(sx, base + stackH + 0.4, sz));
  }
}

/** Arbre stylisé : tronc + 2-3 boules facettées. */
export function tree(b: GeoBuilder, x: number, z: number, s: number, p: Palette, rnd: () => number): void {
  b.cyl(x, 0.2, z, 0.14 * s, 1.4 * s, p.trunk, 5);
  const f = pick(rnd, p.foliage);
  b.blob(x, 1.9 * s, z, 0.95 * s, f, 1.05);
  b.blob(x + 0.45 * s, 1.5 * s, z + 0.3 * s, 0.6 * s, shade(f, 0.1));
  if (rnd() > 0.5) b.blob(x - 0.4 * s, 2.5 * s, z - 0.2 * s, 0.55 * s, shade(f, -0.08));
}

/** Cyprès (Rome). */
export function cypress(b: GeoBuilder, x: number, z: number, s: number, color: string, trunk: string): void {
  b.cyl(x, 0.2, z, 0.1 * s, 0.6 * s, trunk, 5);
  b.blob(x, 1.0 * s, z, 0.5 * s, color, 3.2);
}

/** Pin parasol (Rome). */
export function umbrellaPine(b: GeoBuilder, x: number, z: number, s: number, color: string, trunk: string): void {
  b.cyl(x, 0.2, z, 0.14 * s, 3.2 * s, trunk, 5);
  b.blob(x, 3.6 * s, z, 1.5 * s, color, 0.42);
}

/** Bosquet : grappe d'arbres sur un lot. */
export function grove(b: GeoBuilder, cx: number, cz: number, half: number, n: number, p: Palette, rnd: () => number): void {
  for (let i = 0; i < n; i++) tree(b, cx + (rnd() * 2 - 1) * half, cz + (rnd() * 2 - 1) * half, 0.8 + rnd() * 0.5, p, rnd);
}

/** Rangée de colonnes (fût + chapiteau + base) le long de X, à partir de (x0, z). */
export function colonnade(b: GeoBuilder, x0: number, y: number, z: number, n: number, gap: number, h: number, r: number, color: string, axis: 'x' | 'z' = 'x'): void {
  for (let i = 0; i < n; i++) {
    const cx = axis === 'x' ? x0 + i * gap : x0;
    const cz = axis === 'x' ? z : z + i * gap;
    b.box(cx, y, cz, r * 2.6, 0.25, r * 2.6, color);
    b.cyl(cx, y + 0.25, cz, r, h - 0.5, color, 10);
    b.box(cx, y + h - 0.25, cz, r * 2.8, 0.25, r * 2.8, color);
  }
}

/** Réverbère. */
export function lamp(b: GeoBuilder, x: number, z: number, post: string, head: string): void {
  b.cyl(x, 0.2, z, 0.07, 3.2, post, 5);
  b.box(x, 3.35, z, 0.36, 0.3, 0.36, head);
  b.box(x, 3.65, z, 0.5, 0.08, 0.5, post);
}

/** Petit parc : pelouse, allées, bancs, fontaine, arbres en grappes. */
export function park(b: GeoBuilder, c: BlockCtx, p: Palette): void {
  const { cx, cz, size, rnd } = c;
  b.box(cx, 0.2, cz, size, 0.06, size, p.grass2);
  b.box(cx, 0.26, cz, size, 0.02, 1.1, p.plaza);
  b.box(cx, 0.26, cz, 1.1, 0.02, size, p.plaza);
  b.cyl(cx, 0.26, cz, 1.6, 0.4, p.stone, 14);
  b.cyl(cx, 0.3, cz, 1.3, 0.38, '#9cc9e6', 14);
  b.cyl(cx, 0.6, cz, 0.18, 0.8, p.stone, 8);
  const q = size / 4;
  for (const [sx, sz] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ] as const) {
    grove(b, cx + sx * q, cz + sz * q, q * 0.6, 3, p, rnd);
  }
}

/** Étal de marché : plateau en bois, 4 poteaux, auvent rayé + lambrequin ; 3 emplacements de marchandises. */
export function stall(b: GeoBuilder, c: BlockCtx, x: number, z: number, pair: [string, string], wood: string, goods: string[], rotY = 0): void {
  b.push(x, 0.22, z, rotY);
  b.box(0, 0, 0, 2.4, 0.9, 1.2, wood);
  b.box(0, 0.9, 0, 2.6, 0.08, 1.35, shade(wood, 0.15));
  for (const [sx, sz] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ] as const) {
    b.box(sx * 1.2, 0, sz * 0.6, 0.1, 2.3, 0.1, shade(wood, -0.2));
  }
  const n = 6;
  for (let i = 0; i < n; i++) {
    const col = i % 2 === 0 ? pair[0] : pair[1];
    const sx = -1.4 + (2.8 / n) * (i + 0.5);
    b.gable(sx, 2.3, 0, 2.8 / n, 0.45, 1.9, col, Math.PI / 2);
    b.box(sx, 2.0, 0.95, 2.8 / n, 0.32, 0.05, col);
  }
  b.pop();
  const cos = Math.cos(rotY);
  const sin = Math.sin(rotY);
  for (let k = 0; k < 3; k++) {
    const lx = -0.8 + k * 0.8;
    const lz = 0.15;
    c.out.goods.push({ pos: new THREE.Vector3(x + lx * cos + lz * sin, 1.28, z - lx * sin + lz * cos), color: goods[(k + c.out.goods.length) % goods.length] ?? '#e0a050' });
  }
}
