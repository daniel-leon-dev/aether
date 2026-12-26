@echo off
rem Doble clic aqui despues de cambiar algo en codigo\src: vuelve a crear index.html.
rem Necesita Node.js (https://nodejs.org). La primera vez baja lo que falta de internet.
title Compilar Aether
cd /d "%~dp0codigo"
where node >nul 2>nul || (echo Falta Node.js. Instalalo desde https://nodejs.org y vuelve a abrir esto. & pause & exit /b 1)
if not exist node_modules call npm install
node compilar.mjs
if errorlevel 1 (echo. & echo Hay un error en el codigo: mira el mensaje de arriba.) else (echo. & echo Listo. Abre Jugar.bat para probarlo.)
pause
