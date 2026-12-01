import { createRoot } from 'react-dom/client'
import './fonts.css'
import './fonts-sans-subset.css'
import './index.css'
import App from './App.tsx'
import { LangProvider } from './i18n'

createRoot(document.getElementById('root')!).render(
  <LangProvider>
    <App />
  </LangProvider>
)

/* Full Noto Sans SC coverage (for characters outside the subset, e.g. chat
 * replies or the few traditional characters in one demo) loads well after
 * the page has painted: ~200 @font-face rules would otherwise make the
 * render-blocking stylesheet 13x larger, and an early load competes with the
 * first screen's fonts. Until it arrives those rare characters use the
 * system CJK face, then swap. */
const loadFullCjk = () => void import('./fonts-sans-full.css');
const scheduleFullCjk = () => window.setTimeout(loadFullCjk, 3000);
if (document.readyState === 'complete') scheduleFullCjk();
else window.addEventListener('load', scheduleFullCjk, { once: true });
