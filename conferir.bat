@echo off
chcp 65001 >nul
title Conferir curso
where node >nul 2>nul
if errorlevel 1 (
  echo O Node.js não está instalado. Baixe em https://nodejs.org e tente de novo.
  echo.
  pause
  exit /b 1
)
node "%~dp0conferir.js" "%~1"
set codigo=%errorlevel%
echo.
pause
exit /b %codigo%
