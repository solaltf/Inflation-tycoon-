// Acteurs animés propres à certaines époques (N2 à N7) : flottes (bus à impériale, camions), cargos, portiques à
// conteneurs, éoliennes, étages qui repoussent sur les ruines, balises d'alerte. Même discipline que actors.ts :
// InstancedMesh partagés, aucune allocation dans update(), aucune logique économique (lecture des indices de scène).

import * as THREE from 'three';
import { HALF } from './city';
import { HIDDEN, instanced, makeLanes, setTRS } from './actors';
import type { Actor, ActorCtx, FrameInput, Lane, Bounds } from './actors';
import { GeoBuilder, prng } from './kit';
import type { FleetSpec } from './types';

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _qz = new THREE.Quaternion();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();
const _c = new THREE.Color();
const _up = new THREE.Vector3(0, 1, 0);
const _zAxis = new THREE.Vector3(0, 0, 1);

/** Palette des conteneurs (pastel, partagée par cargos, piles et portiques). */
export const CONTAINER_COLORS = ['#e0705a', '#5b86c4', '#f2c14e', '#5aa36b', '#e8e4da', '#9aa4b1', '#d9534f', '#4a9aa5', '#e59a52'];

// ── Flottes : bus à impériale, camions, camions-conteneurs ───────────────────────────────────────────
function fleetGeos(kind: FleetSpec['kind']): { body: THREE.BufferGeometry; detail: THREE.BufferGeometry; cargo: THREE.BufferGeometry | null } {
  const body = new GeoBuilder();
  const det = new GeoBuilder();
  const wheel = '#2f3238';
  if (kind === 'bus') {
    // bus rouge à impériale : caisse teintée, bandeau crème entre les deux niveaux, vitrages, roues
    body.box(0, 0.25, 0, 4.0, 2.0, 1.15, '#ffffff');
    det.box(0, 0.22, 0, 4.06, 0.14, 1.2, '#3a3d44');
    det.box(0, 1.3, 0, 4.04, 0.1, 1.19, '#f2e8cc');
    det.box(0, 2.26, 0, 3.7, 0.05, 0.9, '#f6f1e4');
    for (let k = 0; k < 5; k++) {
      const x = -1.5 + k * 0.75;
      for (const y of [0.92, 1.78]) {
        det.panel(x, y, 0.585, 0.56, 0.42, 'z', '#bcd6e6');
        det.panel(x, y, -0.585, 0.56, 0.42, '-z', '#bcd6e6');
      }
    }
    det.panel(2.025, 0.92, 0, 0.95, 0.46, 'x', '#bcd6e6');
    det.panel(2.025, 1.78, 0, 0.95, 0.4, 'x', '#bcd6e6');
    det.panel(2.03, 2.08, 0, 0.5, 0.12, 'x', '#fff4cf');
    for (const [x, z] of [
      [1.3, 0.58],
      [-1.3, 0.58],
      [1.3, -0.72],
      [-1.3, -0.72],
    ] as const)
      det.coin(x, 0.3, z, 0.3, 0.14, wheel);
    return { body: body.build(), detail: det.build(), cargo: null };
  }
  // camion : cabine teintée ; plateau bâché (ravitaillement) ou remorque porte-conteneur
  body.box(1.45, 0.42, 0, 1.0, 1.25, 1.1, '#ffffff');
  body.box(0.85, 0.42, 0, 0.4, 0.5, 1.0, '#ffffff');
  det.box(0, 0.36, 0, 3.9, 0.26, 0.9, '#3a3d44');
  det.panel(1.955, 1.2, 0, 0.8, 0.42, 'x', '#bcd6e6');
  det.panel(1.45, 1.2, 0.555, 0.7, 0.4, 'z', '#bcd6e6');
  det.panel(1.45, 1.2, -0.555, 0.7, 0.4, '-z', '#bcd6e6');
  for (const [x, z] of [
    [1.45, 0.52],
    [1.45, -0.64],
    [-0.9, 0.52],
    [-0.9, -0.64],
    [-1.55, 0.52],
    [-1.55, -0.64],
  ] as const)
    det.coin(x, 0.3, z, 0.3, 0.12, wheel);
  if (kind === 'truck') {
    det.box(-0.45, 0.62, 0, 2.7, 0.14, 1.2, '#8a6d4e');
    det.box(-0.45, 0.76, 0, 2.5, 1.0, 1.08, '#d9cfb4');
    det.gable(-0.45, 1.76, 0, 2.5, 0.32, 1.08, '#cfc4a6', 0);
    return { body: body.build(), detail: det.build(), cargo: null };
  }
  det.box(-0.45, 0.62, 0, 2.8, 0.1, 1.15, '#5a6068');
  const cg = new GeoBuilder();
  cg.box(-0.45, 0.72, 0, 2.7, 1.1, 1.1, '#ffffff');
  for (let k = -5; k <= 5; k++) cg.box(-0.45 + k * 0.24, 0.72, 0.56, 0.06, 1.1, 0.04, '#d6d6d6');
  return { body: body.build(), detail: det.build(), cargo: cg.build() };
}

