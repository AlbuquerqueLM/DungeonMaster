@echo off
setlocal EnableDelayedExpansion

:: ============================================================================
:: DungeonMaster - Instalador Completo
:: Instala: Visual C++ Redistribuível, WebView2 Runtime e Aplicação
:: ============================================================================

set "INSTALL_DIR=%LOCALAPPDATA%\Programs\DungeonMaster"
set "DATA_DIR=%LOCALAPPDATA%\DungeonMaster\Data"
set "TEMP_DIR=%TEMP%\dungeonmaster_install"

:: Criar diretório de instalação
if not exist "%INSTALL_DIR%" (
    mkdir "%INSTALL_DIR%"
    echo [OK] Diretório de instalação criado: %INSTALL_DIR%
)

:: Criar pasta de dados (zero-data-loss - nunca sobrescreve)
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

:: Copiar executável
if exist "%TEMP_DIR%\dungeonmaster-backend.exe" (
    copy /Y "%TEMP_DIR%\dungeonmaster-backend.exe" "%INSTALL_DIR%\dungeonmaster-backend.exe"
    echo [OK] Executável instalado: %INSTALL_DIR%\dungeonmaster-backend.exe
) else (
    echo [ERRO] dungeonmaster-backend.exe não encontrado no pacote!
    pause
    exit /b 1
)

:: Copiar ícone
if exist "%TEMP_DIR%\icon.ico" (
    copy /Y "%TEMP_DIR%\icon.ico" "%INSTALL_DIR%\icon.ico"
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

echo.
echo ============================================================================
echo  INSTALAÇÃO CONCLUÍDA!
echo ============================================================================
echo  Local de instalação: %INSTALL_DIR%
echo  Pasta de dados (preservada): %DATA_DIR%
echo  Atalhos criados: Menu Iniciar e Área de Trabalho
echo.
echo  Para desinstalar, execute: %INSTALL_DIR%\dungeonmaster-backend.exe --uninstall
echo.
pause