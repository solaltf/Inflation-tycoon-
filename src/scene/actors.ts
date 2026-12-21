// Acteurs animés de la ville (InstancedMesh, aucune allocation dans les boucles d'update) :
// circulation, foule (flâneurs → manifestants / file d'attente), fumées, neige, marchandises, grue,
// brouettes de billets (Allemagne), tracteurs (États-Unis), arc du circuit de Marczewski.
// Ils lisent les signaux visuels du moteur (0..1) et les indices de scène : aucune logique économique ici.

import * as THREE from 'three';
import type { VisualSignals } from '../engine';
import { HALF, PITCH, ROAD, ROAD_LINES } from './city';
import { GeoBuilder, prng } from './kit';
import type { Disposer, MoodUniforms } from './kit';
import type { SceneCues } from './mappings';
import type { CityOut, Theme } from './types';

export interface ActorCtx {
  group: THREE.Group;
  disposer: Disposer;
  mood: MoodUniforms;
  theme: Theme;
  out: CityOut;
  /** Matériau mat à couleurs de sommet (partagé par tous les acteurs). */
  vc: THREE.MeshStandardMaterial;
}

export interface FrameInput {
  signals: VisualSignals;
  cues: SceneCues;
  /** Temps animé cumulé (s), figé en pause. */
  time: number;
  /** 0..1 : facteur de qualité (réduit les instances si le FPS chute). */
  quality: number;
  /** Centre de la vue (pour la neige). */
  focus: THREE.Vector3;
  /** 0..1 : gel effectif (signal du moteur ou givre de fond de l'époque). */
  frost: number;
}

/** Activité de chantier / circulation : indice d'époque si fourni, sinon signal du moteur. */
export const activityOf = (f: FrameInput): number => (f.cues.build >= 0 ? f.cues.build : f.signals.constructionActivity);

export interface Actor {
  update(dt: number, f: FrameInput): void;
}

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();
const _c = new THREE.Color();
const _c2 = new THREE.Color();
const _up = new THREE.Vector3(0, 1, 0);
export const HIDDEN = new THREE.Matrix4().makeScale(0, 0, 0);

const lotHalf = (PITCH - ROAD) / 2;
/** Hauteur du sol : trottoirs et lots sont surélevés, la chaussée est à 0. */
export function groundY(x: number, z: number): number {
  const lx = ((((x + PITCH / 2) % PITCH) + PITCH) % PITCH) - PITCH / 2;
  const lz = ((((z + PITCH / 2) % PITCH) + PITCH) % PITCH) - PITCH / 2;
  return Math.abs(lx) < lotHalf && Math.abs(lz) < lotHalf && Math.abs(x) < HALF && Math.abs(z) < HALF ? 0.21 : 0;
}

export function setTRS(mesh: THREE.InstancedMesh, i: number, x: number, y: number, z: number, yaw: number, sx = 1, sy = 1, sz = 1): void {
  _q.setFromAxisAngle(_up, yaw);
  _m.compose(_p.set(x, y, z), _q, _s.set(sx, sy, sz));
  mesh.setMatrixAt(i, _m);
}

export function instanced(ctx: ActorCtx, geo: THREE.BufferGeometry, mat: THREE.Material, count: number, shadow = true): THREE.InstancedMesh {
  ctx.disposer.track(geo);
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.castShadow = shadow;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  ctx.disposer.track(mesh);
  ctx.group.add(mesh);
  return mesh;
}

