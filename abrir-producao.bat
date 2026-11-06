@echo off
chcp 65001 > nul
title Ateliê Sagrado ERP - Build Producao
color 0F
cls
echo ===================================================================
echo             ATELIE SAGRADO ERP - MODO PRODUCAO
echo ===================================================================
echo.
echo Compilando build otimizada...
call npm run build

echo.
echo Iniciando servidor em modo producao...
start "" cmd /c "timeout /t 2 /nobreak >nul & start http://localhost:3000"
npm run start
pause
