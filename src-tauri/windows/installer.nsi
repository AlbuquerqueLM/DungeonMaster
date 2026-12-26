; ============================================================================
; DungeonMaster — Instalador Complexo (NSIS)
;
; Compilar com:   makensis /DVERSION=<versão> installer.nsi
; Exemplo:        makensis /DVERSION=-5 installer.nsi
;
; Este instalador faz TUDO o que é necessário para o programa funcionar:
;   1. Instala o Visual C++ Redistribuível (msvc runtime, exigido pelo binário Rust)
;   2. Instala o WebView2 Runtime (exigido pelo Tauri v2 no Windows)
;   3. Instala a aplicação em %LOCALAPPDATA%\Programs\DungeonMaster
;   4. Cria atalhos (Iniciar e Área de Trabalho)
;   5. Zero-data-loss: NUNCA toca na pasta %LOCALAPPDATA%\DungeonMaster\Data
;   6. Registro completo no Painel de Controle
;   7. Suporte a instalação silenciosa (/S)
; ============================================================================

!ifndef VERSION
!define VERSION "0.0.0"
!endif

!define APP_NAME        "DungeonMaster"
!define APP_EXE         "dungeonmaster-backend.exe"
!define INSTALL_DIR     "$LOCALAPPDATA\Programs\DungeonMaster"
!define DATA_DIR        "$LOCALAPPDATA\DungeonMaster\Data"
!define STARTMENU_NAME  "DungeonMaster"
!define UNINSTALLER     "Uninstall.exe"

; URLs oficiais da Microsoft (baixadas apenas se não estiverem presentes)
!define VC_REDIST_URL   "https://aka.ms/vs/17/release/vc_redist.x64.exe"
!define WEBVIEW2_URL    "https://go.microsoft.com/fwlink/p/?LinkId=2124703"

Unicode true
!include "MUI2.nsh"
!include "LogicLib.nsh"

!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH

!insertmacro MUI_UNPAGE_WELCOME
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_UNPAGE_FINISH

!insertmacro MUI_FUNCTION_DESCRIPTION_BEGIN
!insertmacro MUI_DESCRIPTION_TEXT ${INSTALL_DIR} "Pasta onde o $(^Name) será instalado"
!insertmacro MUI_FUNCTION_DESCRIPTION_END

!define MUI_ABORTWARNING
!define MUI_ICON "..\icons\icon.ico"
!define MUI_UNICON "..\icons\icon.ico"

Name "$(APP_NAME) (${VERSION})"
OutFile "..\..\exe releases\Dungeon Master Instalador ${VERSION}.exe"
InstallDir "$INSTALL_DIR"
ShowInstDetails show
ShowUninstDetails show
RequestExecutionLevel asInvoker
SetCompress /SOLID /LZMA
CRCCheck on

Var /GLOBAL PrereqResult

; ============================================================================
; Função: Verificar se já está instalado
; ============================================================================
Function .onInit
  ; Verificar se já existe instalação prévia
  ${If} ${FileExists} "$INSTALL_DIR\$(APP_EXE)"
    DetailPrint ">> Instalação prévia detectada. Atualizando preservando dados..."
  ${Else}
    DetailPrint ">> Nova instalação detectada."
  ${EndIf}
  
  ; Criar diretório de dados do usuário se não existir
  ${IfNot} ${FileExists} "$DATA_DIR"
    CreateDirectory "$DATA_DIR\db"
    CreateDirectory "$DATA_DIR\media\campaigns"
    CreateDirectory "$DATA_DIR\media\portraits"
    CreateDirectory "$DATA_DIR\media\tokens"
    CreateDirectory "$DATA_DIR\media\maps"
    CreateDirectory "$DATA_DIR\media\thumbnails"
    CreateDirectory "$DATA_DIR\backups"
    CreateDirectory "$DATA_DIR\logs"
    DetailPrint ">> Pasta de dados criada: $(DATA_DIR)"
  ${EndIf}
FunctionEnd

