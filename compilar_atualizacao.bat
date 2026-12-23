@echo off
:: ============================================================================
:: DungeonMaster — Compilar Atualização (Passo 51/50)
:: Compila todo o repositório do zero e dispara a instalação atualizada
/// sobreposta sem apagar os dados do usuário.
:: ============================================================================

setlocal enabledelayedexpansion

:: Configurações
set ROOT_DIR=%~dp0
set INSTALLER_NAME=DungeonMaster_1.0.0_x64-setup.exe
set EXE_NAME=dungeonmaster.exe

:: Cores de terminal (apenas para exibição)
:: Nenhuma cor especial no .bat puro; usamos prefixos de texto

echo.
echo ============================================================================
echo  DungeonMaster — Compilar Atualização v1.0.0 (Passo 51/50)
echo  Compilacao completa do zero + instalacao sobreposta (Zero-Data-Loss)
echo ============================================================================
echo.

:: --------------------------------------------------------------------------
:: 1. Verificar se estamos na raiz do repositorio
:: --------------------------------------------------------------------------
if not exist "%ROOT_DIR%package.json" (
    echo [ERRO] Este script deve ser executado da raiz do repositorio DungeonMaster.
    echo        Arquivo package.json nao encontrado em: %ROOT_DIR%
    exit /b 1
)
echo [OK] Diretorio raiz do repositorio confirmado: %ROOT_DIR%

:: --------------------------------------------------------------------------
:: 2. Encerramento preventivo do dungeonmaster.exe (evitar file lock)
:: --------------------------------------------------------------------------
echo.
echo [1/7] Verificando se o DungeonMaster esta em execução...
tasklist /FI "IMAGENAME eq %EXE_NAME%" 2>nul | findstr /i "%EXE_NAME%" >nul
if %errorlevel% equ 0 (
    echo [AVISO] O DungeonMaster esta em execucao. Encerrando graciosamente...
    taskkill /IM %EXE_NAME% /F
    if %errorlevel% neq 0 (
        echo [ERRO] Nao foi possivel encerrar o %EXE_NAME%. Feche manualmente e rode novamente.
        exit /b 1
    )
    echo [OK] Processo %EXE_NAME% encerrado.
) else (
    echo [OK] O DungeonMaster nao esta em execucao.
)

:: --------------------------------------------------------------------------
:: 3. Sincronizacao do icone raiz (./icon.ico -> src-tauri/icons/ e public/)
:: --------------------------------------------------------------------------
echo.
echo [2/7] Sincronizando icone raiz (./icon.ico -> todos os alvos)...
node "%ROOT_DIR%scripts\sync-root-icon.mjs"
if %errorlevel% neq 0 (
    echo [ERRO] Falha na sincronizacao do icone raiz.
    exit /b %errorlevel%
)
echo [OK] Icone raiz sincronizado com sucesso.

:: --------------------------------------------------------------------------
:: 4. Instalacao/verificacao de dependencias
:: --------------------------------------------------------------------------
echo.
echo [3/7] Verificando dependencias (npm install)...
if not exist "%ROOT_DIR%node_modules" (
    echo [INFO] node_modules nao encontrado. Instalando dependencias...
    npm install --no-audit --no-fund
    if %errorlevel% neq 0 (
        echo [ERRO] Falha no npm install.
        exit /b %errorlevel%
    )
    echo [OK] Dependencias instaladas.
) else (
    echo [OK] node_modules ja existe. Pulando npm install.
)

:: --------------------------------------------------------------------------
:: 5. Compilacao do Live Client (navegador dos jogadores)
:: --------------------------------------------------------------------------
echo.
echo [4/7] Compilando bundle web do Live Client (dist-live/)...
npm run build:live
if %errorlevel% neq 0 (
    echo [ERRO] Falha na compilacao do Live Client.
    exit /b %errorlevel%
)
echo [OK] Live Client compilado com sucesso.