export class Fleet implements Actor {
  private body: THREE.InstancedMesh;
  private detail: THREE.InstancedMesh;
  private cargo: THREE.InstancedMesh | null = null;
  private lanes: Lane[];
  private bounds: Bounds;
  private lane: Int16Array;
  private pos: Float32Array;
  private speed: Float32Array;
  private n: number;

  constructor(
    ctx: ActorCtx,
    private spec: FleetSpec,
    seed: number,
  ) {
    const g = fleetGeos(spec.kind);
    this.n = spec.count;
    this.body = instanced(ctx, g.body, ctx.vc, this.n);
    this.detail = instanced(ctx, g.detail, ctx.vc, this.n);
    if (g.cargo) this.cargo = instanced(ctx, g.cargo, ctx.vc, this.n);
    const ml = makeLanes(ctx.theme);
    this.lanes = ml.lanes;
    this.bounds = ml.bounds;
    const rnd = prng(seed);
    this.lane = new Int16Array(this.n);
    this.pos = new Float32Array(this.n);
    this.speed = new Float32Array(this.n);
    for (let i = 0; i < this.n; i++) {
      this.lane[i] = Math.floor(rnd() * this.lanes.length);
      this.pos[i] = (rnd() * 2 - 1) * (HALF + 8);
      this.speed[i] = spec.speed * (0.85 + rnd() * 0.3);
      this.body.setColorAt(i, _c.set(spec.colors[i % spec.colors.length] ?? '#cc4444'));
      if (this.cargo) this.cargo.setColorAt(i, _c.set(CONTAINER_COLORS[(i * 3 + 1) % CONTAINER_COLORS.length] ?? '#5b86c4'));
    }
    if (this.body.instanceColor) this.body.instanceColor.needsUpdate = true;
    if (this.cargo?.instanceColor) this.cargo.instanceColor.needsUpdate = true;
  }

  update(dt: number, f: FrameInput): void {
    const drv = this.spec.driver === 'rebuild' ? f.cues.rebuild : this.spec.driver === 'pace' ? f.cues.pace : 1;
    const min = this.spec.min ?? 0.3;
    const shown = Math.min(this.n, Math.max(1, Math.round(this.n * (min + (1 - min) * drv) * f.quality)));
    const slow = (this.spec.driver === 'pace' ? 0.35 + 0.65 * drv : 1) * (1 - 0.75 * f.frost);
    const b = this.bounds;
    for (let i = 0; i < this.n; i++) {
      const L = this.lanes[this.lane[i] ?? 0];
      if (!L || i >= shown) {
        this.body.setMatrixAt(i, HIDDEN);
        this.detail.setMatrixAt(i, HIDDEN);
        this.cargo?.setMatrixAt(i, HIDDEN);
        continue;
      }
      const [lo, hi] = L.axis === 'x' ? [b.x0, b.x1] : [b.z0, b.z1];
      let p = (this.pos[i] ?? 0) + L.dir * (this.speed[i] ?? 0) * dt * slow;
      if (p > hi) p = lo;
      if (p < lo) p = hi;
      this.pos[i] = p;
      const x = L.axis === 'x' ? p : L.line + L.off * 1.15;
      const z = L.axis === 'x' ? L.line + L.off * 1.15 : p;
      const yaw = L.axis === 'x' ? (L.dir > 0 ? 0 : Math.PI) : L.dir > 0 ? -Math.PI / 2 : Math.PI / 2;
      setTRS(this.body, i, x, 0, z, yaw);
      this.detail.setMatrixAt(i, _m);
      this.cargo?.setMatrixAt(i, _m);
    }
    this.body.instanceMatrix.needsUpdate = true;
    this.detail.instanceMatrix.needsUpdate = true;
    if (this.cargo) this.cargo.instanceMatrix.needsUpdate = true;
  }
}

