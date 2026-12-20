import type { Toast } from '../game/useGame';

export function Toasts({ toasts }: { toasts: Toast[] }) {
  return (
    <div className="toasts" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast ${t.kind}`}>
          {t.kind === 'card' ? '🃏 ' : t.kind === 'error' ? '🚫 ' : '📰 '}
          {t.text}
        </div>
      ))}
    </div>
  );
}
