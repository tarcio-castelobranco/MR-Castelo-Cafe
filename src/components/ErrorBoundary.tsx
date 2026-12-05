import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'Ocorreu um erro inesperado.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F8F4EC] text-[#2B1B14] flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-xl bg-white p-8 border border-[#493326]/15 shadow-sm text-center">
            <h2 className="font-display text-2xl font-semibold">Algo precisou ser recarregado</h2>
            <p className="mt-3 text-sm text-[#493326]">
              Não foi possível concluir a operação solicitada neste momento.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 rounded-lg bg-[#2B1B14] px-5 py-2.5 text-sm font-medium text-[#F8F4EC] hover:bg-[#493326]"
            >
              Recarregar página
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
