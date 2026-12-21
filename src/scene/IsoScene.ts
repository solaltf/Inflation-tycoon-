// Scène 3D isométrique (Three.js) : caméra orthographique bornée, lumière chaude + hémisphérique, ombres douces,
// ville procédurale fusionnée + acteurs instanciés. La scène OBSERVE l'état (signaux 0..1 + indices) : aucun calcul
// économique, aucune lecture du DOM (le composant React lui fournit le canvas, la taille et les marges du HUD).

import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { LevelId, VisualSignals } from '../engine';
import { Barrows, Cranes, Crowd, Goods, MarczLoop, Smoke, Snow, Tractors, Traffic } from './actors';
import { Beacons, Fleet, Gantries, Rebuild, Ships, Turbines } from './actorsExtra';
import type { Actor, ActorCtx, FrameInput } from './actors';
import { HALF, buildCity, emptyOut } from './city';
import { Disposer, createMood, moodMaterial } from './kit';
import type { MoodUniforms } from './kit';
import { NO_CUES } from './mappings';
import type { SceneCues } from './mappings';
import { themeFor } from './themes/index';
import type { CityOut, Theme } from './types';

export interface SceneFrame {
  signals: VisualSignals;
  cues: SceneCues;
  paused: boolean;
}

export interface Insets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface ScreenPoint {
  x: number;
  y: number;
  visible: boolean;
}

/** Élévation isométrique vraie (≈ 35,26°) et azimut 45°. */
const ELEV = Math.atan(1 / Math.SQRT2);
const AZIM = Math.PI / 4;
const DIST = 160;
/** Demi-étendue visible (unités monde) à zoom 1 sur le petit côté. */
const VIEW = 38;

export class IsoScene {
  readonly renderer: THREE.WebGLRenderer;
  /**
   * Crochet de QA (jamais renseigné par le jeu, uniquement lu en développement) : force des indices / signaux pour
   * vérifier un état visuel précis. `declare` : aucun code émis ; en production, la lecture est éliminée du bundle.
   */
  declare qaOverride?: { cues?: Partial<SceneCues>; signals?: Partial<VisualSignals> } | null;
  private scene = new THREE.Scene();
  private camera: THREE.OrthographicCamera;
  private controls: OrbitControls;
  private sun: THREE.DirectionalLight;
  private hemi: THREE.HemisphereLight;
  private mood: MoodUniforms = createMood();
  private shared = new Disposer();
  private levelDisposer = new Disposer();
  private levelGroup = new THREE.Group();
  private actors: Actor[] = [];
  private out: CityOut = emptyOut();
  private theme: Theme | null = null;
  private level: LevelId | null = null;
  private w = 1;
  private h = 1;
  private insets: Insets = { top: 0, right: 0, bottom: 0, left: 0 };
  private time = 0;
  private dirty = true;
  private quality = 1;
  private qualityLevel = 0;
  private fpsAcc = 0;
  private fpsFrames = 0;
  private warm = 0;
  private frost = 0;
  private frame: FrameInput = { signals: { factorySmoke: 0.5, protestLevel: 0, shortageLevel: 0, frostLevel: 0, marczewskiLoopIntensity: 0, velocitySpeed: 0.3, constructionActivity: 0.5 }, cues: NO_CUES, time: 0, quality: 1, focus: new THREE.Vector3(), frost: 0 };
  private tmp = new THREE.Vector3();
  private camOffset = new THREE.Vector3();
  private lightColors: { sun: THREE.Color; sunC: THREE.Color; hemi: THREE.Color; hemiC: THREE.Color; ground: THREE.Color; groundC: THREE.Color } | null = null;
  private onChange = (): void => {
    this.clampTarget();
    this.dirty = true;
  };

  constructor(canvas: HTMLCanvasElement, opts: { dpr: number }) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', alpha: false });
    this.renderer.setPixelRatio(Math.min(opts.dpr, 2));
    this.renderer.shadowMap.enabled = true;
    // PCFSoftShadowMap a été retiré de Three r18x : PCFShadowMap + rayon de flou = ombres douces.
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.0;

