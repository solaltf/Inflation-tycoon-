// Accessoires procéduraux partagés par les thèmes d'époque N2 à N7 (échafaudages, drapeaux, enseignes, ruines,
// tours vitrées, cabines…). Purement visuel, ajouté au GeoBuilder statique (fusion = 1 appel de dessin).

import { shade } from './buildings';
import type { GeoBuilder } from './kit';
import { pick } from './kit';

/** Échafaudage tubulaire sur deux façades (poteaux, lisses, planchers par étage). */
export function scaffold(b: GeoBuilder, x: number, z: number, w: number, d: number, floors: number, fh = 2.6, y0 = 0.2): void {
  const H = floors * fh + 0.8;
  const pole = '#a88a5a';
  const plank = '#d6b980';
  // façade +Z
  for (let px = -w / 2; px <= w / 2 + 0.01; px += w / Math.max(2, Math.round(w / 1.8))) b.box(x + px, y0, z + d / 2 + 0.45, 0.07, H, 0.07, pole);
  for (let pz = -d / 2; pz <= d / 2 + 0.01; pz += d / Math.max(2, Math.round(d / 1.8))) b.box(x + w / 2 + 0.45, y0, z + pz, 0.07, H, 0.07, pole);
  for (let f = 0; f <= floors; f++) {
    const y = y0 + f * fh + 0.1;
    b.box(x, y, z + d / 2 + 0.45, w + 0.9, 0.05, 0.62, plank);
    b.box(x + w / 2 + 0.45, y, z, 0.62, 0.05, d + 0.9, plank);
    b.box(x, y + 1.0, z + d / 2 + 0.75, w + 0.9, 0.06, 0.05, pole);
    b.box(x + w / 2 + 0.75, y + 1.0, z, 0.05, 0.06, d + 0.9, pole);
  }
}

/** Mât et drapeau tricolore (bleu, blanc, rouge) ou bande unie. */
export function flag(b: GeoBuilder, x: number, z: number, h: number, colors: string[] = ['#3f5f9e', '#fbfbf7', '#d9473e'], y0 = 0.2, rotY = 0): void {
  b.cyl(x, y0, z, 0.05, h, '#c9ccd2', 5);
  const w = 0.36;
  colors.forEach((c, k) => b.box(x + 0.05 + k * w, y0 + h - 0.95, z, w, 0.7, 0.04, c, rotY));
  b.cyl(x, y0 + h, z, 0.09, 0.14, '#e3b33b', 5);
}

/** Enseigne verticale (kanban) : caisson fin, bandeaux de couleur, saillie de façade. */
export function vertSign(b: GeoBuilder, x: number, y: number, z: number, w: number, h: number, color: string, face: 'z' | 'x'): void {
  const sx = face === 'z' ? w : 0.34;
  const sz = face === 'z' ? 0.34 : w;
  b.box(x, y, z, sx, h, sz, color);
  const nb = Math.max(2, Math.floor(h / 1.1));
  for (let k = 0; k < nb; k++) {
    const yy = y + 0.3 + k * ((h - 0.6) / nb);
    b.box(x, yy, z, sx + 0.02, 0.5, sz + 0.02, k % 2 === 0 ? '#ffffff' : shade(color, -0.16));
  }
  b.box(x, y + h, z, sx * 0.6, 0.3, sz * 0.6, '#9aa4b1');
}

/** Gravats : tas de pierres grises, blocs écroulés et poutres. */
export function rubble(b: GeoBuilder, x: number, z: number, r: number, rnd: () => number, color = '#b9b2a4'): void {
  for (let k = 0; k < 5; k++) {
    const a = rnd() * Math.PI * 2;
    const d = rnd() * r;
    b.blob(x + Math.cos(a) * d, 0.3, z + Math.sin(a) * d, 0.35 + rnd() * 0.5, shade(color, (rnd() - 0.5) * 0.25), 0.7);
  }
  b.cone(x, 0.2, z, r * 0.7, 0.9, shade(color, -0.1), 6);
  b.box(x + r * 0.4, 0.5, z - r * 0.3, 1.1, 0.12, 0.14, '#8a6d4e', rnd() * 3);
}

/** Cabine téléphonique rouge. */
export function phoneBox(b: GeoBuilder, x: number, z: number, rotY = 0): void {
  b.box(x, 0.2, z, 0.62, 2.1, 0.62, '#d6372f', rotY);
  b.box(x, 2.3, z, 0.7, 0.14, 0.7, '#c02f29', rotY);
  b.push(x, 0, z, rotY);
  b.panel(0, 1.3, 0.32, 0.4, 1.1, 'z', '#f5e8b8');
  b.panel(0.32, 1.3, 0, 0.4, 1.1, 'x', '#f5e8b8');
  b.pop();
}

