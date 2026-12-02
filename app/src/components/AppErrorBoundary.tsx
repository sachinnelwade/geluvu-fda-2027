import { Component, type ReactNode } from "react";
export class AppErrorBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed)
      return (
        <div className="app-recovery" role="alert">
          <p className="eyebrow">GELUVU</p>
          <h1>This view could not open.</h1>
          <p>
            Your saved progress is still in browser storage. Reload the study
            space to try again.
          </p>
          <button className="primary-button" onClick={() => location.reload()}>
            Reload Geluvu
          </button>
        </div>
      );
    return this.props.children;
  }
}