// ── Géométries de véhicules (corps teinté par instance + détails à couleurs fixes) ──────────────────
function vehicleGeos(kind: Theme['vehicle']): { body: THREE.BufferGeometry; detail: THREE.BufferGeometry; len: number } {
  const body = new GeoBuilder();
  const det = new GeoBuilder();
  const wheel = '#2f3238';
  if (kind === 'car') {
    body.box(0, 0.22, 0, 2.1, 0.55, 1.0, '#ffffff');
    body.box(-0.1, 0.77, 0, 1.1, 0.45, 0.9, '#ffffff');
    det.box(0.42, 0.82, 0, 0.12, 0.34, 0.86, '#bcd3e4');
    det.box(-0.66, 0.82, 0, 0.1, 0.32, 0.84, '#bcd3e4');
    det.box(-0.1, 0.84, 0, 0.9, 0.3, 0.92, '#bcd3e4');
    for (const [x, z] of [
      [0.65, 0.5],
      [-0.65, 0.5],
      [0.65, -0.5],
      [-0.65, -0.5],
    ] as const)
      det.coin(x, 0.22, z - (z > 0 ? 0 : 0.14), 0.24, 0.14, wheel);
    det.box(1.06, 0.38, 0.3, 0.02, 0.12, 0.2, '#fff6d0');
    det.box(1.06, 0.38, -0.3, 0.02, 0.12, 0.2, '#fff6d0');
    return { body: body.build(), detail: det.build(), len: 2.1 };
  }
  if (kind === 'oldcar') {
    body.box(0, 0.32, 0, 2.0, 0.42, 0.95, '#ffffff');
    body.box(-0.25, 0.74, 0, 1.0, 0.62, 0.9, '#ffffff');
    body.box(0.6, 0.74, 0, 0.7, 0.2, 0.7, '#ffffff');
    det.box(-0.25, 1.0, 0, 1.02, 0.28, 0.92, '#c9d3d9');
    det.box(0, 0.28, 0, 2.1, 0.08, 1.15, '#2f3238');
    for (const [x, z] of [
      [0.65, 0.5],
      [-0.65, 0.5],
      [0.65, -0.5],
      [-0.65, -0.5],
    ] as const)
      det.coin(x, 0.3, z - (z > 0 ? 0 : 0.12), 0.3, 0.12, wheel);
    det.cyl(1.0, 0.55, 0.3, 0.09, 0.15, '#f4e7b8', 6);
    det.cyl(1.0, 0.55, -0.3, 0.09, 0.15, '#f4e7b8', 6);
    return { body: body.build(), detail: det.build(), len: 2.0 };
  }
  // char à bœufs (Rome)
  body.box(-0.4, 0.55, 0, 1.6, 0.35, 1.1, '#ffffff');
  body.box(-0.4, 0.9, 0.5, 1.6, 0.3, 0.08, '#ffffff');
  body.box(-0.4, 0.9, -0.5, 1.6, 0.3, 0.08, '#ffffff');
  det.coin(-0.4, 0.5, 0.56, 0.5, 0.1, '#6b4f36');
  det.coin(-0.4, 0.5, -0.66, 0.5, 0.1, '#6b4f36');
  det.box(0.75, 0.6, 0, 0.9, 0.08, 0.08, '#6b4f36');
  det.box(1.55, 0.45, 0, 1.1, 0.6, 0.55, '#efe6d6');
  det.box(2.15, 0.7, 0, 0.35, 0.35, 0.35, '#e3d8c4');
  for (const [x, z] of [
    [1.15, 0.18],
    [1.15, -0.18],
    [1.9, 0.18],
    [1.9, -0.18],
  ] as const)
    det.box(x, 0, z, 0.12, 0.45, 0.12, '#cfc2aa');
  det.box(-0.6, 0.9, 0, 0.6, 0.4, 0.7, '#d9a45a');
  det.box(-0.1, 0.9, 0, 0.4, 0.35, 0.5, '#8fae4a');
  return { body: body.build(), detail: det.build(), len: 2.6 };
}

// ── Circulation ──────────────────────────────────────────────────────────────────────────────────
export interface Lane {
  axis: 'x' | 'z';
  line: number;
  off: number;
  dir: 1 | -1;
}

export type Bounds = { x0: number; x1: number; z0: number; z1: number };
export const defaultBounds = (): Bounds => ({ x0: -(HALF + 10), x1: HALF + 10, z0: -(HALF + 10), z1: HALF + 10 });

/** Voies carrossables d'une époque : seules les rues comprises dans `bounds` (pas d'asphalte sur l'eau ni sur les champs). */
export function makeLanes(theme: Theme): { lanes: Lane[]; bounds: Bounds } {
  const bounds = theme.bounds ?? defaultBounds();
  const lanes: Lane[] = [];
  for (const line of ROAD_LINES) {
    for (const axis of ['x', 'z'] as const) {
      const [lo, hi] = axis === 'x' ? [bounds.z0, bounds.z1] : [bounds.x0, bounds.x1];
      if (line < lo || line > hi) continue;
      lanes.push({ axis, line, off: 1.35, dir: 1 });
      lanes.push({ axis, line, off: -1.35, dir: -1 });
    }
  }
  return { lanes, bounds };
}

export class Traffic implements Actor {
  private body: THREE.InstancedMesh;
  private detail: THREE.InstancedMesh;
  private lanes: Lane[];
  private bounds: Bounds;
  private lane: Int16Array;
  private pos: Float32Array;
  private speed: Float32Array;
  private n: number;
  private baseSpeed: number;
  private blockedLine: number | null;
  private density: number;

  constructor(ctx: ActorCtx) {
    const kind = ctx.theme.vehicle;
    const g = vehicleGeos(kind);
    this.n = kind === 'cart' ? 22 : 46;
    this.baseSpeed = kind === 'cart' ? 1.6 : kind === 'oldcar' ? 4.2 : 6.2;
    this.density = ctx.theme.traffic ?? 1;
    this.body = instanced(ctx, g.body, ctx.vc, this.n);
    this.detail = instanced(ctx, g.detail, ctx.vc, this.n);
    const ml = makeLanes(ctx.theme);
    this.lanes = ml.lanes;
    this.bounds = ml.bounds;
    // Rues devant la banque (z = −10) : réservées aux tracteurs au N4.
    this.blockedLine = ctx.theme.id === 'us' ? -PITCH / 2 : null;
    const rnd = prng(42);
    this.lane = new Int16Array(this.n);
    this.pos = new Float32Array(this.n);
    this.speed = new Float32Array(this.n);
    const pal = ctx.theme.palette.vehicles;
    for (let i = 0; i < this.n; i++) {
      this.lane[i] = Math.floor(rnd() * this.lanes.length);
      this.pos[i] = (rnd() * 2 - 1) * (HALF + 8);
      this.speed[i] = this.baseSpeed * (0.8 + rnd() * 0.4);
      this.body.setColorAt(i, _c.set(pal[i % pal.length] ?? '#cccccc'));
    }
    if (this.body.instanceColor) this.body.instanceColor.needsUpdate = true;
  }

