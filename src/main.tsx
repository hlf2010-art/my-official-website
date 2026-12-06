import { createRoot } from 'react-dom/client'
import './fonts.css'
import './index.css'
import App from './App.tsx'
import { LangProvider } from './i18n'
import AppErrorBoundary, { reloadOnceForNewBuild } from './components/AppErrorBoundary'

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <LangProvider>
      <App />
    </LangProvider>
  </AppErrorBoundary>
)

/* Vite reports a failed preload of a lazy chunk's dependencies here before
   the import itself rejects; reload once to pick up the current build. */
window.addEventListener('vite:preloadError', (event) => {
  if (reloadOnceForNewBuild()) event.preventDefault()
})

function loadCjkFonts() {
  void import('./fonts-cjk.css')
}
function onFirstInput() {
  loadCjkFonts()
  window.removeEventListener('scroll', onFirstInput)
  window.removeEventListener('pointerdown', onFirstInput)
  window.removeEventListener('keydown', onFirstInput)
}
window.addEventListener('scroll', onFirstInput, { passive: true })
window.addEventListener('pointerdown', onFirstInput)
window.addEventListener('keydown', onFirstInput)

