import { Component, type ReactNode } from 'react';
import { Card, Button } from '@heroui/react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: { componentStack: string }) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: undefined });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="min-h-screen bg-background flex items-center justify-center p-8">
          <Card variant="default" className="max-w-md border border-danger">
            <Card.Header>
              <Card.Title className="text-danger text-xl">Something went wrong</Card.Title>
            </Card.Header>
            <Card.Content className="space-y-4">
              <p className="text-muted">
                {this.state.error?.message || 'An unexpected error occurred'}
              </p>
              <Button 
                variant="primary" 
                onPress={this.handleReset}
                className="w-full"
              >
                Reload Page
              </Button>
            </Card.Content>
          </Card>
        </div>
      );
    }

    return this.props.children;
  }
}
