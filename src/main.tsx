import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import 'lenis/dist/lenis.css'
import './index.css'
import App from './App.tsx'
import { greet } from './easterEggs'
import { dismissBoot } from './boot'

greet()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Two frames: React has committed and the browser has painted the hero.
requestAnimationFrame(() => requestAnimationFrame(dismissBoot))