/** Clocher gothique (tour horloge) : fût à contreforts, étage d'horloge à quatre cadrans, beffroi, flèche dorée. */
export function clockTower(b: GeoBuilder, x: number, z: number, stone: string, roof: string, gold: string): number {
  const base = 0.22;
  const shaftH = 15.6;
  b.box(x, base, z, 3.0, 1.2, 3.0, shade(stone, -0.1));
  b.box(x, base + 1.2, z, 2.6, shaftH - 1.2, 2.6, stone);
  for (const [dx, dz] of [
    [-1.3, -1.3],
    [1.3, -1.3],
    [-1.3, 1.3],
    [1.3, 1.3],
  ] as const)
    b.box(x + dx, base + 1.2, z + dz, 0.5, shaftH - 1.2, 0.5, shade(stone, 0.1));
  for (const y of [4.2, 7.6, 11.0]) {
    b.panel(x, y, z + 1.33, 0.4, 1.3, 'z', '#6c7a86');
    b.panel(x + 1.33, y, z, 0.4, 1.3, 'x', '#6c7a86');
    b.box(x, y + 1.6, z, 2.7, 0.14, 2.7, shade(stone, 0.12));
  }
  // étage de l'horloge
  const cy = base + shaftH;
  b.box(x, cy, z, 3.3, 0.3, 3.3, gold);
  b.box(x, cy + 0.3, z, 3.0, 5.0, 3.0, stone);
  b.box(x, cy + 5.3, z, 3.3, 0.3, 3.3, gold);
  for (let k = 0; k < 4; k++) {
    b.push(x, 0, z, (k * Math.PI) / 2);
    b.coin(0, cy + 2.8, 1.52, 1.25, 0.1, gold);
    b.coin(0, cy + 2.8, 1.58, 1.06, 0.1, '#fbf8ef');
    b.box(0, cy + 2.8, 1.66, 0.09, 0.82, 0.04, '#2d3340');
    b.box(0.26, cy + 2.8, 1.66, 0.52, 0.09, 0.04, '#2d3340');
    for (const [hx, hy] of [
      [0, 0.92],
      [0.92, 0],
      [0, -0.92],
      [-0.92, 0],
    ] as const)
      b.box(hx, cy + 2.8 + hy - 0.06, 1.66, 0.12, 0.12, 0.04, '#2d3340');
    b.pop();
  }
  // beffroi et flèche
  const by = cy + 5.6;
  b.box(x, by, z, 2.7, 3.0, 2.7, shade(stone, 0.06));
  for (const [dx, dz] of [
    [-1.2, -1.2],
    [1.2, -1.2],
    [-1.2, 1.2],
    [1.2, 1.2],
  ] as const) {
    b.box(x + dx, by, z + dz, 0.4, 3.4, 0.4, shade(stone, 0.12));
    b.pyramid(x + dx, by + 3.4, z + dz, 0.55, 1.3, 0.55, gold);
  }
  b.panel(x, by + 1.5, z + 1.36, 1.2, 1.8, 'z', '#5c6773');
  b.panel(x + 1.36, by + 1.5, z, 1.2, 1.8, 'x', '#5c6773');
  b.box(x, by + 3.0, z, 3.1, 0.3, 3.1, gold);
  b.pyramid(x, by + 3.3, z, 2.7, 5.2, 2.7, roof);
  b.pyramid(x, by + 8.4, z, 0.7, 1.4, 0.7, gold);
  b.blob(x, by + 10.0, z, 0.2, gold, 1, true);
  return by + 10.2;
}

/** Façade vitrée en bandeaux (tour d'affaires moderne) : socle, corps, retrait supérieur, antenne. */
export function glassTower(b: GeoBuilder, x: number, z: number, w: number, d: number, floors: number, wall: string, glass: string, opts: { fh?: number; setback?: boolean } = {}): number {
  const fh = opts.fh ?? 2.4;
  b.box(x, 0.2, z, w + 0.3, 1.2, d + 0.3, shade(wall, -0.2));
  const lower = opts.setback === false ? floors : Math.ceil(floors * 0.7);
  b.box(x, 1.4, z, w, lower * fh, d, wall);
  for (let f = 0; f < lower; f++) {
    const y = 1.4 + f * fh + fh * 0.42;
    b.panel(x, y, z + d / 2 + 0.03, w - 0.3, fh * 0.6, 'z', glass);
    b.panel(x + w / 2 + 0.03, y, z, d - 0.3, fh * 0.6, 'x', glass);
  }
  let top = 1.4 + lower * fh;
  if (opts.setback !== false && floors > lower) {
    b.box(x, top, z, w + 0.2, 0.3, d + 0.2, shade(wall, 0.2));
    const w2 = w * 0.72;
    const d2 = d * 0.72;
    b.box(x, top + 0.3, z, w2, (floors - lower) * fh, d2, wall);
    for (let f = 0; f < floors - lower; f++) {
      const y = top + 0.3 + f * fh + fh * 0.42;
      b.panel(x, y, z + d2 / 2 + 0.03, w2 - 0.3, fh * 0.6, 'z', glass);
      b.panel(x + w2 / 2 + 0.03, y, z, d2 - 0.3, fh * 0.6, 'x', glass);
    }
    top += 0.3 + (floors - lower) * fh;
  }
  b.box(x, top, z, w * 0.4, 1.0, d * 0.4, shade(wall, -0.1));
  b.cyl(x + w * 0.1, top + 1.0, z, 0.05, 2.4, '#c9ccd2', 4);
  return top;
}

/** Arbre d'alignement taillé (boule sur fût) dont la couleur est tirée de la palette. */
export function streetTree(b: GeoBuilder, x: number, z: number, s: number, foliage: string[], trunk: string, rnd: () => number): void {
  b.cyl(x, 0.2, z, 0.12 * s, 1.5 * s, trunk, 5);
  b.blob(x, 2.1 * s, z, 0.9 * s, pick(rnd, foliage), 1, true);
}
