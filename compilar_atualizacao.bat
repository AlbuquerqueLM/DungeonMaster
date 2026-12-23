@echo off
:: ============================================================================
:: DungeonMaster — Compilar Atualização (Passo 51/50)
:: Compila todo o repositório do zero e gera o instalador .exe versionado
:: em "exe releases" com nome "Dungeon Master Intall X.X.X.exe".
:: Versao começa em 0.0.1 e incrementa a cada recompilação:
::   0.0.1 -> 0.0.2 -> ... -> 0.0.9 -> 0.1.0 -> 0.1.1 ...
:: ============================================================================

setlocal enabledelayedexpansion

:: --------------------------------------------------------------------------
:: Configuracoes de caminho
:: --------------------------------------------------------------------------
set ROOT_DIR=%~dp0
set RELEASES_DIR="C:\Users\pcpes\Desktop\Inutilidades Desktop\Programação\DungeonMaster\exe releases"
set VERSION_FILE=%RELEASES_DIR%\.version
set EXE_NAME=dungeonmaster.exe

:: Garantir que o diretorio de releases existe
if not exist %RELEASES_DIR% (
    mkdir %RELEASES_DIR%
    if %errorlevel% neq 0 (
        echo [ERRO] Nao foi possivel criar o diretorio de releases: %RELEASES_DIR%
        exit /b 1
    )
    echo [OK] Diretorio de releases criado: %RELEASES_DIR%
)

:: --------------------------------------------------------------------------
:: Ler versao atual ou iniciar em 0.0.1
:: --------------------------------------------------------------------------
if exist %VERSION_FILE% (
    set /p CURRENT_VERSION=<%VERSION_FILE%
) else (
    set CURRENT_VERSION=0.0.1
)

:: Validar e extrair componentes da versao (MAJOR.MINOR.PATCH)
for /f "tokens=1,2,3 delims=." %%a in ("!CURRENT_VERSION!") do (
    set V_MAJOR=%%a
    set V_MINOR=%%b
    set V_PATCH=%%c
)

:: Incrementar PATCH. Se PATCH > 9, zera PATCH e incrementa MINOR.
set /a V_PATCH=!V_PATCH! + 1
if !V_PATCH! gtr 9 (
    set V_PATCH=0
    set /a V_MINOR=!V_MINOR! + 1
)

set NEW_VERSION=!V_MAJOR!.!V_MINOR!.!V_PATCH!

:: Salvar a nova versao para a proxima execucao
echo !NEW_VERSION! > %VERSION_FILE%
if %errorlevel% neq 0 (
    echo [ERRO] Nao foi possivel salvar o arquivo de versao: %VERSION_FILE%
    exit /b 1
)

:: Nome do instalador versionado
set INSTALLER_NAME="Dungeon Master Intall !NEW_VERSION!.exe"
set FINAL_INSTALLER_PATH=%RELEASES_DIR%\!INSTALLER_NAME!

echo.
echo ============================================================================
echo  DungeonMaster — Compilar Atualização (Passo 51/50)
echo  Versao: !NEW_VERSION!
echo  Destino: !FINAL_INSTALLER_PATH!
echo ============================================================================
echo.

:: --------------------------------------------------------------------------
:: 1. Verificar se estamos na raiz do repositorio
:: --------------------------------------------------------------------------
echo [1/7] Verificando diretorio raiz do repositorio...
if not exist "%ROOT_DIR%package.json" (
    echo [ERRO] Este script deve ser executado da raiz do repositorio DungeonMaster.
    echo        Arquivo package.json nao encontrado em: %ROOT_DIR%
    exit /b 1
)
echo [OK] Diretorio raiz confirmado: %ROOT_DIR%

