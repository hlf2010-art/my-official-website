import { createRoot } from 'react-dom/client'
import './fonts.css'
import './index.css'
import App from './App.tsx'
import { LangProvider } from './i18n'

createRoot(document.getElementById('root')!).render(
  <LangProvider>
    <App />
  </LangProvider>
)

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

