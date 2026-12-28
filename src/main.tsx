import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import { ErrorBoundary } from './ErrorBoundary'
import { PublishedViewer } from './PublishedViewer'
import './index.css'

const previewSlug = new URLSearchParams(window.location.search).get('preview')?.trim()

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      {previewSlug ? <PublishedViewer slug={previewSlug} /> : <App />}
    </ErrorBoundary>
  </React.StrictMode>,
)
