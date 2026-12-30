import './webAppInstall'
import React, { lazy, Suspense, type ComponentType } from 'react'
import ReactDOM from 'react-dom/client'
import { ErrorBoundary } from './ErrorBoundary'
import { StudioLoader } from './components/StudioLoader'
import './index.css'

function isDynamicImportError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error ?? '')
  return /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module/i.test(message)
}

function lazyWithRetry<T extends ComponentType<any>>(factory: () => Promise<{ default: T }>, retries = 2) {
  return lazy(async () => {
    let lastError: unknown
    for (let attempt = 0; attempt <= retries; attempt += 1) {
      try {
        return await factory()
      } catch (error) {
        lastError = error
        if (!isDynamicImportError(error) || attempt === retries) throw error
        await new Promise(resolve => window.setTimeout(resolve, 250 * (attempt + 1)))
      }
    }
    throw lastError
  })
}

const App = lazyWithRetry(() => import('./App'))
const PublishedViewer = lazyWithRetry(() => import('./PublishedViewer').then(module => ({ default: module.PublishedViewer })))

const previewSlug = new URLSearchParams(window.location.search).get('preview')?.trim()

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <Suspense fallback={<StudioLoader />}>
        {previewSlug ? <PublishedViewer slug={previewSlug} /> : <App />}
      </Suspense>
    </ErrorBoundary>
  </React.StrictMode>,
)