:: --------------------------------------------------------------------------
:: 6. Compilacao do Frontend Desktop
:: --------------------------------------------------------------------------
echo.
echo [5/7] Compilando frontend desktop (dist/)...
npm run build:desktop
if %errorlevel% neq 0 (
    echo [ERRO] Falha na compilacao do frontend desktop.
    exit /b %errorlevel%
)
echo [OK] Frontend desktop compilado com sucesso.

:: --------------------------------------------------------------------------
:: 7. Compilacao Release Rust e empacotamento NSIS .exe
:: --------------------------------------------------------------------------
echo.
echo [6/7] Compilando Release Rust e empacotando NSIS .exe...
echo       (utilizando otimizacoes LTO do Passo 49)
npx tauri build --bundles nsis
if %errorlevel% neq 0 (
    echo [ERRO] Falha na compilacao Rust ou empacotamento NSIS.
    echo       Certifique-se de que o cargo/rustc estejam instalados.
    exit /b %errorlevel%
)
echo [OK] Executavel .exe compilado e empacotado com sucesso.

:: --------------------------------------------------------------------------
:: 8. Localizacao dinamica do instalador .exe gerado
:: --------------------------------------------------------------------------
echo.
echo [7/7] Localizando instalador .exe gerado...
set INSTALLER_PATH=

:: Procura nos locais padroes do Tauri
for %%f in ("%ROOT_DIR%src-tauri\target\release\bundle\nsis\*setup.exe") do (
    set INSTALLER_PATH=%%f
)

if "!INSTALLER_PATH!"=="" (
    echo [ERRO] Instalador .exe nao encontrado apos a compilacao.
    echo        Verifique se o cargo/rustc estao instalados e funcionando.
    exit /b 1
)

echo [OK] Instalador encontrado: !INSTALLER_PATH!

:: Exibir tamanho do instalador
for %%f in ("!INSTALLER_PATH!") do set INSTALLER_SIZE=%%~zf
set /a INSTALLER_MB=!INSTALLER_SIZE! / 1048576
echo [INFO] Tamanho do instalador: !INSTALLER_MB! MB

:: --------------------------------------------------------------------------
:: 9. Instalacao sobreposta (Zero-Data-Loss)
:: --------------------------------------------------------------------------
echo.
echo ============================================================================
echo  INSTALACAO SOBREPOSTA (Zero-Data-Loss)
echo  O instalador preservara 100% intacta a pasta:
echo     %LOCALAPPDATA%\DungeonMaster\Data
echo ============================================================================
echo.
echo [CONFIRMACAO] Deseja executar a instalacao agora? (S/N)
set /p RESP=>

if /i "!RESP!"=="S" (
    echo [INFO] Executando instalacao sobreposta silenciosa...
    start /wait "" "!INSTALLER_PATH!" /S
    if %errorlevel% neq 0 (
        echo [AVISO] O instalador finalizou com codigo de erro %errorlevel%.
        echo          Isso pode ser esperado em atualizacoes silenciosas.
    ) else (
        echo [OK] Instalacao concluida com sucesso.
    )

    echo.
    echo [CONFIRMACAO] Deseja abrir o DungeonMaster agora? (S/N)
    set /p RESP2=>
    if /i "!RESP2!"=="S" (
        echo [INFO] Abrindo DungeonMaster atualizado...
        start "" "%ROOT_DIR%src-tauri\target\release\%EXE_NAME%"
        if exist "%LOCALAPPDATA%\Programs\DungeonMaster\%EXE_NAME%" (
            start "" "%LOCALAPPDATA%\Programs\DungeonMaster\%EXE_NAME%"
        )
    )
) else (
    echo [INFO] Instalacao cancelada pelo usuario.
    echo        O instalador esta disponivel em: !INSTALLER_PATH!
)

echo.
echo ============================================================================
echo  Processo concluido!
echo ============================================================================
echo.
endlocal
exit /b 0
