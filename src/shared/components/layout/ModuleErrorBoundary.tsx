/* ============================================================================
   DungeonMaster — ModuleErrorBoundary (Passo 05/50)
   Error Boundary dedicado que captura falhas isoladas de um módulo de aba
   sem derrubar o restante da aplicação. Exibe um estado de erro elegante
   com opção de recarregar o módulo.
   ============================================================================ */

import { Component, ErrorInfo, ReactNode } from 'react';

interface ModuleErrorBoundaryProps {
  children: ReactNode;
  moduleName: string;
  onReset?: () => void;
}

interface ModuleErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export class ModuleErrorBoundary extends Component<
  ModuleErrorBoundaryProps,
  ModuleErrorBoundaryState
> {
  constructor(props: ModuleErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  static getDerivedStateFromError(error: Error): ModuleErrorBoundaryState {
    return {
      hasError: true,
      error,
      errorInfo: null,
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    this.setState({ errorInfo });
    console.error(
      `[ModuleErrorBoundary] Erro no módulo "${this.props.moduleName}":`,
      error,
      errorInfo
    );
  }

  resetError = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
    });
    this.props.onReset?.();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="dm-bg-elevated dm-border-crimson dm-shadow-lg flex min-h-[300px] flex-col items-center justify-center rounded-lg border p-6">
          <div className="dm-bg-crimson/10 dm-text-crimson mb-4 flex h-12 w-12 items-center justify-center rounded-full">
            ⚠️
          </div>
          <h3 className="dm-font-display dm-text-lg dm-text-primary mb-1">
            Erro no módulo "{this.props.moduleName}"
          </h3>
          <p className="dm-text-secondary dm-text-center mb-4 max-w-sm">
            {this.state.error?.message || 'Ocorreu um erro inesperado.'}
          </p>
          <div className="flex gap-3">
            <button
              onClick={this.resetError}
              className="dm-text-sm dm-font-ui dm-text-primary hover:dm-accent-gold dm-border-subtle rounded-md border px-3 py-1.5 transition-colors"
            >
              Tentar novamente
            </button>
            {this.props.onReset && (
              <button
                onClick={this.props.onReset}
                className="dm-text-sm dm-font-ui dm-text-muted hover:dm-text-primary dm-border-subtle rounded-md border px-3 py-1.5 transition-colors"
              >
                Recarregar módulo
              </button>
            )}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

/* ============================================================================
   withModuleErrorBoundary — HOC para encapsular views de aba.
   ============================================================================ */

import React from 'react';

export function withModuleErrorBoundary<P extends Record<string, unknown>>(
  Component: React.ComponentType<P>,
  moduleName: string
) {
  return function WithModuleErrorBoundary(props: P) {
    return (
      <ModuleErrorBoundary moduleName={moduleName}>
        <Component {...props} />
      </ModuleErrorBoundary>
    );
  };
}
