@echo off
rem Doble clic aqui para jugar a Aether.
rem Se abre en una ventana propia de Edge o Chrome con su perfil aparte,
rem y pide a Windows que use la grafica potente (NVIDIA) en vez de la integrada.
rem Tu oro y tus armas se guardan en ese perfil: abre el juego siempre desde aqui.
rem Prepara tambien el 1 contra 1 por wifi (node, sin ventana). Se cierra solo al cerrar el juego
rem y no abre nada a la red hasta que entras en "1 contra 1" en el menu.
set "RED=%~dp0codigo\red\servidor.mjs"
where node >nul 2>nul && start "" /min powershell -NoProfile -WindowStyle Hidden -Command "Start-Process node -WindowStyle Hidden -ArgumentList ([char]34 + $env:RED + [char]34)"
set "OPC=--force_high_performance_gpu --no-first-run --no-default-browser-check --start-maximized"
set "PERFIL=%LOCALAPPDATA%\JuegoAether"
set "JUEGO=%~dp0index.html"
set "JUEGO=file:///%JUEGO:\=/%"
set "NAV=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
if not exist "%NAV%" set "NAV=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not exist "%NAV%" (
  start "" "%~dp0index.html"
  exit /b
)
start "" "%NAV%" --app="%JUEGO%" --user-data-dir="%PERFIL%" %OPC%
