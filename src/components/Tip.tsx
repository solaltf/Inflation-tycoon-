// Tooltip court : survol (souris), focus clavier et appui long (tactile). Rendu en portail pour ne jamais être rogné.

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';

interface Props {
  text: string;
  children: ReactNode;
  className?: string;
  /** Un simple appui sur la pastille ouvre aussi le tooltip (badges non actionnables). */
  tapToggle?: boolean;
}

export function Tip({ text, children, className, tapToggle }: Props) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ x: number; y: number; below: boolean } | null>(null);
  const anchor = useRef<HTMLSpanElement>(null);
  const bubble = useRef<HTMLDivElement>(null);
  const press = useRef<number | null>(null);
  const hide = useRef<number | null>(null);

  const clear = (): void => {
    if (press.current !== null) window.clearTimeout(press.current);
    press.current = null;
  };
  const show = (autoHide = false): void => {
    setOpen(true);
    if (hide.current !== null) window.clearTimeout(hide.current);
    if (autoHide) hide.current = window.setTimeout(() => setOpen(false), 3000);
  };
  useEffect(() => () => {
    clear();
    if (hide.current !== null) window.clearTimeout(hide.current);
  }, []);

  useLayoutEffect(() => {
    if (!open || !anchor.current) return;
    const r = anchor.current.getBoundingClientRect();
    const w = bubble.current?.offsetWidth ?? 240;
    const x = Math.min(Math.max(r.left + r.width / 2, w / 2 + 8), window.innerWidth - w / 2 - 8);
    const below = r.top < 90;
    setPos({ x, y: below ? r.bottom + 8 : r.top - 8, below });
  }, [open, text]);

  if (!text) return <>{children}</>;
  return (
    <span
      ref={anchor}
      className={className ? `tip ${className}` : 'tip'}
      onPointerEnter={(e) => e.pointerType === 'mouse' && show()}
      onPointerLeave={(e) => {
        if (e.pointerType === 'mouse') setOpen(false);
        clear();
      }}
      onPointerDown={(e) => {
        if (e.pointerType === 'mouse') return;
        clear();
        press.current = window.setTimeout(() => show(true), 420);
      }}
      onPointerUp={clear}
      onPointerCancel={clear}
      onPointerMove={(e) => e.pointerType !== 'mouse' && Math.abs(e.movementX) + Math.abs(e.movementY) > 6 && clear()}
      onFocus={() => show()}
      onBlur={() => setOpen(false)}
      onClick={() => tapToggle && (open ? setOpen(false) : show(true))}
      onContextMenu={(e) => e.preventDefault()}
    >
      {children}
      {open &&
        createPortal(
          <div
            ref={bubble}
            role="tooltip"
            className="tipbubble"
            style={{ left: pos?.x ?? -999, top: pos?.y ?? -999, transform: `translate(-50%, ${pos?.below ? '0' : '-100%'})` }}
          >
            {text}
          </div>,
          document.body,
        )}
    </span>
  );
}
