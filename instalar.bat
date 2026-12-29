@echo off
rem Prepara o Hub de Estudos: instala o Node.js, se faltar, e cria o HubDeEstudos.exe.
chcp 65001 >nul
setlocal
cd /d "%~dp0"
title Instalar o Hub de Estudos

if not exist "programa\criar-exe.ps1" (
  echo Extraia a pasta inteira do arquivo .zip antes de abrir este instalador.
  goto falhou
)

call :tem_node
if not errorlevel 1 goto criar

echo.
echo O Hub de Estudos precisa do Node.js, versão 24 ou mais nova.
echo Este computador não tem o Node.js, ou tem uma versão antiga.
echo.
echo O que é: um programa gratuito e de código aberto que faz o hub funcionar.
echo O que vai acontecer: o Windows baixa o Node.js 24 oficial e instala neste computador.
echo O Windows pode pedir a sua autorização durante a instalação.
echo.

where winget >nul 2>nul
if errorlevel 1 goto manual

choice /c SN /n /m "Instalar o Node.js agora? [S = sim, N = não] "
if errorlevel 2 goto recusou
if not errorlevel 1 goto recusou

echo.
winget install --id OpenJS.NodeJS.24 --exact --source winget
rem Esta janela ainda não conhece o programa recém-instalado.
set "PATH=%ProgramFiles%\nodejs;%PATH%"
call :tem_node
if errorlevel 1 goto manual

:criar
echo.
echo Node.js pronto. Criando o HubDeEstudos.exe...
powershell -NoProfile -ExecutionPolicy Bypass -File "programa\criar-exe.ps1"
if errorlevel 1 goto falhou
echo.
echo Pronto! Para estudar, dê dois cliques em HubDeEstudos.exe, nesta pasta.
echo.
pause
exit /b 0

:recusou
echo.
echo Nada foi instalado. Quando quiser, abra este arquivo de novo.
goto falhou

:manual
echo.
echo Não foi possível instalar o Node.js por aqui.
echo Baixe a versão LTS em https://nodejs.org, instale e abra este arquivo de novo.
goto falhou

:falhou
echo.
echo A instalação não foi concluída.
echo.
pause
exit /b 1

:tem_node
node -e "process.exit(parseInt(process.versions.node) >= 24 ? 0 : 1)" >nul 2>nul
exit /b %errorlevel%