  update(dt: number, f: FrameInput): void {
    const shown = Math.round(this.n * this.density * (0.5 + 0.5 * activityOf(f)) * f.quality);
    // économie gelée : le trafic ralentit avec le gel (déflation, trappe à liquidité)
    const slow = 1 - 0.75 * f.frost;
    const b = this.bounds;
    for (let i = 0; i < this.n; i++) {
      const L = this.lanes[this.lane[i] ?? 0];
      if (!L || i >= shown || (f.cues.tractors && this.blockedLine !== null && L.axis === 'x' && L.line === this.blockedLine)) {
        this.body.setMatrixAt(i, HIDDEN);
        this.detail.setMatrixAt(i, HIDDEN);
        continue;
      }
      const [lo, hi] = L.axis === 'x' ? [b.x0, b.x1] : [b.z0, b.z1];
      let p = (this.pos[i] ?? 0) + L.dir * (this.speed[i] ?? 0) * dt * slow;
      if (p > hi) p = lo;
      if (p < lo) p = hi;
      this.pos[i] = p;
      const x = L.axis === 'x' ? p : L.line + L.off;
      const z = L.axis === 'x' ? L.line + L.off : p;
      const yaw = L.axis === 'x' ? (L.dir > 0 ? 0 : Math.PI) : L.dir > 0 ? -Math.PI / 2 : Math.PI / 2;
      setTRS(this.body, i, x, 0, z, yaw);
      this.detail.setMatrixAt(i, _m);
    }
    this.body.instanceMatrix.needsUpdate = true;
    this.detail.instanceMatrix.needsUpdate = true;
  }
}

// ── Foule : flâneurs, manifestants, file d'attente, piétons sur les trottoirs ───────────────────────
const CROWD = 54;
const WALKERS = 36;

export class Crowd implements Actor {
  private body: THREE.InstancedMesh;
  private head: THREE.InstancedMesh;
  private sign: THREE.InstancedMesh;
  private n = CROWD + WALKERS;
  private x: Float32Array;
  private z: Float32Array;
  private tx: Float32Array;
  private tz: Float32Array;
  private yaw: Float32Array;
  private phase: Float32Array;
  private loop: Float32Array;
  private rnd = prng(7);

  constructor(private ctx: ActorCtx) {
    const b = new GeoBuilder();
    b.box(0.09, 0, 0, 0.13, 0.5, 0.16, '#5a5f6b');
    b.box(-0.09, 0, 0, 0.13, 0.5, 0.16, '#5a5f6b');
    b.box(0, 0.5, 0, 0.42, 0.55, 0.26, '#ffffff');
    b.box(0.27, 0.55, 0, 0.1, 0.45, 0.12, '#ffffff');
    b.box(-0.27, 0.55, 0, 0.1, 0.45, 0.12, '#ffffff');
    const h = new GeoBuilder();
    h.blob(0, 1.25, 0, 0.17, '#f1cfb2', 1, true);
    h.blob(0, 1.33, -0.03, 0.16, '#5b4637', 0.6, true);
    const s = new GeoBuilder();
    s.box(0.28, 0.9, 0, 0.05, 1.2, 0.05, '#8b6b4d');
    s.box(0.28, 1.85, 0, 0.06, 0.5, 0.75, '#fffaf0');
    for (const [dx, face] of [
      [0.035, 'x'],
      [-0.035, '-x'],
    ] as const) {
      s.panel(0.28 + dx, 2.15, 0, 0.55, 0.08, face, '#d9533f');
      s.panel(0.28 + dx, 2.0, 0, 0.45, 0.06, face, '#5f6779');
      s.panel(0.28 + dx, 1.9, 0, 0.5, 0.06, face, '#5f6779');
    }
    this.body = instanced(ctx, b.build(), ctx.vc, this.n);
    this.head = instanced(ctx, h.build(), ctx.vc, this.n, false);
    this.sign = instanced(ctx, s.build(), ctx.vc, CROWD, false);
    this.x = new Float32Array(this.n);
    this.z = new Float32Array(this.n);
    this.tx = new Float32Array(this.n);
    this.tz = new Float32Array(this.n);
    this.yaw = new Float32Array(this.n);
    this.phase = new Float32Array(this.n);
    this.loop = new Float32Array(this.n);
    const pz = ctx.out.plaza;
    const pal = ctx.theme.palette.people;
    for (let i = 0; i < this.n; i++) {
      if (i < CROWD) {
        this.x[i] = pz.x0 + this.rnd() * (pz.x1 - pz.x0);
        this.z[i] = pz.z0 + this.rnd() * (pz.z1 - pz.z0);
      }
      this.tx[i] = this.x[i] ?? 0;
      this.tz[i] = this.z[i] ?? 0;
      this.phase[i] = this.rnd() * Math.PI * 2;
      this.loop[i] = this.rnd();
      this.body.setColorAt(i, _c.set(pal[i % pal.length] ?? '#888888'));
    }
    if (this.body.instanceColor) this.body.instanceColor.needsUpdate = true;
  }

