// Briques procédurales partagées de la scène : gabarits de géométrie (CPU seulement), fusion statique
// avec couleurs de sommet (1 appel de dessin pour toute la ville), matériau mat « humeur » (gel / chaleur).
// Aucune texture externe, aucune logique économique.

import * as THREE from 'three';

// ── Gabarits (jamais envoyés au GPU : servent uniquement à la fusion) ───────────────────────────────
const unitBox = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
const unitPlane = new THREE.PlaneGeometry(1, 1);
const unitDome = new THREE.SphereGeometry(1, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2);
const unitSphere = new THREE.IcosahedronGeometry(1, 0);
const unitSphereSmooth = new THREE.SphereGeometry(1, 10, 7);
const unitPyramid = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1).rotateY(Math.PI / 4).translate(0, 0.5, 0);
const cylCache = new Map<number, THREE.BufferGeometry>();
const coneCache = new Map<number, THREE.BufferGeometry>();
const archCache = new Map<number, THREE.BufferGeometry>();

function unitCyl(seg: number): THREE.BufferGeometry {
  let g = cylCache.get(seg);
  if (!g) {
    g = new THREE.CylinderGeometry(1, 1, 1, seg, 1).translate(0, 0.5, 0);
    cylCache.set(seg, g);
  }
  return g;
}
function unitCone(seg: number): THREE.BufferGeometry {
  let g = coneCache.get(seg);
  if (!g) {
    g = new THREE.ConeGeometry(1, 1, seg, 1).translate(0, 0.5, 0);
    coneCache.set(seg, g);
  }
  return g;
}
/** Arc (demi-tore) dans le plan XY, rayon 1, centré à l'origine. */
function unitArch(tube: number): THREE.BufferGeometry {
  const k = Math.round(tube * 100);
  let g = archCache.get(k);
  if (!g) {
    g = new THREE.TorusGeometry(1, tube, 4, 10, Math.PI);
    archCache.set(k, g);
  }
  return g;
}

/** Toit à deux pans : base [-0,5 ; 0,5]² en XZ, faîtage selon X à y = 1. */
const unitGable = (() => {
  const a = [-0.5, 0, -0.5];
  const b = [0.5, 0, -0.5];
  const c = [0.5, 0, 0.5];
  const d = [-0.5, 0, 0.5];
  const e = [-0.5, 1, 0];
  const f = [0.5, 1, 0];
  const tri = (...p: number[][]): number[] => p.flat();
  const pos = [
    ...tri(d, c, f), ...tri(d, f, e), // pan +Z
    ...tri(b, a, e), ...tri(b, e, f), // pan −Z
    ...tri(a, d, e), // pignon −X
    ...tri(c, b, f), // pignon +X
  ];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
})();

// ── Constructeur de géométrie fusionnée à couleurs de sommet ────────────────────────────────────────
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _s = new THREE.Vector3();
const _p = new THREE.Vector3();
const _v = new THREE.Vector3();
const _n = new THREE.Vector3();
const _nm = new THREE.Matrix3();
const _c = new THREE.Color();
const _yAxis = new THREE.Vector3(0, 1, 0);
const _e = new THREE.Euler();

export class GeoBuilder {
  private pos: number[] = [];
  private nor: number[] = [];
  private col: number[] = [];
  private idx: number[] = [];
  /** Décalage et rotation appliqués à tout ce qui est ajouté (repère local d'un bâtiment). */
  private frame = new THREE.Matrix4();
  private frameStack: THREE.Matrix4[] = [];

  get vertexCount(): number {
    return this.pos.length / 3;
  }

  /** Empile un repère local (translation + rotation Y) : les appels suivants sont exprimés dedans. */
  push(x: number, y: number, z: number, rotY = 0): void {
    this.frameStack.push(this.frame.clone());
    _q.setFromAxisAngle(_yAxis, rotY);
    _m.compose(_p.set(x, y, z), _q, _s.set(1, 1, 1));
    this.frame = this.frame.clone().multiply(_m);
  }
  pop(): void {
    this.frame = this.frameStack.pop() ?? new THREE.Matrix4();
  }

