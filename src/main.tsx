import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Highlight scrollbar thumb subtly while actively scrolling on fine-pointer devices
if (typeof window !== 'undefined') {
  let scrollIdleTimer: number | undefined;
  const rootEl = document.documentElement;

  window.addEventListener(
    'scroll',
    () => {
      if (!rootEl.classList.contains('is-scrolling')) {
        rootEl.classList.add('is-scrolling');
      }
      if (scrollIdleTimer !== undefined) {
        window.clearTimeout(scrollIdleTimer);
      }
      scrollIdleTimer = window.setTimeout(() => {
        rootEl.classList.remove('is-scrolling');
      }, 650);
    },
    {passive: true, capture: true},
  );
}

createRoot(document.getElementById('root')!).render(<App />);
