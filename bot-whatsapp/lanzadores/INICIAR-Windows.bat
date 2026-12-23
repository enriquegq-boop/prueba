@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Stickers con sonido
set FALTABA=

where node >nul 2>nul
if errorlevel 1 (
  set FALTABA=1
  winget install -e --id OpenJS.NodeJS.LTS --accept-source-agreements --accept-package-agreements
)
where ffmpeg >nul 2>nul
if errorlevel 1 (
  set FALTABA=1
  winget install -e --id Gyan.FFmpeg --accept-source-agreements --accept-package-agreements
)
if defined FALTABA (
  echo.
  echo Instalado. Cierra esta ventana y vuelve a abrir INICIAR-Windows.bat
  pause
  exit /b
)

:bucle
node bot.mjs
if %errorlevel%==0 goto fin
if %errorlevel%==2 goto fin
echo El bot se ha parado. Lo vuelvo a abrir en 5 segundos...
timeout /t 5 >nul
goto bucle

:fin
pause
