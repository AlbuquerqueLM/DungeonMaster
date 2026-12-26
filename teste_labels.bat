@echo off
set "ETAPA=Inicializacao"
set "ERRMSG=Erro desconhecido"
echo [DEBUG] Iniciando script...
echo [DEBUG] ETAPA=%ETAPA%

title Teste de Labels

:erro
echo [ERRO] Etapa: %ETAPA%
echo [ERRO] Msg: %ERRMSG%
pause
exit /b 1

:checar
echo [OK] Funcao checar executada
goto :eof

echo [DEBUG] Depois de checar
call :checar
echo [DEBUG] Depois do call checar
echo SUCESSO
pause