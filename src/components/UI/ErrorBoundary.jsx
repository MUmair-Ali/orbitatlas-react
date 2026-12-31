import { Component } from 'react';
import { IconArrowLeft } from './AtlasIcons';

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  handleReload = () => {
    this.setState({ hasError: false });
    window.location.assign('/');
  };

  render() {
    if (this.state.hasError) {
      return (
        <section className="error-page" role="alert">
          <div className="container error-inner">
            <p className="error-code mono">RECOVERY MODE</p>
            <h1 className="error-title">
              Something drifted <em>off orbit</em>.
            </h1>
            <p className="error-detail">
              An unexpected error interrupted this view. Return to the main
              atlas to resume exploring.
            </p>
            <div className="error-actions">
              <button
                type="button"
                className="btn-primary"
                onClick={this.handleReload}
              >
                <IconArrowLeft size={16} />
                <span>Return to Orbit Overview</span>
              </button>
            </div>
          </div>
        </section>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
