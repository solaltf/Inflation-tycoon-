// Scène 3D isométrique plein écran (Three.js, src/scene/) derrière le HUD + bulles DOM ancrées sur les bâtiments clés.
// Contrat inchangé : <SceneViewport levelId signals paused priceIndex /> (+ `cues` optionnels lus depuis l'état).
// Lecture seule : aucun calcul économique ici ; la caméra se centre dans la zone libre, à gauche du panneau droit.

import { useEffect, useRef, useState } from 'react';
import type { LevelId, VisualSignals } from '../engine';
import { IsoScene } from '../scene/IsoScene';
import type { Insets, ScreenPoint } from '../scene/IsoScene';
import { NO_CUES } from '../scene/mappings';
import type { SceneCues } from '../scene/mappings';
import { levelMeta } from '../game/levelMeta';

export interface SceneProps {
  levelId: LevelId;
  signals: VisualSignals;
  /** Pause : les animations de scène sont figées avec le temps. */
  paused: boolean;
  /** Indice des prix depuis le départ (1 = départ) : « prix perçu ». */
  priceIndex: number;
  /** Indices de scène dérivés de l'état (badge prix, alertes, tracteurs…) — voir src/scene/mappings.ts. */
  cues?: SceneCues;
}

interface Bubble {
  id: string;
  anchor: string;
  lift: number;
  /** Décalage vertical en pixels (empilement). */
  dy: number;
  cls: string;
  content: React.ReactNode;
  label: string;
}

function bubblesOf(c: SceneCues, level: LevelId): Bubble[] {
  const out: Bubble[] = [];
  if (c.price) {
    out.push({ id: 'price', anchor: 'market', lift: 0, dy: 0, cls: `bubble price ${c.priceDir > 0 ? 'up' : c.priceDir < 0 ? 'down' : ''}`, content: <><span aria-hidden="true">🥖</span> <b>{c.price}</b></>, label: `Prix perçu : ${c.price}` });
  }
  if (c.shortage) out.push({ id: 'shortage', anchor: 'market', lift: 0, dy: 0, cls: 'bubble danger', content: <>⛔ Étals vides</>, label: 'Pénurie : étals vides' });
  if (c.edict) out.push({ id: 'edict', anchor: 'market', lift: 0, dy: 0, cls: 'bubble edict', content: <>📜 Édit du maximum · 301</>, label: 'Édit du maximum, 301' });
  if (c.wageClaims) out.push({ id: 'wages', anchor: 'factory', lift: 0, dy: 0, cls: 'bubble wage', content: <>✊ Revendications salariales !</>, label: 'Revendications salariales' });
  if (c.factoryAlert) out.push({ id: 'falert', anchor: 'factory', lift: 0, dy: 0, cls: `tri ${c.factoryAlert.severity}`, content: <span aria-hidden="true">!</span>, label: c.factoryAlert.label });
  if (c.bankAlert) out.push({ id: 'balert', anchor: 'bank', lift: 0, dy: 0, cls: `tri ${c.bankAlert.severity}`, content: <span aria-hidden="true">!</span>, label: c.bankAlert.label });
  if (c.tractors) out.push({ id: 'tractors', anchor: 'bank', lift: 0, dy: 0, cls: 'bubble danger', content: <>🚜 C Street NW bloquée</>, label: 'Fermiers et tracteurs devant la Fed' });
  if (c.burning && level === 'germany') out.push({ id: 'burn', anchor: 'market', lift: 0, dy: 0, cls: 'bubble wage', content: <>🔥 « La monnaie brûle les doigts »</>, label: 'La monnaie brûle les doigts' });
  // N7 : choc d'offre énergétique 2021-22 (indice visuel seulement, aucun chiffre).
  if (level === 'eurozone' && c.energyShock >= 0.3) {
    if (!c.factoryAlert) out.push({ id: 'energy-f', anchor: 'factory', lift: 0, dy: 0, cls: 'tri warning', content: <span aria-hidden="true">!</span>, label: 'Choc énergétique : la centrale tourne sous tension' });
    if (c.energyShock >= 0.5) out.push({ id: 'energy-m', anchor: 'market', lift: 0, dy: 0, cls: 'bubble danger', content: <>⚡ Choc énergétique</>, label: 'Choc énergétique sur les prix' });
  }
  // Empilement : les bulles d'une même ancre montent l'une au-dessus de l'autre.
  const used = new Map<string, number>();
  for (const b of out) {
    const k = used.get(b.anchor) ?? 0;
    b.dy = -k * 44;
    used.set(b.anchor, k + 1);
  }
  return out;
}

const sameInsets = (a: Insets, b: Insets): boolean => a.top === b.top && a.right === b.right && a.bottom === b.bottom && a.left === b.left;

