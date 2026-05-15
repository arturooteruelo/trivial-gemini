import React, { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, info: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, info) {
    this.setState({ info });
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{ color: 'white', padding: '2rem', background: '#450a0a', zIndex: 9999, position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, textAlign: 'left', overflow: 'auto' }}>
          <h1 style={{ color: '#fca5a5' }}>App Crashed!</h1>
          <pre style={{ color: '#fecaca', whiteSpace: 'pre-wrap', fontFamily: 'monospace' }}>{this.state.error?.toString()}</pre>
          <pre style={{ color: '#fecaca', whiteSpace: 'pre-wrap', fontFamily: 'monospace', opacity: 0.8 }}>{this.state.info?.componentStack}</pre>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
)
