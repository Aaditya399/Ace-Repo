import React from 'react';

interface WebGLErrorBoundaryProps {
  children: React.ReactNode;
  fallback: (errorReason: string) => React.ReactNode;
}

interface WebGLErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

/**
 * Catches WebGL / React Three Fiber initialization errors and cleanly switches
 * to the plain HTML version so the visitor is never left with a blank canvas.
 */
export class WebGLErrorBoundary extends React.Component<
  WebGLErrorBoundaryProps,
  WebGLErrorBoundaryState
> {
  constructor(props: WebGLErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): WebGLErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || '3D graphics could not start on this device.',
    };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback(this.state.errorMessage);
    }
    return this.props.children;
  }
}

export default WebGLErrorBoundary;
