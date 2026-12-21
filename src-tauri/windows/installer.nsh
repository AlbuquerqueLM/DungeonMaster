; ---------------------------------------------------------------
; DungeonMaster — NSIS Installer Hooks (Passo 03/50)
; ---------------------------------------------------------------
; Garante Zero-Data-Loss: nunca toca na pasta de dados do usuário
; (%LOCALAPPDATA%\DungeonMaster\Data) durante instalação/atualização.
; O desinstalador pergunta explicitamente se o usuário deseja manter
; ou remover os dados das campanhas (padrão seguro: manter).
; ---------------------------------------------------------------

!macro customInstall
  ; Verifica se o diretório de dados do usuário já existe (instalação prévia).
  ; Se existir, apenas sobrescreve binários — NÃO limpa o diretório Data.
  ${GetSpecialFolder} "$LOCALAPPDATA" "$R0"
  StrCmp "$R0" "" +2
  SetOutPath "$R0\DungeonMaster\Data"
  FileExists "$R0\DungeonMaster\Data\*" $R1
  ${If} $R1 == 0
    ; Primeiro uso: cria a árvore de diretórios vazia (será preenchida pelo app no boot).
    CreateDirectory "$R0\DungeonMaster\Data\db"
    CreateDirectory "$R0\DungeonMaster\Data\media\campaigns"
    CreateDirectory "$R0\DungeonMaster\Data\media\portraits"
    CreateDirectory "$R0\DungeonMaster\Data\media\tokens"
    CreateDirectory "$R0\DungeonMaster\Data\media\maps"
    CreateDirectory "$R0\DungeonMaster\Data\media\thumbnails"
    CreateDirectory "$R0\DungeonMaster\Data\backups"
    CreateDirectory "$R0\DungeonMaster\Data\logs"
  ${EndIf}
  ; Nota: NUNCA usamos RMDIR no diretório Data durante a instalação/atualização.
!macroend

!macro customUninstall
  ; Pergunta ao usuário se deseja manter ou remover os dados das campanhas.
  ; Padrão seguro: manter dados (IDNO = manter).
  MessageBox MB_YESNO|MB_ICONQUESTION \
    "Deseja remover permanentemente os dados das campanhas do DungeonMaster?\n\ \
     (Escolha 'Não' para manter seus arquivos em %LOCALAPPDATA%\DungeonMaster\Data)" \
    /SD IDNO _keepData
  Goto _endUninstallQuery
_keepData:
  ; Remove a árvore completa de dados do usuário.
  ${GetSpecialFolder} "$LOCALAPPDATA" "$R0"
  SetOutPath "$R0\DungeonMaster\Data"
  RMDir /r "$R0\DungeonMaster\Data"
_endUninstallQuery:
!macroend