:: --------------------------------------------------------------------------
:: 2. Encerramento preventivo do dungeonmaster.exe (evitar file lock)
:: --------------------------------------------------------------------------
echo.
echo [2/7] Verificando se o DungeonMaster esta em execução...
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
echo [3/7] Sincronizando icone raiz (./icon.ico -> todos os alvos)...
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
echo [4/7] Verificando dependencias (npm install)...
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
echo [5/7] Compilando bundle web do Live Client (dist-live/)...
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
echo [6/7] Compilando frontend desktop (dist/)...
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
echo [7/7] Compilando Release Rust e empacotando NSIS .exe...
echo       (utilizando otimizacoes LTO do Passo 49)
npx tauri build --bundles nsis
if %errorlevel% neq 0 (
    echo [ERRO] Falha na compilacao Rust ou empacotamento NSIS.
    echo       Certifique-se de que o cargo/rustc estejam instalados.
    exit /b %errorlevel%
)
echo [OK] Executavel .exe compilado e empacotado com sucesso.

:: --------------------------------------------------------------------------
:: 8. Localizar o instalador .exe gerado pelo Tauri
:: --------------------------------------------------------------------------
echo.
echo [8/8] Localizando instalador .exe gerado pelo Tauri...
set TAURI_INSTALLER=

for %%f in ("%ROOT_DIR%src-tauri\target\release\bundle\nsis\*setup.exe") do (
    set TAURI_INSTALLER=%%f
)

if "!TAURI_INSTALLER!"=="" (
    echo [ERRO] Instalador .exe nao encontrado apos a compilacao NSIS.
    echo        Caminho esperado: %ROOT_DIR%src-tauri\target\release\bundle\nsis\*setup.exe
    echo        Verifique se o cargo/rustc estao instalados e funcionando.
    exit /b 1
)

echo [OK] Instalador Tauri encontrado: !TAURI_INSTALLER!

:: Exibir tamanho do instalador gerado
for %%f in ("!TAURI_INSTALLER!") do set INSTALLER_SIZE=%%~zf
set /a INSTALLER_MB=!INSTALLER_SIZE! / 1048576
echo [INFO] Tamanho do instalador gerado: !INSTALLER_MB! MB

:: --------------------------------------------------------------------------
:: 9. Copiar instalador para "exe releases" com nome versionado
:: --------------------------------------------------------------------------
echo.
echo [9/9] Copiando instalador para o diretorio de releases...
echo       Nome: !INSTALLER_NAME!
copy /Y "!TAURI_INSTALLER!" "!FINAL_INSTALLER_PATH!" >nul
if %errorlevel% neq 0 (
    echo [ERRO] Falha ao copiar o instalador para: !FINAL_INSTALLER_PATH!
    exit /b %errorlevel%
)
echo [OK] Instalador copiado com sucesso: !FINAL_INSTALLER_PATH!

for %%f in ("!FINAL_INSTALLER_PATH!") do set FINAL_SIZE=%%~zf
set /a FINAL_MB=!FINAL_SIZE! / 1048576
echo [INFO] Tamanho final: !FINAL_MB! MB

:: --------------------------------------------------------------------------
:: 10. Instalacao sobreposta (Zero-Data-Loss) - opcional
:: --------------------------------------------------------------------------
echo.
echo ============================================================================
echo  INSTALACAO SOBREPOSTA (Zero-Data-Loss)
echo  O instalador preservara 100% intacta a pasta:
echo     %LOCALAPPDATA%\DungeonMaster\Data
echo ============================================================================
echo.
echo [CONFIRMACAO] Deseja executar a instalacao sobreposta agora? (S/N)
set /p RESP=>

if /i "!RESP!"=="S" (
    echo [INFO] Executando instalacao sobreposta silenciosa...
    start /wait "" "!FINAL_INSTALLER_PATH!" /S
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
        if exist "%LOCALAPPDATA%\Programs\DungeonMaster\%EXE_NAME%" (
            start "" "%LOCALAPPDATA%\Programs\DungeonMaster\%EXE_NAME%"
        ) else (
            echo [AVISO] Executavel nao encontrado no local padrao de instalacao.
        )
    )
) else (
    echo [INFO] Instalacao cancelada pelo usuario.
    echo        O instalador esta disponível em: !FINAL_INSTALLER_PATH!
)

echo.
echo ============================================================================
echo  Processo concluido com sucesso!
echo  Versao gerada: !NEW_VERSION!
echo  Arquivo: !FINAL_INSTALLER_PATH!
echo ============================================================================
echo.
endlocal
exit /b 0