// ── Cargos : amarrés au quai (portiques) et en transit sur la route maritime ─────────────────────────
function shipGeos(rnd: () => number): { hull: THREE.BufferGeometry; detail: THREE.BufferGeometry; load: THREE.BufferGeometry } {
  const h = new GeoBuilder();
  h.box(-0.6, 0, 0, 10.4, 1.5, 3.0, '#ffffff');
  h.box(5.2, 0, 0, 1.2, 1.5, 2.4, '#ffffff');
  h.box(6.1, 0, 0, 0.6, 1.5, 1.4, '#ffffff');
  const d = new GeoBuilder();
  d.box(-0.6, -0.05, 0, 10.5, 0.5, 3.04, '#c9563f');
  d.box(5.2, -0.05, 0, 1.22, 0.5, 2.44, '#c9563f');
  d.box(-0.6, 1.5, 0, 10.4, 0.1, 3.0, '#a9b0b6');
  d.box(5.2, 1.5, 0, 1.2, 0.1, 2.4, '#a9b0b6');
  d.box(-4.4, 1.6, 0, 2.2, 3.1, 2.6, '#f4f1ea');
  d.panel(-3.295, 3.9, 0, 2.0, 0.5, 'x', '#7a95aa');
  d.panel(-4.4, 3.9, 1.305, 1.8, 0.5, 'z', '#7a95aa');
  d.panel(-4.4, 3.9, -1.305, 1.8, 0.5, '-z', '#7a95aa');
  d.box(-4.4, 4.7, 0, 2.5, 0.2, 3.0, '#e5e0d4');
  d.cyl(-5.0, 4.9, 0, 0.45, 1.1, '#d9534f', 8);
  d.box(-3.9, 4.9, 0, 0.12, 1.7, 0.12, '#9aa1ab');
  d.box(-0.6, 1.6, 0, 8.6, 0.12, 0.2, '#8e959e');
  const l = new GeoBuilder();
  for (let ix = 0; ix < 4; ix++) {
    for (let iz = 0; iz < 4; iz++) {
      const layers = 2 + (rnd() < 0.35 ? 1 : 0);
      for (let k = 0; k < layers; k++) {
        const col = CONTAINER_COLORS[Math.floor(rnd() * CONTAINER_COLORS.length)] ?? '#5b86c4';
        l.box(-1.9 + ix * 1.75, k * 0.72, -1.05 + iz * 0.7, 1.62, 0.7, 0.62, col);
      }
    }
  }
  return { hull: h.build(), detail: d.build(), load: l.build() };
}

const MOVING_SHIPS = 3;

export class Ships implements Actor {
  private hull: THREE.InstancedMesh;
  private detail: THREE.InstancedMesh;
  private load: THREE.InstancedMesh;
  private n: number;
  private scale: Float32Array;
  private yaw: number;
  private len: number;
  private dx: number;
  private dz: number;

  constructor(private ctx: ActorCtx) {
    const sh = ctx.out.ships;
    const g = shipGeos(prng(11));
    const berths = sh?.berths.length ?? 0;
    this.n = berths + MOVING_SHIPS;
    this.hull = instanced(ctx, g.hull, ctx.vc, this.n);
    this.detail = instanced(ctx, g.detail, ctx.vc, this.n);
    this.load = instanced(ctx, g.load, ctx.vc, this.n, false);
    this.scale = new Float32Array(this.n);
    const hulls = sh?.hulls ?? ['#6b88a8'];
    for (let i = 0; i < this.n; i++) this.hull.setColorAt(i, _c.set(hulls[i % hulls.length] ?? '#6b88a8'));
    if (this.hull.instanceColor) this.hull.instanceColor.needsUpdate = true;
    const from = sh?.from ?? { x: 0, z: 0 };
    const to = sh?.to ?? { x: 1, z: 0 };
    this.dx = to.x - from.x;
    this.dz = to.z - from.z;
    this.len = Math.hypot(this.dx, this.dz) || 1;
    this.yaw = Math.atan2(-this.dz, this.dx);
  }

