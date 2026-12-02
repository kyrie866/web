import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { initTheme } from './theme'
import '@fontsource/barlow-condensed/500.css'
import '@fontsource/barlow-condensed/600.css'
import '@fontsource/barlow-condensed/700.css'
import '@fontsource/noto-sans-sc/900.css'
import '@fontsource/anton/400.css'
import './index.css'
import App from './App'
import ErrorBoundary from './ErrorBoundary'

// 防点击劫持：不允许别的网站把本站嵌进 iframe
if (window.top !== window.self) {
  try {
    window.top!.location.href = window.location.href
  } catch {
    document.documentElement.style.display = 'none'
  }
}
initTheme()
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
)
