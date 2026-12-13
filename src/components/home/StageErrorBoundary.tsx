import React from "react";

type Props = {
  children: React.ReactNode;
  onError: () => void;
};

type State = { hasError: boolean };

/**
 * If the 3D view crashes, render nothing.
 * The painted cabin behind it stays up. No red box, no grey fill.
 */
export class StageErrorBoundary extends React.Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(): void {
    this.props.onError();
  }

  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}