  update(_dt: number, f: FrameInput): void {
    const sh = this.ctx.out.ships;
    if (!sh) return;
    const berths = sh.berths.length;
    const nMove = Math.max(1, Math.round(f.cues.pace * MOVING_SHIPS));
    const k = Math.min(1, _dt * 2.5);
    for (let i = 0; i < this.n; i++) {
      const moving = i >= berths;
      const visible = !moving || i - berths < nMove;
      const target = visible && f.cues.loaded ? 1 : 0;
      this.scale[i] = (this.scale[i] ?? 0) + (target - (this.scale[i] ?? 0)) * k;
      if (!visible) {
        this.hull.setMatrixAt(i, HIDDEN);
        this.detail.setMatrixAt(i, HIDDEN);
        this.load.setMatrixAt(i, HIDDEN);
        continue;
      }
      let x: number;
      let z: number;
      let yaw: number;
      if (moving) {
        const u = (((f.time * 1.6) / this.len + (i - berths) / MOVING_SHIPS) % 1 + 1) % 1;
        x = sh.from.x + this.dx * u;
        z = sh.from.z + this.dz * u;
        yaw = this.yaw;
      } else {
        const b = sh.berths[i];
        x = b?.x ?? 0;
        z = b?.z ?? 0;
        yaw = b?.yaw ?? 0;
      }
      const bob = Math.sin(f.time * 0.9 + i * 1.7) * 0.05;
      setTRS(this.hull, i, x, 0.06 + bob, z, yaw);
      this.detail.setMatrixAt(i, _m);
      const s = this.scale[i] ?? 0;
      if (s < 0.03) this.load.setMatrixAt(i, HIDDEN);
      else {
        setTRS(this.load, i, x, 1.6 + bob, z, yaw, s, s, s);
      }
    }
    this.hull.instanceMatrix.needsUpdate = true;
    this.detail.instanceMatrix.needsUpdate = true;
    this.load.instanceMatrix.needsUpdate = true;
  }
}

// ── Portiques : chariot, câble, palonnier et conteneur suspendu (le portique lui-même est dans la géométrie fusionnée)
export class Gantries implements Actor {
  private trolley: THREE.InstancedMesh;
  private cable: THREE.InstancedMesh;
  private spreader: THREE.InstancedMesh;
  private ph: Float32Array;
  private n: number;

  constructor(private ctx: ActorCtx) {
    const g = ctx.out.gantries;
    this.n = g.length;
    const t = new GeoBuilder();
    t.box(0, -0.3, 0, 1.5, 0.7, 1.3, '#4c5560');
    t.box(0, 0.4, 0, 0.9, 0.35, 0.8, '#e5c04a');
    const c = new GeoBuilder();
    c.box(0, 0, 0, 0.07, 1, 0.07, '#3d444c');
    const sp = new GeoBuilder();
    sp.box(0, 0, 0, 2.4, 0.18, 1.0, '#3d444c');
    sp.box(0, -1.2, 0, 2.7, 1.1, 1.1, '#ffffff');
    this.trolley = instanced(ctx, t.build(), ctx.vc, Math.max(1, this.n));
    this.cable = instanced(ctx, c.build(), ctx.vc, Math.max(1, this.n), false);
    this.spreader = instanced(ctx, sp.build(), ctx.vc, Math.max(1, this.n));
    this.ph = new Float32Array(this.n);
    for (let i = 0; i < this.n; i++) {
      this.ph[i] = i * 2.1;
      this.spreader.setColorAt(i, _c.set(CONTAINER_COLORS[(i * 2 + 3) % CONTAINER_COLORS.length] ?? '#5b86c4'));
    }
    if (this.spreader.instanceColor) this.spreader.instanceColor.needsUpdate = true;
  }

