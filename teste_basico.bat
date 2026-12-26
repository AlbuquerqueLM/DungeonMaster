@echo off
setlocal EnableDelayedExpansion
echo [TESTE] Iniciando teste basico...
set "ETAPA=Teste 1"
echo [OK] Etapa %ETAPA%
set "ERRMSG=Erro de teste"
goto :eof

:erro
echo [ERRO] Etapa: %ETAPA%
echo [ERRO] Msg: %ERRMSG%
pause
