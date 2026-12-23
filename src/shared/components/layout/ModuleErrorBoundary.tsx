/* ============================================================================
   DungeonMaster — ModuleErrorBoundary (Passo 05/50 + 45/50)
   Error Boundary dedicado que captura falhas isoladas de um módulo de aba
   sem derrubar o restante da aplicação. Exibe um estado de erro elegante
   com opção de recarregar o módulo, detalhes técnicos colapsáveis e cópia
   de relatório de erro em Markdown.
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
  showDetails: boolean;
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
      showDetails: false,
    };
  }

  static getDerivedStateFromError(error: Error): ModuleErrorBoundaryState {
    return {
      hasError: true,
      error,
      errorInfo: null,
      showDetails: false,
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
      showDetails: false,
    });
    this.props.onReset?.();
  };

  toggleDetails = () => {
    this.setState((prev) => ({ showDetails: !prev.showDetails }));
  };

  copyErrorReport = () => {
    const { error, errorInfo } = this.state;
    const report = this.buildErrorReport(error, errorInfo);
    navigator.clipboard.writeText(report).then(() => {
      // Sucesso silencioso; o usuário já vê que copiou via contexto
    });
  };

  private buildErrorReport(error: Error | null, errorInfo: ErrorInfo | null): string {
    const lines: string[] = [];
    lines.push('# Relatório de Erro — DungeonMaster');
    lines.push('');
    lines.push(`- **Módulo:** ${this.props.moduleName}`);
    lines.push(`- **Versão:** ${import.meta.env.VITE_APP_VERSION ?? '0.1.0'}`);
    lines.push(`- **Data:** ${new Date().toISOString()}`);
    lines.push('');
    lines.push('## Erro');
    lines.push('');
    if (error) {
      lines.push('```');
      lines.push(`${error.name}: ${error.message}`);
      lines.push('');
      lines.push(error.stack ?? 'Sem stack trace disponível.');
      lines.push('```');
    }
    if (errorInfo) {
      lines.push('');
      lines.push('## Componente');
      lines.push('');
      lines.push('```');
      lines.push(errorInfo.componentStack ?? 'Sem informações de componente.');
      lines.push('```');
    }
    return lines.join('\n');
  }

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

          <div className="mb-4 flex gap-3">
            <button
              onClick={this.resetError}
              className="dm-text-sm dm-font-ui dm-text-primary hover:dm-accent-gold dm-border-subtle rounded-md border px-3 py-1.5 transition-colors"
            >
              Tentar novamente
            </button>
            {this.props.onReset && (
              <button
                onClick={this.props.onReset}
                className="dm-text-sm dm-font-ui dm-text-primary hover:dm-accent-gold dm-border-subtle rounded-md border px-3 py-1.5 transition-colors"
              >
                Recarregar módulo
              </button>
            )}
            <button
              onClick={this.copyErrorReport}
              className="dm-text-sm dm-font-ui dm-text-muted hover:dm-text-primary dm-border-subtle rounded-md border px-3 py-1.5 transition-colors"
            >
              Copiar relatório
            </button>
          </div>

          <button
            onClick={this.toggleDetails}
            className="dm-text-xs dm-font-mono dm-text-muted hover:dm-text-primary underline underline-offset-2"
          >
            {this.state.showDetails ? 'Ocultar detalhes' : 'Mostrar detalhes técnicos'}
          </button>

          {this.state.showDetails && (
            <div className="mt-4 w-full max-w-2xl overflow-auto rounded-md border border-[#2a2a3a] bg-[#1a1a1a] p-3">
              <div className="dm-text-[10px] dm-font-mono dm-text-crimson mb-1">Stack Trace:</div>
              <pre className="dm-text-[10px] dm-font-mono dm-text-secondary overflow-auto">
                {this.state.error?.stack ?? 'Sem stack trace disponível.'}
              </pre>
              {this.state.errorInfo && (
                <div className="mt-2">
                  <div className="dm-text-[10px] dm-font-mono dm-text-crimson mb-1">
                    Componente:
                  </div>
                  <pre className="dm-text-[10px] dm-font-mono dm-text-secondary overflow-auto">
                    {this.state.errorInfo.componentStack ?? ''}
                  </pre>
                </div>
              )}
            </div>
          )}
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