  update(dt: number, f: FrameInput): void {
    const pace = f.cues.pace;
    // à l'arrêt tant que l'activité du quai est faible, de plus en plus vif ensuite
    const working = pace > 0.2;
    const speed = working ? 0.35 + 0.9 * pace : 0;
    for (let i = 0; i < this.n; i++) {
      const g = this.ctx.out.gantries[i];
      if (!g) continue;
      this.ph[i] = (this.ph[i] ?? 0) + dt * speed;
      const ph = this.ph[i] ?? 0;
      const s = Math.sin(ph);
      const p = working ? 0.5 + 0.5 * s : 0.5;
      const lo = g.reach - 13;
      const lz = lo + (g.reach - 2 - lo) * p;
      const drop = working ? 4.2 * s * s : 0;
      const sin = Math.sin(g.rotY);
      const cos = Math.cos(g.rotY);
      const wx = g.x + lz * sin;
      const wz = g.z + lz * cos;
      setTRS(this.trolley, i, wx, g.h + 0.6, wz, g.rotY);
      const spreaderY = g.h - 2.4 - drop;
      const cableLen = g.h - 0.2 - spreaderY;
      setTRS(this.cable, i, wx, spreaderY, wz, g.rotY, 1, cableLen, 1);
      // le palonnier ne porte un conteneur que quand le quai travaille et que les cargos partent chargés
      if (f.cues.loaded && working) setTRS(this.spreader, i, wx, spreaderY, wz, g.rotY);
      else this.spreader.setMatrixAt(i, HIDDEN);
    }
    this.trolley.instanceMatrix.needsUpdate = true;
    this.cable.instanceMatrix.needsUpdate = true;
    this.spreader.instanceMatrix.needsUpdate = true;
  }
}

// ── Éoliennes : rotors animés (les mâts et nacelles sont dans la géométrie fusionnée) ─────────────────
const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);

export class Turbines implements Actor {
  private rotor: THREE.InstancedMesh;
  private ang: Float32Array;
  private mul: Float32Array;
  private n: number;

  constructor(private ctx: ActorCtx) {
    const tb = ctx.out.turbines;
    this.n = tb.length;
    const blade = tb[0]?.blade ?? 7;
    const b = new GeoBuilder();
    for (let k = 0; k < 3; k++) {
      const rot = new THREE.Matrix4().makeRotationZ((k * 2 * Math.PI) / 3);
      const root = new THREE.Matrix4().compose(new THREE.Vector3(0, 0.3, 0), new THREE.Quaternion(), new THREE.Vector3(0.46, blade * 0.5, 0.16));
      const tip = new THREE.Matrix4().compose(new THREE.Vector3(0, 0.3 + blade * 0.5, 0), new THREE.Quaternion(), new THREE.Vector3(0.28, blade * 0.5, 0.12));
      b.add(UNIT_BOX, rot.clone().multiply(root), '#f6f8fa');
      b.add(UNIT_BOX, rot.clone().multiply(tip), '#e6ebf0');
    }
    b.blob(0, 0, 0.1, 0.5, '#d5dbe2', 1, true);
    this.rotor = instanced(ctx, b.build(), ctx.vc, Math.max(1, this.n));
    this.ang = new Float32Array(this.n);
    this.mul = new Float32Array(this.n);
    const r = prng(77);
    for (let i = 0; i < this.n; i++) {
      this.ang[i] = r() * Math.PI * 2;
      this.mul[i] = 0.85 + r() * 0.3;
    }
  }

  update(dt: number, f: FrameInput): void {
    const pace = f.cues.pace;
    // le vent souffle toujours : la rotation tombe à presque rien quand l'activité s'effondre (choc Covid)
    const spin = 0.12 + 1.5 * pace * pace;
    for (let i = 0; i < this.n; i++) {
      const t = this.ctx.out.turbines[i];
      if (!t) continue;
      this.ang[i] = (this.ang[i] ?? 0) + dt * spin * (this.mul[i] ?? 1);
      _q.setFromAxisAngle(_up, t.yaw);
      _qz.setFromAxisAngle(_zAxis, this.ang[i] ?? 0);
      _q.multiply(_qz);
      _p.set(t.x + Math.sin(t.yaw) * 1.0, t.hub, t.z + Math.cos(t.yaw) * 1.0);
      _m.compose(_p, _q, _s.set(1, 1, 1));
      this.rotor.setMatrixAt(i, _m);
    }
    this.rotor.instanceMatrix.needsUpdate = true;
  }
}

// ── Reconstruction (N2) : les étages repoussent sur les ruines quand la capacité productive remonte ───
export const STOREY = { w: 5.0, h: 2.6, d: 4.6 };

