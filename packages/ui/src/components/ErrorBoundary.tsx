import { Component, type ErrorInfo, type ReactNode } from "react";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, error: null };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error("[ErrorBoundary] Caught error:", error, errorInfo);
  }

  render(): ReactNode {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }
      return (
        <div className="error-boundary" role="alert">
          <p className="error-boundary__message">
            Something went wrong. Please refresh the page or{" "}
            <a href="/contact/?intent=support">contact support</a>
            {" if the problem persists."}
          </p>
          <details className="error-boundary__details">
            <summary>Technical details</summary>
            <pre className="error-boundary__stack">
              {this.state.error?.stack ?? this.state.error?.message ?? "Unknown error"}
            </pre>
          </details>
        </div>
      );
    }
    return this.props.children;
  }
}