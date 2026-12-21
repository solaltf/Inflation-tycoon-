// Petits hooks d'interface : media queries, réduction des animations, interpolation douce de valeurs.

import { useEffect, useRef, useState } from 'react';

export function useMedia(query: string): boolean {
  const get = (): boolean => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(query).matches;
  const [on, setOn] = useState(get);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const h = (): void => setOn(mq.matches);
    h();
    mq.addEventListener('change', h);
    return () => mq.removeEventListener('change', h);
  }, [query]);
  return on;
}

export const useReducedMotion = (): boolean => useMedia('(prefers-reduced-motion: reduce)');

/** Téléphone / petite tablette : tiroirs au lieu des panneaux fixes. */
export const useCompact = (): boolean => useMedia('(max-width: 899px), (max-height: 519px)');

/** Interpole un tableau de nombres vers sa cible (≈ 450 ms). Si la taille change ou si les animations sont réduites : saut direct. */
export function useTweenArray(target: number[], ms = 450): number[] {
  const reduced = useReducedMotion();
  const [shown, setShown] = useState<number[]>(target);
  const from = useRef<number[]>(target);
  const cur = useRef<number[]>(target);
  const key = target.join('|');
  useEffect(() => {
    if (reduced || cur.current.length !== target.length) {
      cur.current = target;
      from.current = target;
      setShown(target);
      return;
    }
    from.current = cur.current;
    const t0 = performance.now();
    let raf = 0;
    const tick = (now: number): void => {
      const k = Math.min(1, (now - t0) / ms);
      const e = 1 - Math.pow(1 - k, 3);
      const next = target.map((v, i) => (from.current[i] ?? v) + (v - (from.current[i] ?? v)) * e);
      cur.current = next;
      setShown(next);
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, reduced, ms]);
  return shown;
}
