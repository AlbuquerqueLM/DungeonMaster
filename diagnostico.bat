@echo off
:: ============================================================================
:: Diagnostico do compilar_atualizacao.bat
:: ============================================================================
setlocal EnableDelayedExpansion

title Diagnostico DungeonMaster

echo ============================================================================
echo  DIAGNOSTICO - DungeonMaster Compilacao
echo ============================================================================
echo.

:: 1. Verificar diretorio atual
echo [1/8] Verificando diretorio de trabalho...
cd /d "%~dp0"
echo    Diretorio: %CD%
echo.

:: 2. Verificar se o diretorio exe releases existe
echo [2/8] Verificando diretorio exe releases...
if exist "exe releases" (
    echo    OK: Diretorio existe
    dir "exe releases" 2>&1
) else (
    echo    ERRO: Diretorio NAO existe. Criando...
    mkdir "exe releases" 2>&1
    if errorlevel 1 (
        echo    ERRO: Nao foi possivel criar o diretorio!
    ) else (
        echo    OK: Diretorio criado
    )
)
echo.

:: 3. Verificar prerequisitos
echo [3/8] Verificando pre-requisitos...
for %%a in (node npm cargo rustc) do (
    where %%a >nul 2>&1
    if errorlevel 1 (
        echo    ERRO: %%a NAO encontrado no PATH
    ) else (
        echo    OK: %%a encontrado
    )
)
echo.

:: 4. Verificar NSIS
echo [4/8] Verificando NSIS (makensis)...
where makensis >nul 2>&1
if errorlevel 1 (
    echo    AVISO: makensis nao encontrado no PATH
    if exist "C:\Program Files (x86)\NSIS\makensis.exe" (
        echo    OK: Encontrado em C:\Program Files (x86)\NSIS\makensis.exe
        set "MAKENSIS_PATH=C:\Program Files (x86)\NSIS\makensis.exe"
    ) else if exist "C:\Program Files\NSIS\makensis.exe" (
        echo    OK: Encontrado em C:\Program Files\NSIS\makensis.exe
        set "MAKENSIS_PATH=C:\Program Files\NSIS\makensis.exe"
    ) else (
        echo    ERRO: NSIS nao encontrado em nenhum caminho padrao
    )
) else (
    echo    OK: makensis encontrado no PATH
    set "MAKENSIS_PATH=makensis"
)
echo.

:: 5. Verificar script NSIS
echo [5/8] Verificando script NSIS...
if exist "src-tauri\windows\installer.nsi" (
    echo    OK: installer.nsi existe
) else (
    echo    ERRO: src-tauri\windows\installer.nsi NAO encontrado
)
echo.

:: 6. Testar execucao do makensis com versao dummy
echo [6/8] Testando makensis...
if defined MAKENSIS_PATH (
    "%MAKENSIS_PATH%" /DVERSION=test "src-tauri\windows\installer.nsi" >nul 2>&1
    if errorlevel 1 (
        echo    ERRO: makensis falhou ao processar installer.nsi
        echo    Executando com saida visivel para ver o erro:
        "%MAKENSIS_PATH%" /DVERSION=test "src-tauri\windows\installer.nsi"
    ) else (
        echo    OK: makensis processou com sucesso
    )
) else (
    echo    ERRO: Nao pode testar makensis (nao encontrado)
)
echo.

:: 7. Verificar frontend dist
echo [7/8] Verificando build do frontend...
if exist "dist\index.html" (
    echo    OK: dist/index.html existe
) else (
    echo    AVISO: dist/index.html NAO encontrado (sera gerado pelo npm run build:desktop)
)
echo.

:: 8. Verificar binario Rust
echo [8/8] Verificando binario Rust...
if exist "src-tauri\target\release\dungeonmaster-backend.exe" (
    echo    OK: Binario Rust existe
) else (
    echo    AVISO: Binario Rust NAO encontrado (sera gerado pelo cargo build --release)
)
echo.

echo ============================================================================
echo  Diagnostico concluido
echo ============================================================================
pause