  private walkerPos(i: number, t: number): void {
    // Piétons : tour de trottoir d'un îlot (chacun le sien), sens alterné.
    const k = i - CROWD;
    const bi = (k % 5) - 2;
    const bj = (Math.floor(k / 5) % 5) - 2;
    const w = lotHalf - 0.6;
    const per = 8 * w;
    const dir = k % 2 === 0 ? 1 : -1;
    let s = ((((this.loop[i] ?? 0) * per + dir * t * 1.1) % per) + per) % per;
    let lx: number;
    let lz: number;
    if (s < 2 * w) {
      lx = -w + s;
      lz = w;
    } else if ((s -= 2 * w) < 2 * w) {
      lx = w;
      lz = w - s;
    } else if ((s -= 2 * w) < 2 * w) {
      lx = w - s;
      lz = -w;
    } else {
      s -= 2 * w;
      lx = -w;
      lz = -w + s;
    }
    const nx = bi * PITCH + lx;
    const nz = bj * PITCH + lz;
    const dx = nx - (this.x[i] ?? nx);
    const dz = nz - (this.z[i] ?? nz);
    if (dx * dx + dz * dz > 1e-6) this.yaw[i] = Math.atan2(dx, dz) - Math.PI / 2;
    this.x[i] = nx;
    this.z[i] = nz;
  }

  update(dt: number, f: FrameInput): void {
    const out = this.ctx.out;
    const sig = f.signals;
    const lvl = this.ctx.theme.protestBy === 'claims' ? f.cues.claims : sig.protestLevel;
    const nProtest = Math.round(lvl * CROWD * 0.9);
    const nQueue = Math.min(CROWD - nProtest, Math.round(sig.shortageLevel * 14));
    const pz = out.plaza;
    const walkersShown = Math.round(WALKERS * f.quality);
    for (let i = 0; i < this.n; i++) {
      let mode = 0; // 0 flâne, 1 manifeste, 2 file, 3 piéton
      if (i >= CROWD) mode = 3;
      else if (i < nProtest) mode = 1;
      else if (i < nProtest + nQueue) mode = 2;
      if (mode === 3) {
        if (i - CROWD >= walkersShown) {
          this.body.setMatrixAt(i, HIDDEN);
          this.head.setMatrixAt(i, HIDDEN);
          continue;
        }
        this.walkerPos(i, f.time);
      } else {
        if (mode === 1) {
          const k = i;
          const row = Math.floor(k / 9);
          const col = (k % 9) - 4;
          this.tx[i] = out.protest.x + col * 0.85 + ((row % 2) * 0.4);
          this.tz[i] = out.protest.z + row * 0.8;
        } else if (mode === 2) {
          const k = i - nProtest;
          this.tx[i] = out.queue.x + out.queue.dx * k * 0.75;
          this.tz[i] = out.queue.z + out.queue.dz * k * 0.75;
        } else {
          const dx0 = (this.tx[i] ?? 0) - (this.x[i] ?? 0);
          const dz0 = (this.tz[i] ?? 0) - (this.z[i] ?? 0);
          const outside = (this.tx[i] ?? 0) < pz.x0 || (this.tx[i] ?? 0) > pz.x1 || (this.tz[i] ?? 0) < pz.z0 || (this.tz[i] ?? 0) > pz.z1;
          if (dx0 * dx0 + dz0 * dz0 < 0.05 || outside) {
            if (outside || this.rnd() < dt * 0.8) {
              this.tx[i] = pz.x0 + this.rnd() * (pz.x1 - pz.x0);
              this.tz[i] = pz.z0 + this.rnd() * (pz.z1 - pz.z0);
            }
          }
        }
        const dx = (this.tx[i] ?? 0) - (this.x[i] ?? 0);
        const dz = (this.tz[i] ?? 0) - (this.z[i] ?? 0);
        const d = Math.hypot(dx, dz);
        const sp = (mode === 1 ? 2.6 : 1.1) * dt;
        if (d > 0.02) {
          const k = Math.min(1, sp / d);
          this.x[i] = (this.x[i] ?? 0) + dx * k;
          this.z[i] = (this.z[i] ?? 0) + dz * k;
          this.yaw[i] = Math.atan2(dx, dz) - Math.PI / 2;
        } else if (mode === 1) {
          this.yaw[i] = out.protest.face;
        } else if (mode === 2) {
          this.yaw[i] = Math.atan2(-out.queue.dx, -out.queue.dz) - Math.PI / 2;
        }
      }
      const x = this.x[i] ?? 0;
      const z = this.z[i] ?? 0;
      const moving = mode === 3 || Math.hypot((this.tx[i] ?? 0) - x, (this.tz[i] ?? 0) - z) > 0.05;
      const ph = this.phase[i] ?? 0;
      const bob = mode === 1 ? Math.max(0, Math.sin(f.time * 7 + ph)) * 0.22 : moving ? Math.abs(Math.sin(f.time * 9 + ph)) * 0.06 : 0;
      const y = groundY(x, z) + bob;
      const yaw = this.yaw[i] ?? 0;
      setTRS(this.body, i, x, y, z, yaw);
      this.head.setMatrixAt(i, _m);
      if (i < CROWD) {
        if (mode === 1 && i % 3 === 0) this.sign.setMatrixAt(i, _m);
        else this.sign.setMatrixAt(i, HIDDEN);
      }
    }
    this.body.instanceMatrix.needsUpdate = true;
    this.head.instanceMatrix.needsUpdate = true;
    this.sign.instanceMatrix.needsUpdate = true;
  }
}

// ── Fumées d'usine ───────────────────────────────────────────────────────────────────────────────
const SMOKE = 120;

export class Smoke implements Actor {
  private mesh: THREE.InstancedMesh;
  private px = new Float32Array(SMOKE);
  private py = new Float32Array(SMOKE);
  private pz = new Float32Array(SMOKE);
  private age = new Float32Array(SMOKE).fill(1);
  private size = new Float32Array(SMOKE);
  private next = 0;
  private acc = 0;
  private sky: THREE.Color;

