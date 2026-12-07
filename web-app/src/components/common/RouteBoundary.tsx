import { Component, Suspense, type ErrorInfo, type ReactNode } from 'react'
import { AlertTriangle, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { DashboardSkeleton } from '@/components/ui/Skeleton'

interface RouteErrorBoundaryProps {
  children: ReactNode
}

interface RouteErrorBoundaryState {
  hasError: boolean
  message: string | null
}

/**
 * Catches lazy chunk loading failures or unexpected runtime render errors within a route outlet.
 */
export class RouteErrorBoundary extends Component<
  RouteErrorBoundaryProps,
  RouteErrorBoundaryState
> {
  constructor(props: RouteErrorBoundaryProps) {
    super(props)
    this.state = { hasError: false, message: null }
  }

  static getDerivedStateFromError(error: Error): RouteErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected rendering error occurred.',
    }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    if (import.meta.env.DEV) {
      console.error('RouteErrorBoundary caught error:', error, info)
    }
  }

  private handleReload = () => {
    this.setState({ hasError: false, message: null })
    window.location.reload()
  }

  render() {
    if (this.state.hasError) {
      return (
        <Card padding="lg" className="mx-auto my-8 max-w-lg text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#fdeaea] text-[#b71c1c] dark:bg-[#381d22] dark:text-[#f87171]">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-lg font-bold text-momora-purple-text dark:text-[#ede7ef]">
            Unable to display this page
          </h2>
          <p className="mt-1.5 text-sm text-momora-muted dark:text-[#b5acb9]">
            {this.state.message || 'Please reload the workspace to fetch the latest view.'}
          </p>
          <div className="mt-5 flex justify-center">
            <Button
              type="button"
              onClick={this.handleReload}
              leftIcon={<RefreshCw className="h-4 w-4" />}
            >
              Reload view
            </Button>
          </div>
        </Card>
      )
    }

    return this.props.children
  }
}

export function RouteSuspense({
  children,
  fallback,
}: {
  children: ReactNode
  fallback?: ReactNode
}) {
  return (
    <RouteErrorBoundary>
      <Suspense fallback={fallback ?? <DashboardSkeleton />}>{children}</Suspense>
    </RouteErrorBoundary>
  )
}
