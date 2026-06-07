import React from "react";

type ErrorBoundaryState = { hasError: boolean; error?: Error };

export class ErrorBoundary extends React.Component<React.PropsWithChildren, ErrorBoundaryState> {
  constructor(props: React.PropsWithChildren) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    // Surface error details to the console for debugging
    console.error("App crashed with error:", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-svh grid place-items-center bg-background text-foreground p-6">
          <div className="max-w-md text-center space-y-3">
            <h1 className="text-2xl font-semibold">Something went wrong</h1>
            <p className="text-muted-foreground">
              An unexpected error occurred while rendering this page. Please refresh. If it persists, contact support.
            </p>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
