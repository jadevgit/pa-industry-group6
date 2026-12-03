import { Component } from "react";

// If a page ever crashes, show a friendly message instead of a blank screen.
// It resets itself when you go to another page (resetKey changes).
class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error("[Soul Space] page error:", error, info?.componentStack);
  }

  componentDidUpdate(prev) {
    if (prev.resetKey !== this.props.resetKey && this.state.error) {
      this.setState({ error: null });
    }
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="card members-only" role="alert">
        <div className="members-only-icon" aria-hidden="true">🙈</div>
        <h3>Something went wrong</h3>
        <p>Sorry about that. Tap below to try again.</p>
        <button type="button" className="wide-btn" onClick={() => this.setState({ error: null })}>Try again</button>
      </div>
    );
  }
}

export default ErrorBoundary;
