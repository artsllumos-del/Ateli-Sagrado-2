@echo off
chcp 65001 > nul
title Ateliê Sagrado ERP - Inicializador Windows
color 0F
cls
echo ===================================================================
echo                     ATELIE SAGRADO ERP
echo              Gestao de Producao e Artigos Sacros
echo ===================================================================
echo.
echo [1/3] Verificando ambiente Node.js...
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERRO] Node.js nao foi encontrado no seu Windows.
    echo Por favor, instale o Node.js v18 ou superior em: https://nodejs.org
    pause
    exit /b 1
)

echo [2/3] Verificando dependencias locais...
if not exist node_modules (
    echo Instalando pacotes necessarios (isso ocorre apenas na primeira vez)...
    call npm install
)

echo [3/3] Iniciando o servidor do Atelie Sagrado ERP...
echo.
echo -------------------------------------------------------------------
echo  O ERP abrira automaticamente no seu navegador padrao:
echo  URL: http://localhost:3000
echo  Pressione Ctrl+C nesta janela caso queira encerrar o servidor.
echo -------------------------------------------------------------------
echo.

:: Abre o navegador padrao do Windows apos 2 segundos
start "" cmd /c "timeout /t 2 /nobreak >nul & start http://localhost:3000"

:: Inicia o servidor dev
npm run dev
pause
