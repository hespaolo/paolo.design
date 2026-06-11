import { Component, type ReactNode, type ErrorInfo } from 'react'
import ErrorFallback from '../../pages/ErrorFallback'

interface Props {
  children: ReactNode
  fallback?: ReactNode
}

interface State {
  hasError: boolean
  error?: Error
}

class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  componentDidCatch(_error: Error, _errorInfo: ErrorInfo) {
    // Error caught and handled
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback ?? <ErrorFallback />
    }

    return this.props.children
  }
}

export default ErrorBoundary