    this.camera = new THREE.OrthographicCamera(-VIEW, VIEW, VIEW, -VIEW, 1, 600);
    this.camOffset.set(Math.cos(ELEV) * Math.sin(AZIM) * DIST, Math.sin(ELEV) * DIST, Math.cos(ELEV) * Math.cos(AZIM) * DIST);
    this.camera.position.copy(this.camOffset);
    this.camera.lookAt(0, 0, 0);

    this.controls = new OrbitControls(this.camera, canvas);
    const c = this.controls;
    c.enableDamping = true;
    c.dampingFactor = 0.12;
    c.screenSpacePanning = false;
    c.minZoom = 0.55;
    c.maxZoom = 3.2;
    c.zoomSpeed = 1.1;
    c.rotateSpeed = 0.45;
    // pas de rotation verticale : élévation isométrique fixe (impossible de passer sous le sol)
    c.minPolarAngle = Math.PI / 2 - ELEV;
    c.maxPolarAngle = Math.PI / 2 - ELEV;
    c.minAzimuthAngle = AZIM - 0.75;
    c.maxAzimuthAngle = AZIM + 0.75;
    c.touches = { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_ROTATE };
    c.mouseButtons = { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE };
    c.target.set(0, 0, 0);
    c.addEventListener('change', this.onChange);
    c.update();

