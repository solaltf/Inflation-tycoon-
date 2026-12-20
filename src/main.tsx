import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './styles.css';

const el = document.getElementById('root');
if (el) {
  const root = createRoot(el);
  const q = new URLSearchParams(window.location.search);
  if (import.meta.env.DEV && q.has('preview')) {
    // Aperçu de QA des écrans de fin (développement uniquement).
    void import('./dev/preview').then(({ Preview }) =>
      root.render(<Preview kind={q.get('preview') ?? 'rebirth'} level={(q.get('level') ?? 'us') as never} />),
    );
  } else {
    root.render(
      <StrictMode>
        <App />
      </StrictMode>,
    );
  }
}
