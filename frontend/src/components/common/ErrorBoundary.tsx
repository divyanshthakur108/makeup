import { Component, type ErrorInfo, type ReactNode } from 'react';

export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(error, info);
  }
  render() {
    if (this.state.error)
      return (
        <div className="grid min-h-screen place-items-center p-8 text-center">
          <div>
            <h1 className="text-4xl text-charcoal">Something went wrong</h1>
            <button className="mt-6 underline" onClick={() => location.reload()}>Reload page</button>
          </div>
        </div>
      );
    return this.props.children;
  }
}
