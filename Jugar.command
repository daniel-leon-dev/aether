#!/bin/bash
# Doble clic aqui para jugar a Aether en Mac (en Windows, Jugar.bat).
# Prepara el 1 contra 1 por wifi y abre el juego en su propia ventana, con su perfil aparte.
# Tu oro y tus armas se guardan en ese perfil: abre el juego siempre desde aqui.
cd "$(dirname "$0")" || exit 1
JUEGO="$PWD/index.html"
PERFIL="$HOME/Library/Application Support/JuegoAether"
export PATH="$PATH:/opt/homebrew/bin:/usr/local/bin"

if command -v node >/dev/null; then
  # se cierra solo al cerrar el juego; si ya hay uno en marcha, este no hace nada
  nohup node codigo/red/servidor.mjs >/dev/null 2>&1 &
else
  echo "Falta Node.js: puedes jugar, pero no al 1 contra 1. Se instala desde https://nodejs.org"
fi

for NAV in "Google Chrome" "Microsoft Edge"; do
  for APPS in /Applications "$HOME/Applications"; do
    if [ -d "$APPS/$NAV.app" ]; then
      URL="file://$(printf '%s' "$JUEGO" | sed 's/%/%25/g; s/ /%20/g; s/#/%23/g; s/?/%3F/g')"
      open -na "$APPS/$NAV.app" --args --app="$URL" --user-data-dir="$PERFIL" --no-first-run --no-default-browser-check --start-maximized
      exit 0
    fi
  done
done
echo "No encuentro Chrome ni Edge. Abro el juego en tu navegador."
open "$JUEGO"
