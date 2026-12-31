import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/index.css'
import App from './app/App.tsx'
import { ErrorBoundary } from './components/ErrorBoundary.tsx'
import { initServiceWorkerUpdates } from './utils/swUpdate.ts'

initServiceWorkerUpdates()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
)