function storeyGeos(): { storey: THREE.BufferGeometry; roof: THREE.BufferGeometry } {
  const { w, h, d } = STOREY;
  const s = new GeoBuilder();
  s.box(0, 0, 0, w, h, d, '#ffffff');
  s.box(0, h - 0.14, 0, w + 0.16, 0.16, d + 0.16, '#fffdf6');
  s.windows(0, 0, w, d, 0, 1, h, '#b4c8d8', { ww: 0.62, wh: 1.2, spacing: 1.3 });
  const r = new GeoBuilder();
  r.box(0, 0, 0, w - 0.2, 1.1, d - 0.2, '#6f7a85');
  r.pyramid(0, 1.1, 0, w - 0.2, 0.8, d - 0.2, '#5f6a75');
  for (let i = -1; i <= 1; i++) {
    r.box(i * 1.5, 0.2, d / 2 - 0.2, 0.7, 0.8, 0.45, '#f4efe4');
    r.panel(i * 1.5, 0.6, d / 2 + 0.04, 0.4, 0.45, 'z', '#9bb3c7');
  }
  return { storey: s.build(), roof: r.build() };
}

export class Rebuild implements Actor {
  private storeys: THREE.InstancedMesh;
  private roofs: THREE.InstancedMesh;
  private slotS: number[] = [];
  private slotR: number[] = [];
  private sc: Float32Array;

  constructor(private ctx: ActorCtx) {
    const g = storeyGeos();
    const slots = ctx.out.rebuild;
    this.slotS = slots.map((s, i) => (s.roof ? -1 : i)).filter((i) => i >= 0);
    this.slotR = slots.map((s, i) => (s.roof ? i : -1)).filter((i) => i >= 0);
    this.storeys = instanced(ctx, g.storey, ctx.vc, Math.max(1, this.slotS.length));
    this.roofs = instanced(ctx, g.roof, ctx.vc, Math.max(1, this.slotR.length));
    this.sc = new Float32Array(slots.length);
    this.slotS.forEach((si, k) => this.storeys.setColorAt(k, _c.set(slots[si]?.color ?? '#efe6d2')));
    if (this.storeys.instanceColor) this.storeys.instanceColor.needsUpdate = true;
  }

  private step(mesh: THREE.InstancedMesh, idx: number[], dt: number, rebuild: number): void {
    const slots = this.ctx.out.rebuild;
    const k = Math.min(1, dt * 3);
    for (let n = 0; n < idx.length; n++) {
      const si = idx[n] ?? 0;
      const sl = slots[si];
      if (!sl) continue;
      const target = rebuild >= sl.at ? 1 : 0;
      const s = (this.sc[si] ?? 0) + (target - (this.sc[si] ?? 0)) * k;
      this.sc[si] = s;
      if (s < 0.02) mesh.setMatrixAt(n, HIDDEN);
      else setTRS(mesh, n, sl.x, sl.y, sl.z, sl.rotY, 1, s, 1);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }

  update(dt: number, f: FrameInput): void {
    const step = dt > 0 ? dt : 0.016;
    this.step(this.storeys, this.slotS, step, f.cues.rebuild);
    this.step(this.roofs, this.slotR, step, f.cues.rebuild);
  }
}

// ── Balises d'alerte (N7) : anneaux qui pulsent au sol sur la centrale énergétique et le marché ───────
export class Beacons implements Actor {
  private rings: THREE.InstancedMesh;
  private mat: THREE.MeshBasicMaterial;
  private targets: THREE.Vector3[] = [];

  constructor(ctx: ActorCtx) {
    for (const k of ['factory', 'market']) {
      const a = ctx.out.anchors[k];
      if (a) this.targets.push(a);
    }
    this.mat = ctx.disposer.track(new THREE.MeshBasicMaterial({ color: '#ef6a4c', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
    const geo = new THREE.RingGeometry(0.82, 1, 40).rotateX(-Math.PI / 2);
    this.rings = instanced(ctx, geo, this.mat, Math.max(1, this.targets.length * 2), false);
    this.rings.receiveShadow = false;
    this.rings.visible = false;
  }

  update(_dt: number, f: FrameInput): void {
    const e = f.cues.energyShock;
    this.rings.visible = e > 0.05;
    if (!this.rings.visible) return;
    this.mat.opacity = 0.3 + 0.45 * e;
    for (let t = 0; t < this.targets.length; t++) {
      const a = this.targets[t];
      if (!a) continue;
      for (let k = 0; k < 2; k++) {
        const u = (f.time * 0.5 + k * 0.5 + t * 0.2) % 1;
        const r = 2.5 + u * 7 * (0.6 + 0.4 * e);
        setTRS(this.rings, t * 2 + k, a.x, 0.45, a.z, 0, r, 1, r);
      }
    }
    this.rings.instanceMatrix.needsUpdate = true;
  }
}
