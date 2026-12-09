import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Button } from '@/components/ui';
import { SCHOOL_NAME } from '@/utils/constants';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Unexpected error' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('UI ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-bg-app px-4 text-center">
          <div className="max-w-md rounded-2xl border border-border-soft bg-surface p-8 shadow-md">
            <h1 className="font-heading text-xl font-bold text-primary-900">
              {SCHOOL_NAME}
            </h1>
            <p className="mt-2 text-base font-semibold text-danger-600">
              Something went wrong
            </p>
            <p className="mt-1 text-sm text-text-muted">{this.state.message}</p>
            <Button
              className="mt-5"
              onClick={() => window.location.reload()}
            >
              Reload Application
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
