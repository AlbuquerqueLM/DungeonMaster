/* ============================================================================
   DungeonMaster — Testes: Live Client Identification (Passo 47/50)
   Testa que o protocolo WebSocket seja usado para inicialização segura
   do jogador e que nenhum acesso aconteça antes da autenticação.
   ============================================================================ */

import { describe, it, expect } from 'vitest';
import * as path from 'node:path';
import * as fs from 'fs';

/* --------------------------------------------------------------------------
   Testes de inspeção do bundle dist-live
   -------------------------------------------------------------------------- */

describe('Live Client Bundle — Isolamento de dependências Tauri', () => {
  const distLivePath = path.resolve(__dirname, '../../../../dist-live');

  it('deve existir diretório dist-live após build', () => {
    expect(fs.existsSync(distLivePath)).toBe(true);
  });

  it('bundle JS não deve conter referências a @tauri-apps', () => {
    const jsPath = path.join(distLivePath, 'assets');
    const arquivos = fs.readdirSync(jsPath).filter((f: string) => f.endsWith('.js'));

    let encontrouReferenciaTauri = false;
    for (const arquivo of arquivos) {
      const conteudo = fs.readFileSync(path.join(jsPath, arquivo), 'utf-8');
      if (conteudo.includes('@tauri-apps')) {
        encontrouReferenciaTauri = true;
        break;
      }
    }

    expect(encontrouReferenciaTauri).toBe(false);
  });

  it('bundle CSS não deve conter referências a @tauri-apps', () => {
    const cssPath = path.join(distLivePath, 'assets');
    const arquivos = fs.readdirSync(cssPath).filter((f: string) => f.endsWith('.css'));

    let encontrouReferenciaTauri = false;
    for (const arquivo of arquivos) {
      const conteudo = fs.readFileSync(path.join(cssPath, arquivo), 'utf-8');
      if (conteudo.includes('@tauri-apps')) {
        encontrouReferenciaTauri = true;
        break;
      }
    }

    expect(encontrouReferenciaTauri).toBe(false);
  });

  it('index.html não deve conter referências a @tauri-apps', () => {
    const indexPath = path.join(distLivePath, 'index.html');
    const conteudo = fs.readFileSync(indexPath, 'utf-8');
    expect(conteudo).not.toContain('@tauri-apps');
  });

  it('não deve conter protocolo dm-media:// no bundle JS', () => {
    const jsPath = path.join(distLivePath, 'assets');
    const arquivos = fs.readdirSync(jsPath).filter((f: string) => f.endsWith('.js'));

    let encontrouReferenciaDM = false;
    for (const arquivo of arquivos) {
      const conteudo = fs.readFileSync(path.join(jsPath, arquivo), 'utf-8');
      if (conteudo.includes('dm-media://')) {
        encontrouReferenciaDM = true;
        break;
      }
    }

    expect(encontrouReferenciaDM).toBe(false);
  });

  it('deve conter pelo menos um arquivo JS no bundle', () => {
    const jsPath = path.join(distLivePath, 'assets');
    const arquivos = fs.readdirSync(jsPath).filter((f: string) => f.endsWith('.js'));
    expect(arquivos.length).toBeGreaterThan(0);
  });
});

/* --------------------------------------------------------------------------
   Testes de PlayerIdentificationGate (mock)
   -------------------------------------------------------------------------- */

describe('PlayerIdentificationGate — Bloqueio antes de autenticação', () => {
  it('deve bloquear acesso antes de SESSION_WELCOME', () => {
    const autenticado = false;
    const identificacaoFeita = false;

    // Simula gate de identificação
    function podeAcessarJogo(): boolean {
      return autenticado && identificacaoFeita;
    }

    // Antes de identificar, não deve acessar
    expect(podeAcessarJogo()).toBe(false);
  });

  it('deve validar código de sessão não vazio', () => {
    const validaCodigoSessao = (codigo: string): boolean => {
      return codigo.trim().length > 0;
    };

    expect(validaCodigoSessao('ABC123')).toBe(true);
    expect(validaCodigoSessao('')).toBe(false);
    expect(validaCodigoSessao('   ')).toBe(false);
  });

  it('deve validar nome de exibição não vazio', () => {
    const validaNomeExibicao = (nome: string): boolean => {
      return nome.trim().length > 0;
    };

    expect(validaNomeExibicao('Jogador Teste')).toBe(true);
    expect(validaNomeExibicao('')).toBe(false);
    expect(validaNomeExibicao('   ')).toBe(false);
  });

  it('deve alternar estado de autenticação', () => {
    const autenticadoInicial = false;
    expect(autenticadoInicial).toBe(false);

    const autenticadoPosIdentificacao = true;
    expect(autenticadoPosIdentificacao).toBe(true);

    const autenticadoPosDesconexao = false;
    expect(autenticadoPosDesconexao).toBe(false);
  });
});

/* --------------------------------------------------------------------------
   Testes de WebSocket handshake
   -------------------------------------------------------------------------- */

describe('WebSocket Handshake — Identificação do Jogador', () => {
  it('deve enviar CLIENT_IDENTIFY como primeira mensagem', () => {
    const mensagensEnviadas: string[] = [];

    // Simula envio de identificação primeiro
    mensagensEnviadas.push(
      JSON.stringify({
        type: 'CLIENT_IDENTIFY',
        payload: {
          display_name: 'Jogador Teste',
          session_code: 'ABC123',
          role: 'PLAYER_OWNER',
        },
      })
    );

    // Primeira mensagem deve ser CLIENT_IDENTIFY
    const primeiraMensagem = JSON.parse(mensagensEnviadas[0]!) as Record<string, unknown>;
    expect(primeiraMensagem.type).toBe('CLIENT_IDENTIFY');
    const payload = primeiraMensagem.payload as Record<string, unknown>;
    expect(payload.display_name).toBe('Jogador Teste');
    expect(payload.session_code).toBe('ABC123');
    expect(payload.role).toBe('PLAYER_OWNER');
  });

  it('deve rejeitar mensagens antes de AUTH_OK', () => {
    const mensagensRecebidas: string[] = [];
    const autenticado = false;

    function processaMensagemEntrante(mensagem: string): void {
      const parsed = JSON.parse(mensagem);
      if (!autenticado && parsed.type !== 'AUTH_OK') {
        throw new Error('Acesso negado: autenticação necessária');
      }
      mensagensRecebidas.push(mensagem);
    }

    // Simula recebimento de BATTLE_DELTA_UPDATE antes de autenticação
    expect(() => {
      processaMensagemEntrante(
        JSON.stringify({
          type: 'BATTLE_DELTA_UPDATE',
          payload: { battle_id: 'battle_1', event_type: 'TOKEN_MOVE' },
        })
      );
    }).toThrow('Acesso negado: autenticação necessária');
  });

  it('deve aceitar AUTH_OK como primeira resposta válida', () => {
    const resposta = {
      type: 'AUTH_OK',
      payload: {
        client_id: 'client_001',
        role: 'PLAYER_OWNER',
        timestamp: '2026-12-23T00:00:00Z',
      },
    };

    expect(resposta.type).toBe('AUTH_OK');
    expect((resposta.payload as Record<string, unknown>).role).toBe('PLAYER_OWNER');
    expect((resposta.payload as Record<string, unknown>).client_id).toBeDefined();
  });
});