  add(geo: THREE.BufferGeometry, local: THREE.Matrix4, color: THREE.ColorRepresentation): void {
    const m = _m.multiplyMatrices(this.frame, local);
    const p = geo.attributes['position'] as THREE.BufferAttribute;
    const nn = geo.attributes['normal'] as THREE.BufferAttribute;
    const base = this.pos.length / 3;
    _nm.getNormalMatrix(m);
    _c.set(color);
    for (let i = 0; i < p.count; i++) {
      _v.fromBufferAttribute(p, i).applyMatrix4(m);
      _n.fromBufferAttribute(nn, i).applyMatrix3(_nm).normalize();
      this.pos.push(_v.x, _v.y, _v.z);
      this.nor.push(_n.x, _n.y, _n.z);
      this.col.push(_c.r, _c.g, _c.b);
    }
    if (geo.index) {
      const ix = geo.index;
      for (let i = 0; i < ix.count; i++) this.idx.push(base + ix.getX(i));
    } else {
      for (let i = 0; i < p.count; i++) this.idx.push(base + i);
    }
  }

  private place(geo: THREE.BufferGeometry, x: number, y: number, z: number, sx: number, sy: number, sz: number, color: THREE.ColorRepresentation, rotY = 0, rotX = 0, rotZ = 0): void {
    _q.setFromEuler(_e.set(rotX, rotY, rotZ, 'YXZ'));
    const local = new THREE.Matrix4().compose(_p.set(x, y, z), _q, _s.set(sx, sy, sz));
    this.add(geo, local, color);
  }

  /** Pavé : (x, z) = centre au sol, y = base. */
  box(x: number, y: number, z: number, w: number, h: number, d: number, color: THREE.ColorRepresentation, rotY = 0): void {
    this.place(unitBox, x, y, z, w, h, d, color, rotY);
  }
  cyl(x: number, y: number, z: number, r: number, h: number, color: THREE.ColorRepresentation, seg = 8): void {
    this.place(unitCyl(seg), x, y, z, r, h, r, color);
  }
  cone(x: number, y: number, z: number, r: number, h: number, color: THREE.ColorRepresentation, seg = 8): void {
    this.place(unitCone(seg), x, y, z, r, h, r, color);
  }
  /** Toit à deux pans : faîtage selon X (rotY pour tourner). */
  gable(x: number, y: number, z: number, w: number, h: number, d: number, color: THREE.ColorRepresentation, rotY = 0): void {
    this.place(unitGable, x, y, z, w, h, d, color, rotY);
  }
  pyramid(x: number, y: number, z: number, w: number, h: number, d: number, color: THREE.ColorRepresentation): void {
    this.place(unitPyramid, x, y, z, w, h, d, color);
  }
  dome(x: number, y: number, z: number, r: number, color: THREE.ColorRepresentation, sy = 1): void {
    this.place(unitDome, x, y, z, r, r * sy, r, color);
  }
  blob(x: number, y: number, z: number, r: number, color: THREE.ColorRepresentation, sy = 1, smooth = false): void {
    this.place(smooth ? unitSphereSmooth : unitSphere, x, y, z, r, r * sy, r, color);
  }
  /** Disque vertical (pièce, horloge) d'axe Z local, tourné de rotY. */
  coin(x: number, y: number, z: number, r: number, t: number, color: THREE.ColorRepresentation, rotY = 0): void {
    this.place(unitCyl(16), x, y, z, r, t, r, color, rotY, Math.PI / 2);
  }
  /** Arc vertical (demi-tore) dans le plan local XY, tourné de rotY. */
  arch(x: number, y: number, z: number, r: number, tube: number, color: THREE.ColorRepresentation, rotY = 0): void {
    this.place(unitArch(tube / r), x, y, z, r, r, r, color, rotY);
  }
  /** Panneau plat orienté selon `face` (normale) : 'x' = +X, '-x', 'z' = +Z, '-z', 'y' = vers le haut. */
  panel(x: number, y: number, z: number, w: number, h: number, face: 'x' | '-x' | 'z' | '-z' | 'y', color: THREE.ColorRepresentation): void {
    switch (face) {
      case 'z':
        this.place(unitPlane, x, y, z, w, h, 1, color, 0);
        break;
      case '-z':
        this.place(unitPlane, x, y, z, w, h, 1, color, Math.PI);
        break;
      case 'x':
        this.place(unitPlane, x, y, z, w, h, 1, color, Math.PI / 2);
        break;
      case '-x':
        this.place(unitPlane, x, y, z, w, h, 1, color, -Math.PI / 2);
        break;
      default:
        this.place(unitPlane, x, y, z, w, h, 1, color, 0, -Math.PI / 2);
    }
  }

