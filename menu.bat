@echo off
chcp 65001 >nul
title Hub de Estudos
where node >nul 2>nul
if errorlevel 1 (
  echo O Node.js não está instalado. Baixe em https://nodejs.org e tente de novo.
  echo.
  pause
  exit /b 1
)
node "%~dp0menu.js" "%~1"
if errorlevel 1 pause