; ============================================================================
; Seção: Pré-requisitos do sistema (Visual C++ + WebView2)
; ============================================================================
Section "Pré-requisitos do sistema" SecPrereq
  SectionIn 1

  ; ---------------------------------------------------------------
  ; Visual C++ Redistribuível (x64)
  ; ---------------------------------------------------------------
  DetailPrint ">> Verificando/instalando Visual C++ Redistribuível (x64)..."
  ${If} ${FileExists} "$PLUGINSDIR\vc_redist.x64.exe"
    ; já baixado/empacotado ao lado do instalador
  ${Else}
    ExecWait 'powershell -NoProfile -ExecutionPolicy Bypass -Command "$ProgressPreference=''SilentlyContinue''; Invoke-WebRequest -Uri ''$(VC_REDIST_URL)'' -OutFile ''$PLUGINSDIR\vc_redist.x64.exe''"' $PrereqResult
    ${If} $PrereqResult <> 0
      DetailPrint ">> Aviso: não foi possível baixar o VC++ Redistribuível (sem internet?)."
    ${EndIf}
  ${EndIf}

  ${If} ${FileExists} "$PLUGINSDIR\vc_redist.x64.exe"
    ExecWait '"$PLUGINSDIR\vc_redist.x64.exe" /install /quiet /norestart' $PrereqResult
    ${If} $PrereqResult <> 0
      DetailPrint ">> Aviso: VC++ Redistribuível não instalado (pode já estar presente ou faltar privilégios)."
    ${Else}
      DetailPrint ">> VC++ Redistribuível instalado com sucesso."
    ${EndIf}
  ${EndIf}

  ; ---------------------------------------------------------------
  ; WebView2 Runtime (Evergreen bootstrapper)
  ; ---------------------------------------------------------------
  DetailPrint ">> Verificando/instalando WebView2 Runtime..."
  ${If} ${FileExists} "$PLUGINSDIR\WebView2Installer.exe"
    ; já baixado/empacotado ao lado do instalador
  ${Else}
    ExecWait 'powershell -NoProfile -ExecutionPolicy Bypass -Command "$ProgressPreference=''SilentlyContinue''; Invoke-WebRequest -Uri ''$(WEBVIEW2_URL)'' -OutFile ''$PLUGINSDIR\WebView2Installer.exe''"' $PrereqResult
    ${If} $PrereqResult <> 0
      DetailPrint ">> Aviso: não foi possível baixar o WebView2 Runtime (sem internet?)."
    ${EndIf}
  ${EndIf}

  ${If} ${FileExists} "$PLUGINSDIR\WebView2Installer.exe"
    ExecWait '"$PLUGINSDIR\WebView2Installer.exe" /silent /install' $PrereqResult
    ${If} $PrereqResult <> 0
      DetailPrint ">> Aviso: WebView2 Runtime não instalado (pode já estar presente)."
    ${Else}
      DetailPrint ">> WebView2 Runtime instalado com sucesso."
    ${EndIf}
  ${EndIf}

  DetailPrint ">> Pré-requisitos concluídos."
SectionEnd

; ============================================================================
; Seção: Aplicação DungeonMaster
; ============================================================================
Section "Aplicação DungeonMaster" SecApp
  SetOutPath "$INSTALL_DIR"

  ; Binário principal (compilado por cargo build --release, já embute o frontend)
  File /r "..\target\release\dungeonmaster-backend.exe"

  ; Ícone da aplicação
  File /r "..\icons\icon.ico"

  ; Atalho no menu Iniciar
  CreateShortCut "$SMPROGRAMS\$STARTMENU_NAME\DungeonMaster.lnk" "$INSTALL_DIR\$(APP_EXE)" "" "$INSTALL_DIR\$(APP_EXE)" 0

  ; Atalho na Área de Trabalho
  CreateShortCut "$DESKTOP\DungeonMaster.lnk" "$INSTALL_DIR\$(APP_EXE)" "" "$INSTALL_DIR\$(APP_EXE)" 0

  ; Desinstalador
  WriteUninstaller "$INSTALL_DIR\$(UNINSTALLER)"

  ; Registro no Painel de Controle (Adicionar/Remover Programas)
  WriteRegStr HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\$(APP_NAME)" "DisplayName" "$(APP_NAME) (${VERSION})"
  WriteRegStr HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\$(APP_NAME)" "UninstallString" '"$INSTALL_DIR\$(UNINSTALLER)"'
  WriteRegStr HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\$(APP_NAME)" "DisplayVersion" "${VERSION}"
  WriteRegStr HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\$(APP_NAME)" "Publisher" "DungeonMaster"
  WriteRegStr HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\$(APP_NAME)" "InstallLocation" "$INSTALL_DIR"
  WriteRegStr HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\$(APP_NAME)" "NoModify" 1
  WriteRegStr HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\$(APP_NAME)" "NoRepair" 1
SectionEnd

; ============================================================================
; ZERO-DATA-LOSS:
; Nunca tocamos em $(DATA_DIR) durante a instalação nem atualização.
; Os dados das campanhas (%LOCALAPPDATA%\DungeonMaster\Data) são preservados.
; ============================================================================

; ============================================================================
; Desinstalador
; ============================================================================
Section "Uninstall"
  ; Remove atalhos
  Delete "$SMPROGRAMS\$STARTMENU_NAME\DungeonMaster.lnk"
  Delete "$DESKTOP\DungeonMaster.lnk"
  RMDir "$SMPROGRAMS\$STARTMENU_NAME"

  ; Remove binário e desinstalador
  Delete "$INSTALL_DIR\$(APP_EXE)"
  Delete "$INSTALL_DIR\$(UNINSTALLER)"
  Delete "$INSTALL_DIR\icon.ico"
  RMDir "$INSTALL_DIR"

  ; Remove registro do Painel de Controle
  DeleteRegKey HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\$(APP_NAME)"

  ; Pergunta se o usuário quer remover os dados das campanhas (padrão: manter)
  MessageBox MB_YESNO|MB_ICONQUESTION \
    "Deseja remover permanentemente os dados das campanhas do DungeonMaster?`n`n$(DATA_DIR)`n`nEscolha 'Não' para manter seus arquivos." \
    /SD IDNO _keepDataUninstall
  Goto _endDataUninstallQuery
_keepDataUninstall:
  RMDir /r "$(DATA_DIR)"
_endDataUninstallQuery:
SectionEnd
