import './webAppInstall'
import React, { lazy, Suspense } from 'react'
import ReactDOM from 'react-dom/client'
import { ErrorBoundary } from './ErrorBoundary'
import { StudioLoader } from './components/StudioLoader'
import './index.css'

const App = lazy(() => import('./App'))
const PublishedViewer = lazy(() => import('./PublishedViewer').then(module => ({ default: module.PublishedViewer })))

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
