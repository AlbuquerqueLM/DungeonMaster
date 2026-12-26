@echo off
:: ============================================================================
:: DungeonMaster — Compilar Atualização
::
:: Gera o instalador .exe em "exe releases".
:: Uso: compilar_atualizacao.bat [1|2]
::   1 = versão sequencial automática (padrão)
::   2 = versão personalizada (pede nome)
:: ============================================================================

:: Inicializa variáveis de erro para evitar "ECHO está desativado"
set "ETAPA=Inicialização"
set "ERRMSG=Erro desconhecido"

:: --------------------------------------------------------------------------
:: Caminhos
:: --------------------------------------------------------------------------
set "ROOT_DIR=%~dp0"
set "RELEASES_DIR=C:\Users\pcpes\Desktop\Inutilidades Desktop\Programação\DungeonMaster\exe releases"
set "VERSION_FILE=%RELEASES_DIR%\.version"
set "NSIS_SCRIPT=%ROOT_DIR%src-tauri\windows\installer.nsi"
set "BINARY=%ROOT_DIR%src-tauri\target\release\dungeonmaster-backend.exe"
set "EXE_NAME=dungeonmaster-backend.exe"

title Compilar Atualização — DungeonMaster

:: --------------------------------------------------------------------------
:: Detectar caminho do makensis (NSIS)
:: Armazena SEM aspas; aspas são adicionadas na linha de chamada
:: --------------------------------------------------------------------------
set "MAKENSIS_PATH="
where makensis >nul 2>&1
if errorlevel 1 (
    if exist "C:\Program Files (x86)\NSIS\makensis.exe" (
        set "MAKENSIS_PATH=C:\Program Files (x86)\NSIS\makensis.exe"
    ) else if exist "C:\Program Files\NSIS\makensis.exe" (
        set "MAKENSIS_PATH=C:\Program Files\NSIS\makensis.exe"
    ) else (
        set "ETAPA=Pré-requisitos"
        set "ERRMSG=NSIS (makensis) não encontrado. Instale o NSIS e adicione ao PATH."
        goto :erro
    )
) else (
    set "MAKENSIS_PATH=makensis"
)