  /** Grille de fenêtres sur les 4 façades d'un pavé (centre x,z ; base y0). */
  windows(x: number, z: number, w: number, d: number, y0: number, floors: number, floorH: number, color: THREE.ColorRepresentation, opts: { ww?: number; wh?: number; spacing?: number; skipGround?: boolean } = {}): void {
    const ww = opts.ww ?? 0.7;
    const wh = opts.wh ?? 1.1;
    const sp = opts.spacing ?? 1.6;
    const eps = 0.03;
    const start = opts.skipGround ? 1 : 0;
    for (let f = start; f < floors; f++) {
      const y = y0 + f * floorH + floorH * 0.55;
      const nx = Math.max(1, Math.floor((w - 0.6) / sp));
      const nz = Math.max(1, Math.floor((d - 0.6) / sp));
      for (let i = 0; i < nx; i++) {
        const px = x - ((nx - 1) * sp) / 2 + i * sp;
        this.panel(px, y, z + d / 2 + eps, ww, wh, 'z', color);
        this.panel(px, y, z - d / 2 - eps, ww, wh, '-z', color);
      }
      for (let i = 0; i < nz; i++) {
        const pz = z - ((nz - 1) * sp) / 2 + i * sp;
        this.panel(x + w / 2 + eps, y, pz, ww, wh, 'x', color);
        this.panel(x - w / 2 - eps, y, pz, ww, wh, '-x', color);
      }
    }
  }

  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setIndex(this.idx);
    g.computeBoundingSphere();
    g.computeBoundingBox();
    return g;
  }
}

// ── Matériau « humeur » : gel (neige sur les faces tournées vers le ciel) et chaleur (inflation) ────
export interface MoodUniforms {
  uFrost: { value: number };
  uFrostColor: { value: THREE.Color };
  uWarm: { value: number };
  uWarmColor: { value: THREE.Color };
  [k: string]: { value: unknown };
}

export const createMood = (): MoodUniforms => ({
  uFrost: { value: 0 },
  uFrostColor: { value: new THREE.Color('#eef5fc') },
  uWarm: { value: 0 },
  uWarmColor: { value: new THREE.Color('#ffe0bd') },
});

export function moodMaterial(mood: MoodUniforms, params: THREE.MeshStandardMaterialParameters = {}): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.82, metalness: 0, ...params });
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, mood);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vUp;')
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvUp = normalize(mat3(modelMatrix) * objectNormal).y;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vUp;\nuniform float uFrost;\nuniform vec3 uFrostColor;\nuniform float uWarm;\nuniform vec3 uWarmColor;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
  float snowK = uFrost * smoothstep(0.45, 0.9, vUp);
  diffuseColor.rgb = mix(diffuseColor.rgb, uFrostColor, max(snowK * 0.92, uFrost * 0.22));
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * uWarmColor, uWarm * 0.22);`,
      );
  };
  mat.customProgramCacheKey = () => 'mood-v1';
  return mat;
}

/** Suivi de tout ce qui est alloué côté GPU pour un `dispose()` exhaustif. */
export class Disposer {
  private items = new Set<{ dispose: () => void }>();
  track<T extends { dispose: () => void }>(x: T): T {
    this.items.add(x);
    return x;
  }
  dispose(): void {
    for (const x of this.items) x.dispose();
    this.items.clear();
  }
}

/** PRNG déterministe minuscule (mulberry32) pour la variété visuelle : l'aspect de la ville est stable. */
export function prng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const pick = <T,>(r: () => number, arr: readonly T[]): T => arr[Math.floor(r() * arr.length) % arr.length] as T;