export function SceneViewport({ levelId, signals, paused, priceIndex, cues }: SceneProps) {
  void priceIndex; // affiché via cues.price (badge 🥖)
  const host = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<IsoScene | null>(null);
  const live = useRef({ signals, paused, cues: cues ?? NO_CUES });
  live.current = { signals, paused, cues: cues ?? NO_CUES };
  const bubbleEls = useRef(new Map<string, HTMLDivElement>());
  const bubbleDefs = useRef<Bubble[]>([]);
  const [failed, setFailed] = useState(false);
  const meta = levelMeta(levelId);

  const bubbles = bubblesOf(cues ?? NO_CUES, levelId);
  bubbleDefs.current = bubbles;

  // Création unique du moteur 3D, boucle d'animation, redimensionnement, marges du HUD.
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    // Un canvas neuf par instance : le contexte WebGL est rendu (forceContextLoss) au démontage.
    const cv = document.createElement('canvas');
    cv.className = 'scene-canvas';
    cv.setAttribute('role', 'img');
    cv.setAttribute('aria-label', "Ville isométrique en 3D : fumées, foule, étals, grue et gel reflètent l'état de l'économie. Glisser pour se déplacer, pincer ou molette pour zoomer.");
    el.prepend(cv);
    let scene: IsoScene;
    try {
      scene = new IsoScene(cv, { dpr: window.devicePixelRatio || 1 });
    } catch {
      cv.remove();
      setFailed(true);
      return;
    }
    sceneRef.current = scene;
    if (import.meta.env.DEV) (window as unknown as { __itScene?: IsoScene }).__itScene = scene;

    const size = (): void => {
      const r = el.getBoundingClientRect();
      scene.resize(r.width, r.height);
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(el);

    // Marges du HUD (barre haute, dock bas, panneau droit) mesurées périodiquement : la scène ne lit jamais le DOM.
    let insets: Insets = { top: 0, right: 0, bottom: 0, left: 0 };
    const measure = (): void => {
      const game = el.closest('.game');
      if (!game) return;
      const W = el.clientWidth;
      const H = el.clientHeight;
      const top = (game.querySelector('.hud-top') as HTMLElement | null)?.getBoundingClientRect().bottom ?? 0;
      const bottomEl = (game.querySelector('.hud-bottom') ?? game.querySelector('.dock')) as HTMLElement | null;
      const bottom = bottomEl ? H - bottomEl.getBoundingClientRect().top : 0;
      const rightEl = game.querySelector('.hud-right') as HTMLElement | null;
      const rr = rightEl?.getBoundingClientRect();
      const right = rr && rr.width > 0 ? W - rr.left : 0;
      const next = { top: Math.max(0, Math.round(top)), right: Math.max(0, Math.round(right)), bottom: Math.max(0, Math.round(bottom)), left: 0 };
      if (!sameInsets(next, insets)) {
        insets = next;
        scene.setInsets(next);
      }
    };
    measure();
    const iv = window.setInterval(measure, 400);
    window.addEventListener('orientationchange', measure);

    const pt: ScreenPoint = { x: 0, y: 0, visible: false };
    let raf = 0;
    let last = performance.now();
    const loop = (now: number): void => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.25, (now - last) / 1000);
      last = now;
      scene.update(live.current, dt);
      for (const b of bubbleDefs.current) {
        const node = bubbleEls.current.get(b.id);
        if (!node) continue;
        scene.project(b.anchor, pt, b.lift);
        // Masquée si l'ancre passe sous le HUD ; sinon la bulle est gardée sous la barre haute.
        if (!pt.visible || pt.y < insets.top || pt.y > el.clientHeight - insets.bottom + 30 || pt.x > el.clientWidth - insets.right + 20) {
          node.style.visibility = 'hidden';
        } else {
          node.style.visibility = 'visible';
          const y = Math.max(insets.top + 48, pt.y + b.dy);
          node.style.transform = `translate(${pt.x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
        }
      }
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.clearInterval(iv);
      window.removeEventListener('orientationchange', measure);
      scene.dispose();
      cv.remove();
      sceneRef.current = null;
      if (import.meta.env.DEV) delete (window as unknown as { __itScene?: IsoScene }).__itScene;
    };
  }, []);

  useEffect(() => {
    sceneRef.current?.setLevel(levelId);
  }, [levelId]);

  return (
    <div ref={host} className={`scene${paused ? ' paused' : ''}`} style={{ background: meta.sky }} data-scene-level={levelId}>
      {failed && <div className="scene-fallback">WebGL indisponible : la ville 3D ne peut pas s'afficher.</div>}
      <div className="bubbles" aria-live="polite">
        {bubbles.map((b) => (
          <div
            key={b.id}
            ref={(n) => {
              if (n) bubbleEls.current.set(b.id, n);
              else bubbleEls.current.delete(b.id);
            }}
            className={b.cls}
            role="status"
            aria-label={b.label}
            title={b.label}
            style={{ visibility: 'hidden' }}
          >
            {b.content}
          </div>
        ))}
      </div>
    </div>
  );
}