:: --------------------------------------------------------------------------
:: 1. Garantir diretório de releases
:: --------------------------------------------------------------------------
echo(
echo ============================================================================
echo  DungeonMaster — Compilar Atualização
echo ============================================================================
echo(

set "ETAPA=Criar diretório de releases"
if not exist "%RELEASES_DIR%" (
    mkdir "%RELEASES_DIR%" 2>nul
    if errorlevel 1 (
        set "ERRMSG=Não foi possível criar o diretório: %RELEASES_DIR%"
        goto :erro
    )
    echo [OK] Diretório de releases criado: %RELEASES_DIR%
) else (
    echo [OK] Diretório de releases já existe: %RELEASES_DIR%
)

:: --------------------------------------------------------------------------
:: 2. Verificar pré-requisitos
:: --------------------------------------------------------------------------
echo(
echo [PRE-REQUISITOS] Verificando ferramentas necessárias…

where node >nul 2>&1
if errorlevel 1 (
    set "ETAPA=Pré-requisitos"
    set "ERRMSG=Node.js não encontrado no PATH. Instale o Node.js e tente novamente."
    goto :erro
) else (
    echo [OK] Node.js encontrado
)

where npm >nul 2>&1
if errorlevel 1 (
    set "ETAPA=Pré-requisitos"
    set "ERRMSG=npm não encontrado no PATH. Instale o npm e tente novamente."
    goto :erro
) else (
    echo [OK] npm encontrado
)

where cargo >nul 2>&1
if errorlevel 1 (
    set "ETAPA=Pré-requisitos"
    set "ERRMSG=cargo não encontrado no PATH. Instale o Rust e tente novamente."
    goto :erro
) else (
    echo [OK] cargo encontrado
)

where rustc >nul 2>&1
if errorlevel 1 (
    set "ETAPA=Pré-requisitos"
    set "ERRMSG=rustc não encontrado no PATH. Instale o Rust e tente novamente."
    goto :erro
) else (
    echo [OK] rustc encontrado
)

echo [OK] MAKENSIS: %MAKENSIS_PATH%
echo [OK] Todos os pré-requisitos estão instalados.

:: --------------------------------------------------------------------------
:: 3. Escolha da versão
::   Se passando parâmetro (1 ou 2), usa direto.
::   Senão, pede interativamente. Se não houver interação, usa padrão (1).
:: --------------------------------------------------------------------------
set "OPCAO=%~1"

if "%OPCAO%"=="1" goto versao_padrao
if "%OPCAO%"=="2" goto versao_custom

echo(
echo ============================================================================
echo  Escolha o tipo de versão
echo ============================================================================
echo  [1] Padrão  (sequencial automática: -5, -4, -3, -2, -1, 0, 1, 2, ...)
echo  [2] Personalizado (você digita o nome/versão, ex: 1.0.0, v2-beta)
echo(
set /p OPCAO=Escolha (1 ou 2):

:: Se não houver entrada interativa, usa padrão (1)
if "%OPCAO%"=="" set "OPCAO=1"

if "%OPCAO%"=="1" goto versao_padrao
if "%OPCAO%"=="2" goto versao_custom
echo [ERRO] Opção inválida: "%OPCAO%". Digite 1 ou 2.
goto versao_menu

:versao_padrao
set "CURRENT="
if exist "%VERSION_FILE%" (
    for /f "delims=" %%i in ('type "%VERSION_FILE%"') do set "CURRENT=%%i"
    if "%CURRENT%"=="" goto versao_reset
) else (
    goto versao_reset
)

echo[%CURRENT% | findstr /x /r "-*[0-9][0-9]*" >nul 2>&1
if errorlevel 1 goto versao_reset
set /a NEXT=%CURRENT%+1
set "VERSION=%NEXT%"
echo [INFO] Versão atual: %CURRENT%  -->  Nova versão (padrão): %VERSION%
goto salvar_versao

:versao_reset
set "VERSION=-5"
echo [INFO] Nenhuma versão válida encontrada. Iniciando o processo em -5 (reset).
goto salvar_versao

:versao_custom
set "NOME_VER="
set /p NOME_VER=Digite o nome/versão desejado (ex: 1.0.0, v2-beta, 2026.12.24):
if "%NOME_VER%"=="" (
    echo [ERRO] O nome da versão não pode ficar vazio.
    goto versao_custom
)
set "VERSION=%NOME_VER%"
echo [INFO] Versão personalizada definida: %VERSION%
goto salvar_versao

:salvar_versao
echo %VERSION% > "%VERSION_FILE%"
if errorlevel 1 (
    set "ETAPA=Salvar versão"
    set "ERRMSG=Não foi possível salvar a versão em %VERSION_FILE%"
    goto :erro
)
echo [OK] Versão salva: %VERSION%

set "INSTALLER_NAME=Dungeon Master Instalador %VERSION%.exe"
set "FINAL_INSTALLER_PATH=%RELEASES_DIR%\%INSTALLER_NAME%"

:: --------------------------------------------------------------------------
:: 4. Encerrar processo caso esteja rodando (evita file lock)
:: --------------------------------------------------------------------------
echo(
set "ETAPA=Encerrar processo se estiver rodando"
tasklist /FI "IMAGENAME eq %EXE_NAME%" 2>nul | findstr /i "%EXE_NAME%" >nul
if errorlevel 1 goto nao_estava_rodando
    echo [AVISO] O DungeonMaster está em execução. Encerrando…
    taskkill /IM %EXE_NAME% /F 2>nul
    if errorlevel 1 (
        set "ETAPA=Encerrar processo"
        set "ERRMSG=Não foi possível encerrar o processo %EXE_NAME%. Feche-o manualmente e tente novamente."
        goto :erro
    )
    echo [OK] Processo %EXE_NAME% encerrado.
:nao_estava_rodando
echo [OK] O DungeonMaster não está em execução.

:: --------------------------------------------------------------------------
:: 5. Compilar frontend desktop (dist/)
:: --------------------------------------------------------------------------
echo(
set "ETAPA=Compilar frontend desktop (npm run build:desktop)"
echo [5/8] Compilando frontend desktop (dist/)…
cd /d "%ROOT_DIR%"
npm run build:desktop
if errorlevel 1 (
    set "ETAPA=Compilar frontend"
    set "ERRMSG=Falha ao compilar o frontend desktop (npm run build:desktop)."
    echo        Veja os erros do Vite/TypeScript acima.
    goto :erro
)
echo [OK] Frontend desktop compilado com sucesso em dist/.

:: --------------------------------------------------------------------------
:: 6. Compilar binário Rust Release (cargo build --release)
::    O Tauri embute o frontend (dist/) no binário neste passo.
:: --------------------------------------------------------------------------
echo(
set "ETAPA=Compilar binário Rust Release (cargo build --release)"
echo [6/8] Compilando binário Rust em modo Release…
cd /d "%ROOT_DIR%src-tauri"
cargo build --release --offline
if errorlevel 1 (
    set "ETAPA=Compilar Rust"
    set "ERRMSG=Falha ao compilar o binário Rust (cargo build --release)."
    echo        Verifique se o Rust está instalado e se não há erros de compilação.
    goto :erro
)
if not exist "%BINARY%" (
    set "ETAPA=Compilar Rust"
    set "ERRMSG=O binário esperado não foi gerado: %BINARY%"
    goto :erro
)
echo [OK] Binário Rust compilado: %BINARY%

:: --------------------------------------------------------------------------
:: 7. Compilar instalador NSIS complexo
:: --------------------------------------------------------------------------
echo(
set "ETAPA=Compilar instalador NSIS (makensis)"
echo [7/8] Gerando instalador complexo com makensis…
"%MAKENSIS_PATH%" /DVERSION=%VERSION% "%NSIS_SCRIPT%"
if errorlevel 1 (
    set "ETAPA=Gerar instalador NSIS"
    set "ERRMSG=Falha ao gerar o instalador NSIS (makensis)."
    echo        Verifique se o NSIS está instalado e se o script installer.nsi está válido.
    goto :erro
)

set "TAURI_INSTALLER=%FINAL_INSTALLER_PATH%"

if not exist "%TAURI_INSTALLER%" (
    set "ETAPA=Gerar instalador NSIS"
    set "ERRMSG=Instalador .exe não encontrado após o makensis."
    echo        Esperado em: %TAURI_INSTALLER%
    goto :erro
)
echo [OK] Instalador NSIS gerado: %TAURI_INSTALLER%

:: --------------------------------------------------------------------------
:: 8. Finalizar
:: --------------------------------------------------------------------------
echo(
set "ETAPA=Finalizar"
for %%f in ("%TAURI_INSTALLER%") do set INSTALLER_SIZE=%%~zf
set /a INSTALLER_MB=%INSTALLER_SIZE% / 1048576
echo [OK] Instalador finalizado em: %TAURI_INSTALLER%
echo [INFO] Tamanho: %INSTALLER_MB% MB

:: --------------------------------------------------------------------------
:: SUCESSO
:: --------------------------------------------------------------------------
echo(
echo ============================================================================
echo  SUCESSO — Instalador criado com sucesso!
echo ============================================================================
echo  Versão gerada:      %VERSION%
echo  Arquivo:            %TAURI_INSTALLER%
echo  Tamanho:            %INSTALLER_MB% MB
echo  Destino da instalação: %LOCALAPPDATA%\Programs\DungeonMaster
echo  Pasta de dados do usuário (preservada): %LOCALAPPDATA%\DungeonMaster\Data
echo(
echo  Passos realizados:
echo    1. Pré-requisitos verificados (Node, npm, Rust, NSIS).
echo    2. Versão definida e salva (%VERSION%).
echo    3. Processo anterior encerrado (se estivesse rodando).
echo    4. Frontend desktop compilado (dist/).
echo    5. Binário Rust Release compilado.
echo    6. Instalador NSIS complexo gerado.
echo    7. Instalador copiado para "exe releases".
echo(
echo  O instalador inclui tudo o que é necessário para o programa funcionar
echo  na máquina de destino (Visual C++ Redistribuível e WebView2 Runtime).
echo ============================================================================
echo(
pause
goto :eof

:: ============================================================================
:: FUNÇÕES (sempre após goto :eof para evitar fall-through)
:: ============================================================================

:erro
echo(
echo ============================================================================
echo  [ERRO] FALHA NA ETAPA: %ETAPA%
echo  %ERRMSG%
echo ============================================================================
echo(
echo  O que fazer agora:
echo    1. Leia a mensagem acima para entender exatamente o que falhou.
echo    2. Corrija o problema apontado.
echo    3. Execute este arquivo novamente (duplo clique).
echo(
pause
exit /b 1
