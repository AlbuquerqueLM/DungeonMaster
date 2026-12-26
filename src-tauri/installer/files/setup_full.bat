@echo off
setlocal EnableDelayedExpansion

:: ============================================================================
:: DungeonMaster - Instalador Completo
:: Instala: Aplicação + Visual C++ Redistribuível + WebView2 Runtime
:: ============================================================================

set "INSTALL_DIR=%LOCALAPPDATA%\Programs\DungeonMaster"
set "DATA_DIR=%LOCALAPPDATA%\DungeonMaster\Data"
set "TEMP_FILES=%TEMP%\dungeonmaster_install"

:: Criar diretório de instalação
if not exist "%INSTALL_DIR%" (
    mkdir "%INSTALL_DIR%"
    echo [OK] Diretório de instalação: %INSTALL_DIR%
)

:: Criar pasta de dados (ZERO-DATA-LOSS - nunca sobrescreve)
if not exist "%DATA_DIR%" (
    mkdir "%DATA_DIR%\db"
    mkdir "%DATA_DIR%\media\campaigns"
    mkdir "%DATA_DIR%\media\portraits"
    mkdir "%DATA_DIR%\media\tokens"
    mkdir "%DATA_DIR%\media\maps"
    mkdir "%DATA_DIR%\media\thumbnails"
    mkdir "%DATA_DIR%\backups"
    mkdir "%DATA_DIR%\logs"
    echo [OK] Pasta de dados criada: %DATA_DIR%
)

:: Copiar executável e ícone
if exist "%~dp0dungeonmaster-backend.exe" (
    copy /Y "%~dp0dungeonmaster-backend.exe" "%INSTALL_DIR%\dungeonmaster-backend.exe"
    echo [OK] Executável instalado
) else (
    echo [ERRO] dungeonmaster-backend.exe não encontrado!
    pause
    exit /b 1
)

if exist "%~dp0icon.ico" (
    copy /Y "%~dp0icon.ico" "%INSTALL_DIR%\icon.ico"
)

:: Verificar e instalar Visual C++ Redistribuível (x64)
echo.
echo [VERIFICANDO] Visual C++ Redistribuível (x64)...
reg query "HKLM\SOFTWARE\Microsoft\VisualStudio\14.0\VC\Runtimes\x64" >nul 2>&1
if errorlevel 1 (
    echo [BAIXANDO] Visual C++ Redistribuível...
    powershell -Command "Invoke-WebRequest -Uri 'https://aka.ms/vs/17/release/vc_redist.x64.exe' -OutFile '%TEMP%\vc_redist.x64.exe'"
    echo [INSTALANDO] Visual C++ Redistribuível...
    start /wait "%TEMP%\vc_redist.x64.exe" /install /quiet /norestart
    echo [OK] Visual C++ Redistribuível instalado
) else (
    echo [OK] Visual C++ Redistribuível já instalado
)

:: Verificar e instalar WebView2 Runtime
echo.
echo [VERIFICANDO] WebView2 Runtime...
reg query "HKLM\SOFTWARE\WOW6432Node\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}" >nul 2>&1
if errorlevel 1 (
    echo [BAIXANDO] WebView2 Runtime...
    powershell -Command "Invoke-WebRequest -Uri 'https://go.microsoft.com/fwlink/p/?LinkId=2124703' -OutFile '%TEMP%\WebView2Installer.exe'"
    echo [INSTALANDO] WebView2 Runtime...
    start /wait "%TEMP%\WebView2Installer.exe" /silent /install
    echo [OK] WebView2 Runtime instalado
) else (
    echo [OK] WebView2 Runtime já instalado
)

:: Criar atalho no Menu Iniciar
powershell -Command "$WshShell = New-Object -comObject WScript.Shell; $Shortcut = $WshShell.CreateShortcut('%LOCALAPPDATA%\Programs\Microsoft\Windows\Start Menu\Programs\DungeonMaster.lnk'); $Shortcut.TargetPath = '%INSTALL_DIR%\dungeonmaster-backend.exe'; $Shortcut.WorkingDirectory = '%INSTALL_DIR%'; $Shortcut.Save()"

:: Criar atalho na Área de Trabalho
powershell -Command "$WshShell = New-Object -comObject WScript.Shell; $Shortcut = $WshShell.CreateShortcut('%USERPROFILE%\Desktop\DungeonMaster.lnk'); $Shortcut.TargetPath = '%INSTALL_DIR%\dungeonmaster-backend.exe'; $Shortcut.WorkingDirectory = '%INSTALL_DIR%'; $Shortcut.Save()"

:: Registrar no Painel de Controle
reg add "HKLM\Software\Microsoft\Windows\CurrentVersion\Uninstall\DungeonMaster" /v DisplayName /t REG_SZ /d "DungeonMaster" /f
reg add "HKLM\Software\Microsoft\Windows\CurrentVersion\Uninstall\DungeonMaster" /v UninstallString /t REG_SZ /d "%INSTALL_DIR%\dungeonmaster-backend.exe --uninstall" /f
reg add "HKLM\Software\Microsoft\Windows\CurrentVersion\Uninstall\DungeonMaster" /v DisplayVersion /t REG_SZ /d "1.0.0" /f
reg add "HKLM\Software\Microsoft\Windows\CurrentVersion\Uninstall\DungeonMaster" /v Publisher /t REG_SZ /d "DungeonMaster" /f
reg add "HKLM\Software\Microsoft\Windows\CurrentVersion\Uninstall\DungeonMaster" /v InstallLocation /t REG_SZ /d "%INSTALL_DIR%" /f

:: Limpar arquivos temporários
del /f /q "%TEMP%\vc_redist.x64.exe" 2>nul
del /f /q "%TEMP%\WebView2Installer.exe" 2>nul

echo.
echo ============================================================================
echo  INSTALAÇÃO CONCLUÍDA!
echo ============================================================================
echo  Local: %INSTALL_DIR%
echo  Dados (preservados): %DATA_DIR%
echo  Atalhos: Menu Iniciar e Área de Trabalho
echo.
echo  Para desinstalar: %INSTALL_DIR%\dungeonmaster-backend.exe --uninstall
echo.
pause