    this.hemi = new THREE.HemisphereLight('#ffffff', '#dddddd', 1.3);
    this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight('#fff1dc', 2.6);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    const sc = this.sun.shadow.camera;
    sc.left = -55;
    sc.right = 55;
    sc.top = 55;
    sc.bottom = -55;
    sc.near = 1;
    sc.far = 260;
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.radius = 4;
    this.sun.shadow.normalBias = 0.04;
    this.scene.add(this.sun);
    this.scene.add(this.sun.target);
    this.scene.add(this.levelGroup);
  }

  /** (Re)construit la ville du niveau : tout ce qui appartient au niveau précédent est libéré. */
  setLevel(level: LevelId): void {
    if (this.level === level) return;
    this.clearLevel();
    this.level = level;
    const theme = themeFor(level);
    this.theme = theme;
    const p = theme.palette;
    this.scene.background = new THREE.Color(p.sky);
    this.scene.fog = new THREE.Fog(p.sky, DIST + 25, DIST + 150);
    this.hemi.color.set(theme.light.hemiSky);
    this.hemi.groundColor.set(theme.light.hemiGround);
    this.hemi.intensity = theme.light.hemiIntensity;
    this.sun.color.set(theme.light.sun);
    this.sun.intensity = theme.light.sunIntensity;
    const cl = theme.light.cold;
    this.lightColors = cl
      ? { sun: new THREE.Color(theme.light.sun), sunC: new THREE.Color(cl.sun), hemi: new THREE.Color(theme.light.hemiSky), hemiC: new THREE.Color(cl.hemiSky), ground: new THREE.Color(theme.light.hemiGround), groundC: new THREE.Color(cl.hemiGround) }
      : null;

    const d = this.levelDisposer;
    const vc = d.track(moodMaterial(this.mood, { vertexColors: true }));
    // campagne
    const groundMat = d.track(moodMaterial(this.mood, { color: p.ground }));
    const ground = new THREE.Mesh(d.track(new THREE.PlaneGeometry(1200, 1200)), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.08;
    ground.receiveShadow = true;
    this.levelGroup.add(ground);
    // ville fusionnée
    this.out = emptyOut();
    const city = buildCity(theme, this.out);
    const mesh = new THREE.Mesh(d.track(city.geometry), vc);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.levelGroup.add(mesh);

    const ctx: ActorCtx = { group: this.levelGroup, disposer: d, mood: this.mood, theme, out: this.out, vc };
    this.actors = [new Traffic(ctx), new Crowd(ctx), new Smoke(ctx), new Goods(ctx), new Cranes(ctx), new Snow(ctx), new MarczLoop(ctx)];
    if (theme.id === 'germany' || level === 'germany') this.actors.push(new Barrows(ctx));
    if (level === 'us') this.actors.push(new Tractors(ctx));
    // acteurs propres à l'époque : flottes (bus, camions), cargos, portiques, éoliennes, reconstruction, balises
    (theme.fleets ?? []).forEach((spec, k) => this.actors.push(new Fleet(ctx, spec, 900 + k * 17)));
    for (const x of theme.extras ?? []) {
      if (x === 'ships') this.actors.push(new Ships(ctx));
      else if (x === 'gantries') this.actors.push(new Gantries(ctx));
      else if (x === 'turbines') this.actors.push(new Turbines(ctx));
      else if (x === 'rebuild') this.actors.push(new Rebuild(ctx));
      else this.actors.push(new Beacons(ctx));
    }
    this.applyFocus(theme);
    // premier pas : place les acteurs sans attendre
    for (const a of this.actors) a.update(0, this.frame);
    this.dirty = true;
  }

  /** Vue d'ouverture : centrée sur le point d'intérêt de l'époque (port, éoliennes…), zoom 1, élévation isométrique. */
  private applyFocus(theme: Theme): void {
    const f = theme.focus ?? { x: 0, z: 0 };
    this.controls.target.set(f.x, 0, f.z);
    this.camera.position.set(f.x, 0, f.z).add(this.camOffset);
    this.camera.zoom = 1;
    this.camera.updateProjectionMatrix();
    this.controls.update();
    this.controls.saveState();
  }

  private clearLevel(): void {
    this.levelGroup.clear();
    this.levelDisposer.dispose();
    this.actors = [];
    this.renderer.renderLists.dispose();
  }

  /** Taille du canvas en pixels CSS. */
  resize(w: number, h: number): void {
    this.w = Math.max(1, w);
    this.h = Math.max(1, h);
    this.renderer.setSize(this.w, this.h, false);
    const aspect = this.w / this.h;
    let halfW: number;
    let halfH: number;
    if (aspect >= 1) {
      halfH = VIEW;
      halfW = VIEW * aspect;
    } else {
      halfW = VIEW * 0.78;
      halfH = halfW / aspect;
    }
    this.camera.left = -halfW;
    this.camera.right = halfW;
    this.camera.top = halfH;
    this.camera.bottom = -halfH;
    this.applyInsets();
    this.dirty = true;
  }

  /** Marges occupées par le HUD : la cible de caméra est centrée dans la zone libre (à gauche du panneau droit). */
  setInsets(i: Insets): void {
    this.insets = i;
    this.applyInsets();
    this.dirty = true;
  }

  private applyInsets(): void {
    const { top, right, bottom, left } = this.insets;
    const cx = (left + (this.w - right)) / 2;
    const cy = (top + (this.h - bottom)) / 2;
    const ox = this.w / 2 - cx;
    const oy = this.h / 2 - cy;
    this.camera.setViewOffset(this.w, this.h, ox, oy, this.w, this.h);
    this.camera.updateProjectionMatrix();
  }

  private clampTarget(): void {
    const t = this.controls.target;
    const lim = HALF - 12;
    const cx = THREE.MathUtils.clamp(t.x, -lim, lim);
    const cz = THREE.MathUtils.clamp(t.z, -lim, lim);
    const dx = cx - t.x;
    const dz = cz - t.z;
    const dy = -t.y;
    if (dx !== 0 || dz !== 0 || dy !== 0) {
      t.x += dx;
      t.y += dy;
      t.z += dz;
      this.camera.position.x += dx;
      this.camera.position.y += dy;
      this.camera.position.z += dz;
    }
  }

  /** Avance les animations (dt réel en secondes ; figées en pause) et rend si nécessaire. */
  update(f: SceneFrame, realDt: number): void {
    const dt = f.paused ? 0 : Math.min(realDt, 0.1);
    this.time += dt;
    if (import.meta.env.DEV) {
      const qa = this.qaOverride;
      if (qa) f = { ...f, signals: { ...f.signals, ...qa.signals }, cues: { ...f.cues, ...qa.cues } };
    }
    this.frame.signals = f.signals;
    this.frame.cues = f.cues;
    this.frame.time = this.time;
    this.frame.quality = this.quality;
    this.frame.focus.copy(this.controls.target);
    if (this.controls.update()) this.dirty = true;
    // humeur : gel et chaleur lissés
    const k = Math.min(1, realDt * 2);
    const frostTarget = Math.max(f.signals.frostLevel, f.cues.frostFloor);
    this.frost += (frostTarget - this.frost) * k;
    this.warm += (f.cues.heat - this.warm) * k;
    this.mood.uFrost.value = this.frost;
    this.mood.uWarm.value = this.warm;
    this.frame.frost = this.frost;
    if (dt > 0 || Math.abs(frostTarget - this.frost) > 0.002 || Math.abs(f.cues.heat - this.warm) > 0.002) this.dirty = true;
    this.blendLight();
    for (const a of this.actors) a.update(dt, this.frame);
    // ombre qui suit la vue
    const t = this.controls.target;
    const sd = this.theme?.light.sunDir ?? [-30, 55, 25];
    this.sun.position.set(t.x + sd[0], t.y + sd[1], t.z + sd[2]);
    this.sun.target.position.copy(t);
    if (this.dirty) {
      this.renderer.render(this.scene, this.camera);
      this.dirty = false;
      this.watchFps(realDt);
    }
  }

  /** Lumière glacée (N6) : le soleil et l'hémisphère glissent vers leur variante froide avec le gel, et se réchauffent au dégel. */
  private blendLight(): void {
    const lc = this.lightColors;
    const cold = this.theme?.light.cold;
    if (!lc || !cold || !this.theme) return;
    const l = this.theme.light;
    const t = Math.min(1, this.frost);
    this.sun.color.copy(lc.sun).lerp(lc.sunC, t);
    this.sun.intensity = l.sunIntensity + (cold.sunIntensity - l.sunIntensity) * t;
    this.hemi.color.copy(lc.hemi).lerp(lc.hemiC, t);
    this.hemi.groundColor.copy(lc.ground).lerp(lc.groundC, t);
  }

  /** Réduit la qualité (résolution, ombres, instances) si le FPS moyen passe sous 45. */
  private watchFps(dt: number): void {
    if (this.qualityLevel >= 2 || dt <= 0 || dt > 0.5) return;
    this.fpsAcc += dt;
    this.fpsFrames += 1;
    if (this.fpsAcc < 3) return;
    const fps = this.fpsFrames / this.fpsAcc;
    this.fpsAcc = 0;
    this.fpsFrames = 0;
    if (fps >= 45) return;
    this.qualityLevel += 1;
    if (this.qualityLevel === 1) {
      this.renderer.setPixelRatio(1);
      this.renderer.setSize(this.w, this.h, false);
      this.sun.shadow.mapSize.set(1024, 1024);
      this.sun.shadow.map?.dispose();
      this.sun.shadow.map = null;
      this.quality = 0.75;
    } else {
      this.renderer.shadowMap.enabled = false;
      this.quality = 0.5;
      this.scene.traverse((o) => {
        const m = (o as THREE.Mesh).material as THREE.Material | undefined;
        if (m) m.needsUpdate = true;
      });
    }
  }

  /** Projette une ancre nommée en pixels CSS (coin haut gauche du canvas). */
  project(name: string, out: ScreenPoint, lift = 0): void {
    const a = name === 'edict' ? this.out.edict : this.out.anchors[name];
    if (!a) {
      out.visible = false;
      return;
    }
    this.tmp.set(a.x, a.y + lift, a.z).project(this.camera);
    out.x = ((this.tmp.x + 1) / 2) * this.w;
    out.y = ((1 - this.tmp.y) / 2) * this.h;
    out.visible = this.tmp.x > -1.1 && this.tmp.x < 1.1 && this.tmp.y > -1.1 && this.tmp.y < 1.1;
  }

  hasAnchor(name: string): boolean {
    return name === 'edict' ? !!this.out.edict : !!this.out.anchors[name];
  }

  /** Recentre la vue (bouton « recentrer »). */
  resetView(): void {
    this.controls.reset();
    this.dirty = true;
  }

  /** Statistiques GPU (QA : pas de fuite après changements de niveau). */
  stats(): { geometries: number; textures: number; programs: number; calls: number; triangles: number; quality: number } {
    const i = this.renderer.info;
    return { geometries: i.memory.geometries, textures: i.memory.textures, programs: i.programs?.length ?? 0, calls: i.render.calls, triangles: i.render.triangles, quality: this.qualityLevel };
  }

  dispose(): void {
    this.controls.removeEventListener('change', this.onChange);
    this.controls.dispose();
    this.clearLevel();
    this.shared.dispose();
    this.sun.shadow.map?.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
