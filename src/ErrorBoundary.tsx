import { Component, type ErrorInfo, type ReactNode } from 'react'

type Props = { children: ReactNode }
type State = { hasError: boolean; message: string }

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'An unexpected error occurred.' }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary caught error:', error, info)
  }

  render() {
    if (this.state.hasError) {
      const isModuleFetch = /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module/i.test(this.state.message)
      return (
        <div className="flex min-h-dvh items-center justify-center bg-shell p-6 text-ink">
          <div className="max-w-md rounded-2xl border border-line bg-panel p-6">
            <h1 className="text-lg font-bold text-white">
              {isModuleFetch ? 'Workspace update ready' : 'Something went wrong'}
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-muted">
              {isModuleFetch
                ? 'A workspace module could not finish loading after a recent update or connection interruption. Reload to fetch the latest version.'
                : this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 inline-flex h-9 items-center rounded-lg bg-white px-4 text-xs font-semibold text-black hover:bg-white/90"
            >
              Reload workspace
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