  constructor(private ctx: ActorCtx) {
    const mat = ctx.disposer.track(new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, transparent: true, opacity: 0.78, depthWrite: false, flatShading: true }));
    this.mesh = instanced(ctx, new THREE.IcosahedronGeometry(1, 1), mat, SMOKE, false);
    this.mesh.receiveShadow = false;
    this.sky = new THREE.Color(ctx.theme.palette.sky);
    for (let i = 0; i < SMOKE; i++) {
      this.mesh.setMatrixAt(i, HIDDEN);
      this.mesh.setColorAt(i, _c.set('#ffffff'));
    }
  }

  update(dt: number, f: FrameInput): void {
    const chim = this.ctx.out.chimneys;
    const fs = f.signals.factorySmoke;
    if (chim.length > 0 && dt > 0) {
      this.acc += dt * chim.length * (0.5 + 3.2 * fs) * f.quality;
      while (this.acc >= 1) {
        this.acc -= 1;
        const c = chim[Math.floor((this.next * 7.31) % chim.length)];
        const i = this.next;
        this.next = (this.next + 1) % SMOKE;
        if (!c) continue;
        this.px[i] = c.x;
        this.py[i] = c.y;
        this.pz[i] = c.z;
        this.age[i] = 0;
        this.size[i] = 0.6 + 0.6 * fs;
      }
    }
    const life = 5.5;
    // fumée blanche fine (π ≈ cible) → sombre épaisse (surchauffe)
    _c2.set('#fbfbfb').lerp(_c.set('#59544f'), Math.pow(fs, 1.6) * 0.85);
    for (let i = 0; i < SMOKE; i++) {
      let a = this.age[i] ?? 1;
      if (a >= 1) {
        this.mesh.setMatrixAt(i, HIDDEN);
        continue;
      }
      a += dt / life;
      this.age[i] = a;
      this.py[i] = (this.py[i] ?? 0) + dt * (1.5 - a * 0.6);
      this.px[i] = (this.px[i] ?? 0) + dt * 0.7;
      this.pz[i] = (this.pz[i] ?? 0) - dt * 0.35;
      const s = (this.size[i] ?? 0.5) * (0.6 + a * 2.8) * (1 + fs);
      setTRS(this.mesh, i, this.px[i] ?? 0, this.py[i] ?? 0, this.pz[i] ?? 0, a * 2, s, s * 0.85, s);
      _c.copy(_c2).lerp(this.sky, Math.pow(a, 1.4));
      this.mesh.setColorAt(i, _c);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
}

// ── Neige (gel / déflation) ──────────────────────────────────────────────────────────────────────
const FLAKES = 320;

export class Snow implements Actor {
  private mesh: THREE.InstancedMesh;
  private fx = new Float32Array(FLAKES);
  private fy = new Float32Array(FLAKES);
  private fz = new Float32Array(FLAKES);

  constructor(ctx: ActorCtx) {
    const mat = ctx.disposer.track(new THREE.MeshBasicMaterial({ color: '#ffffff' }));
    this.mesh = instanced(ctx, new THREE.OctahedronGeometry(0.16, 0), mat, FLAKES, false);
    this.mesh.receiveShadow = false;
    const r = prng(99);
    for (let i = 0; i < FLAKES; i++) {
      this.fx[i] = (r() * 2 - 1) * 60;
      this.fy[i] = r() * 40;
      this.fz[i] = (r() * 2 - 1) * 60;
    }
  }

  update(dt: number, f: FrameInput): void {
    const n = Math.round(FLAKES * f.frost * f.quality);
    this.mesh.visible = n > 0;
    if (n === 0) return;
    for (let i = 0; i < FLAKES; i++) {
      if (i >= n) {
        this.mesh.setMatrixAt(i, HIDDEN);
        continue;
      }
      let y = (this.fy[i] ?? 0) - dt * (2.4 + (i % 5) * 0.3);
      if (y < 0) y += 40;
      this.fy[i] = y;
      const x = f.focus.x + (this.fx[i] ?? 0) + Math.sin(f.time * 0.8 + i) * 0.6;
      const z = f.focus.z + (this.fz[i] ?? 0);
      setTRS(this.mesh, i, x, y, z, f.time + i);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

// ── Marchandises sur les étals (se vident avec la pénurie) ──────────────────────────────────────
export class Goods implements Actor {
  private mesh: THREE.InstancedMesh;
  private scale: Float32Array;
  private order: Uint16Array;

  constructor(private ctx: ActorCtx) {
    const g = new GeoBuilder();
    g.blob(-0.12, 0.12, 0, 0.16, '#ffffff', 1, true);
    g.blob(0.14, 0.12, 0.05, 0.15, '#ffffff', 1, true);
    g.blob(0.02, 0.12, -0.14, 0.14, '#ffffff', 1, true);
    g.blob(0.02, 0.32, 0, 0.14, '#ffffff', 1, true);
    g.box(0, 0, 0, 0.62, 0.08, 0.5, '#e3c9a0');
    const n = ctx.out.goods.length;
    this.mesh = instanced(ctx, g.build(), ctx.vc, Math.max(1, n));
    this.scale = new Float32Array(n).fill(1);
    this.order = new Uint16Array(n);
    const r = prng(5);
    const idx = Array.from({ length: n }, (_, i) => i).sort(() => r() - 0.5);
    idx.forEach((v, k) => (this.order[k] = v));
    ctx.out.goods.forEach((gd, i) => this.mesh.setColorAt(i, _c.set(gd.color)));
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  update(dt: number, f: FrameInput): void {
    const goods = this.ctx.out.goods;
    const n = goods.length;
    const keep = Math.round(n * (1 - f.signals.shortageLevel));
    for (let k = 0; k < n; k++) {
      const i = this.order[k] ?? 0;
      const target = k < keep ? 1 : 0;
      const s = (this.scale[i] ?? 1) + (target - (this.scale[i] ?? 1)) * Math.min(1, dt * 4);
      this.scale[i] = s;
      const g = goods[i];
      if (!g || s < 0.02) {
        this.mesh.setMatrixAt(i, HIDDEN);
        continue;
      }
      setTRS(this.mesh, i, g.pos.x, g.pos.y, g.pos.z, i, s, s, s);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

// ── Grue de chantier (jaune), rotation selon l'activité ─────────────────────────────────────────
export class Cranes implements Actor {
  private jibs: THREE.Object3D[] = [];
  private hooks: THREE.Object3D[] = [];
  private speed = 0;
  private angle = 0.6;

  constructor(ctx: ActorCtx) {
    const yellow = ctx.theme.craneColor ?? '#f2c230';
    for (const cr of ctx.out.cranes) {
      const mast = new GeoBuilder();
      mast.box(0, 0.2, 0, 2.2, 0.6, 2.2, '#8a8f98');
      for (const [sx, sz] of [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ] as const)
        mast.box(sx * 0.38, 0.8, sz * 0.38, 0.12, cr.h, 0.12, yellow);
      for (let y = 1.2; y < cr.h; y += 1.4) {
        mast.box(0, 0.8 + y, 0.38, 0.86, 0.08, 0.08, yellow, 0);
        mast.box(0.38, 0.8 + y, 0, 0.08, 0.08, 0.86, yellow);
        mast.box(0, 0.8 + y - 0.7, -0.38, 0.86, 0.08, 0.08, yellow);
        mast.box(-0.38, 0.8 + y - 0.7, 0, 0.08, 0.08, 0.86, yellow);
      }
      const mm = new THREE.Mesh(ctx.disposer.track(mast.build()), ctx.vc);
      mm.position.set(cr.x, 0, cr.z);
      mm.castShadow = true;
      ctx.group.add(mm);
      const jib = new GeoBuilder();
      jib.box(0, 0, 0, 1.2, 0.9, 1.2, '#e9eef2');
      jib.panel(0.61, 0.5, 0, 0.9, 0.5, 'x', '#9fc0d8');
      jib.box(cr.jib / 2 - 1.2, 0.9, 0, cr.jib + 2.4, 0.5, 0.55, yellow);
      jib.box(-3.2, 0.2, 0, 1.6, 1.0, 1.1, '#9aa1ab');
      jib.box(0, 0.9, 0, 0.3, 2.4, 0.3, yellow);
      jib.box(cr.jib * 0.45 - 0.6, 2.2, 0, cr.jib * 0.9, 0.06, 0.06, '#5f6670');
      const jm = new THREE.Mesh(ctx.disposer.track(jib.build()), ctx.vc);
      jm.position.set(cr.x, cr.h + 0.8, cr.z);
      jm.castShadow = true;
      ctx.group.add(jm);
      this.jibs.push(jm);
      const hook = new GeoBuilder();
      hook.box(0, -1, 0, 0.05, 1, 0.05, '#4a4f57');
      hook.box(0, -1.35, 0, 0.32, 0.35, 0.32, '#d9533f');
      hook.box(0, -2.1, 0, 1.6, 0.5, 1.0, '#c79d68');
      const hm = new THREE.Mesh(ctx.disposer.track(hook.build()), ctx.vc);
      hm.position.set(cr.jib * 0.7, 0.9, 0);
      hm.castShadow = true;
      jm.add(hm);
      this.hooks.push(hm);
    }
  }

  update(dt: number, f: FrameInput): void {
    // arrêtée quand l'activité est faible (chômage ↑), plus rapide quand elle est forte
    // et figée par le gel (économie gelée, trappe à liquidité)
    const a = activityOf(f) * (1 - f.frost);
    const target = a < 0.3 ? 0 : (a - 0.25) * 0.55;
    this.speed += (target - this.speed) * Math.min(1, dt * 1.5);
    this.angle += this.speed * dt;
    const lift = this.speed > 0.01 ? Math.sin(f.time * 0.7) : 0;
    for (const j of this.jibs) j.rotation.y = this.angle;
    for (const h of this.hooks) h.scale.y = 1;
    for (const h of this.hooks) h.position.y = 0.9 - 3.5 - lift * 3;
  }
}

// ── Brouettes de billets (Allemagne) : vitesse = vitesse de circulation de la monnaie ─────────────
const BARROWS = 20;

export class Barrows implements Actor {
  private mesh: THREE.InstancedMesh;
  private s = 0;
  private per: number;
  private cum: number[] = [];

  constructor(private ctx: ActorCtx) {
    const b = new GeoBuilder();
    b.box(0.2, 0.35, 0, 1.0, 0.35, 0.7, '#7b5a3e');
    b.coin(0.85, 0.22, -0.05, 0.22, 0.1, '#2f3238');
    b.box(-0.5, 0.45, 0.28, 0.9, 0.06, 0.06, '#6b4f36');
    b.box(-0.5, 0.45, -0.28, 0.9, 0.06, 0.06, '#6b4f36');
    for (let k = 0; k < 6; k++) b.box(0.2 + ((k % 3) - 1) * 0.3, 0.7 + Math.floor(k / 3) * 0.18, ((k % 2) - 0.5) * 0.3, 0.28, 0.16, 0.26, k % 2 === 0 ? '#bfe0a0' : '#f3e3b0');
    b.box(0.2, 1.06, 0, 0.3, 0.14, 0.24, '#bfe0a0');
    // porteur
    b.box(-1.0, 0, 0.1, 0.13, 0.5, 0.15, '#3f3a36');
    b.box(-1.0, 0, -0.1, 0.13, 0.5, 0.15, '#3f3a36');
    b.box(-1.0, 0.5, 0, 0.26, 0.55, 0.42, '#6f5b4b');
    b.blob(-1.0, 1.25, 0, 0.17, '#f1cfb2', 1, true);
    b.cyl(-1.0, 1.36, 0, 0.2, 0.08, '#3f3a36', 8);
    b.cyl(-1.0, 1.42, 0, 0.13, 0.14, '#3f3a36', 8);
    this.mesh = instanced(ctx, b.build(), ctx.vc, BARROWS);
    const L = ctx.out.barrowLoop;
    let acc = 0;
    for (let i = 0; i < L.length; i++) {
      this.cum.push(acc);
      const a = L[i];
      const c = L[(i + 1) % L.length];
      if (a && c) acc += a.distanceTo(c);
    }
    this.per = acc;
  }

  update(dt: number, f: FrameInput): void {
    const L = this.ctx.out.barrowLoop;
    const v = f.signals.velocitySpeed;
    // « la monnaie brûle les doigts » : plus V est élevé, plus les brouettes courent (et sont nombreuses)
    this.s += dt * (0.7 + v * v * 7.5);
    const shown = Math.round((5 + v * (BARROWS - 5)) * Math.max(0.5, f.quality));
    for (let i = 0; i < BARROWS; i++) {
      if (i >= shown || this.per <= 0) {
        this.mesh.setMatrixAt(i, HIDDEN);
        continue;
      }
      const d = (((this.s + (i * this.per) / shown) % this.per) + this.per) % this.per;
      let seg = 0;
      while (seg < L.length - 1 && (this.cum[seg + 1] ?? Infinity) <= d) seg++;
      const a = L[seg];
      const c = L[(seg + 1) % L.length];
      if (!a || !c) continue;
      const len = a.distanceTo(c) || 1;
      const t = (d - (this.cum[seg] ?? 0)) / len;
      const x = a.x + (c.x - a.x) * t;
      const z = a.z + (c.z - a.z) * t;
      const yaw = Math.atan2(c.x - a.x, c.z - a.z) - Math.PI / 2;
      const bump = v > 0.6 ? Math.abs(Math.sin(f.time * 14 + i)) * 0.05 : 0;
      setTRS(this.mesh, i, x, groundY(x, z) + bump, z, yaw, 1.35, 1.35, 1.35);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

// ── Tracteurs des fermiers devant la Fed (États-Unis) ──────────────────────────────────────────
const TRACTORS = 8;

export class Tractors implements Actor {
  private body: THREE.InstancedMesh;
  private detail: THREE.InstancedMesh;
  private x = new Float32Array(TRACTORS);
  private wait = new Float32Array(TRACTORS);
  private state = new Uint8Array(TRACTORS); // 0 absent, 1 arrive / garé, 2 repart

  constructor(private ctx: ActorCtx) {
    const b = new GeoBuilder();
    b.box(0.35, 0.55, 0, 1.4, 0.6, 0.7, '#ffffff');
    b.box(-0.45, 0.55, 0, 0.9, 0.45, 1.1, '#ffffff');
    b.box(-0.45, 1.0, 0, 0.8, 1.0, 0.9, '#ffffff');
    const d = new GeoBuilder();
    d.coin(-0.45, 0.62, 0.58, 0.62, 0.3, '#2f3238');
    d.coin(-0.45, 0.62, -0.88, 0.62, 0.3, '#2f3238');
    d.coin(0.75, 0.32, 0.4, 0.32, 0.18, '#2f3238');
    d.coin(0.75, 0.32, -0.58, 0.32, 0.18, '#2f3238');
    d.box(-0.45, 1.25, 0, 0.82, 0.6, 0.92, '#cfe3ef');
    d.box(-0.45, 2.0, 0, 1.0, 0.08, 1.1, '#f4f4f4');
    d.cyl(0.65, 1.15, 0.2, 0.06, 0.7, '#3a3d42', 6);
    d.blob(-0.5, 1.55, 0, 0.17, '#f1cfb2', 1, true);
    d.cyl(-0.5, 1.68, 0, 0.26, 0.05, '#e8c46a', 10);
    // banderole
    d.box(-0.45, 2.08, 0, 0.04, 0.8, 0.04, '#8b6b4d');
    d.box(-0.45, 2.6, 0.3, 0.04, 0.45, 0.7, '#fffaf0');
    this.body = instanced(ctx, b.build(), ctx.vc, TRACTORS);
    this.detail = instanced(ctx, d.build(), ctx.vc, TRACTORS);
    for (let i = 0; i < TRACTORS; i++) {
      this.x[i] = ctx.out.tractorEntry.x;
      this.wait[i] = i * 0.9;
      this.body.setColorAt(i, _c.set(i % 3 === 1 ? '#4f8a4a' : i % 3 === 2 ? '#e2a72e' : '#c0453e'));
      this.body.setMatrixAt(i, HIDDEN);
      this.detail.setMatrixAt(i, HIDDEN);
    }
    if (this.body.instanceColor) this.body.instanceColor.needsUpdate = true;
  }

  update(dt: number, f: FrameInput): void {
    const spots = this.ctx.out.tractorSpots;
    const entry = this.ctx.out.tractorEntry;
    for (let i = 0; i < TRACTORS; i++) {
      const spot = spots[i];
      if (!spot) continue;
      let st = this.state[i] ?? 0;
      if (f.cues.tractors && st !== 1) {
        if (st === 0) this.x[i] = entry.x + i * 3.2;
        st = 1;
      } else if (!f.cues.tractors && st === 1) st = 2;
      this.state[i] = st;
      if (st === 0) {
        this.body.setMatrixAt(i, HIDDEN);
        this.detail.setMatrixAt(i, HIDDEN);
        continue;
      }
      const goal = st === 1 ? spot.x : -HALF - 14;
      let x = this.x[i] ?? entry.x;
      const dx = goal - x;
      const step = 6.5 * dt;
      const moving = Math.abs(dx) > 0.05;
      x += Math.sign(dx) * Math.min(Math.abs(dx), step);
      this.x[i] = x;
      if (st === 2 && Math.abs(goal - x) < 0.1) {
        this.state[i] = 0;
        continue;
      }
      // arrive par la voie, puis se met en travers à sa place
      const near = st === 1 ? Math.max(0, 1 - Math.abs(dx) / 6) : 0;
      const z = entry.z + (spot.z - entry.z) * near;
      const yaw = Math.PI + (st === 1 ? spot.face * near : 0);
      const shake = moving ? Math.sin(f.time * 20 + i) * 0.02 : Math.sin(f.time * 3 + i) * 0.01;
      setTRS(this.body, i, x, shake + 0.0, z, yaw);
      this.detail.setMatrixAt(i, _m);
    }
    this.body.instanceMatrix.needsUpdate = true;
    this.detail.instanceMatrix.needsUpdate = true;
  }
}

// ── Arc du circuit de Marczewski (salaires → consommation → prix), visible si la spirale s'emballe ─
export class MarczLoop implements Actor {
  private tube: THREE.Mesh;
  private dots: THREE.InstancedMesh;
  private curve: THREE.CatmullRomCurve3;
  private mat: THREE.MeshBasicMaterial;
  private level = 0;

  constructor(ctx: ActorCtx) {
    // usine (salaires) → place du marché (consommation, prix) → logements (ménages) → usine
    const f = ctx.out.anchors['factory'] ?? new THREE.Vector3(-20, 10, 20);
    const m = ctx.out.anchors['market'] ?? new THREE.Vector3(0, 4, 0);
    const h = new THREE.Vector3(-20, 0, -20);
    const pts = [
      new THREE.Vector3(f.x + 3, 7, f.z - 2),
      new THREE.Vector3((f.x + m.x) / 2, 10, (f.z + m.z) / 2),
      new THREE.Vector3(m.x - 2, 7, m.z),
      new THREE.Vector3((m.x + h.x) / 2, 10, (m.z + h.z) / 2),
      new THREE.Vector3(h.x + 2, 8, h.z + 3),
      new THREE.Vector3(h.x - 3, 10, (h.z + f.z) / 2),
    ];
    this.curve = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.5);
    this.mat = ctx.disposer.track(new THREE.MeshBasicMaterial({ color: '#ef6a4c', transparent: true, opacity: 0, depthWrite: false }));
    this.tube = new THREE.Mesh(ctx.disposer.track(new THREE.TubeGeometry(this.curve, 120, 0.11, 6, true)), this.mat);
    this.tube.visible = false;
    ctx.group.add(this.tube);
    const dm = ctx.disposer.track(new THREE.MeshBasicMaterial({ color: '#e0456c' }));
    this.dots = instanced(ctx, new THREE.SphereGeometry(0.32, 10, 8), dm, 10, false);
    this.dots.receiveShadow = false;
    this.dots.visible = false;
  }

  update(dt: number, f: FrameInput): void {
    const target = f.cues.spiral > 0 ? 0.35 + 0.5 * f.cues.spiral : 0;
    this.level += (target - this.level) * Math.min(1, dt * 2);
    const on = this.level > 0.02;
    this.tube.visible = on;
    this.dots.visible = on;
    if (!on) return;
    this.mat.opacity = this.level * 0.55;
    const speed = 0.04 + 0.12 * f.cues.spiral;
    for (let i = 0; i < 10; i++) {
      const u = (f.time * speed + i / 10) % 1;
      this.curve.getPointAt(u, _p);
      const s = 0.6 + 0.5 * this.level;
      _m.compose(_p, _q.identity(), _s.set(s, s, s));
      this.dots.setMatrixAt(i, _m);
    }
    this.dots.instanceMatrix.needsUpdate = true;
  }
}
