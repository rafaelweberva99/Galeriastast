#!/bin/bash
cd "$(dirname "$0")"
command -v node >/dev/null || { echo "Falta instalar Node.js: https://nodejs.org (versión LTS)"; read -p "Enter para salir"; exit 1; }
[ -d node_modules ] || { echo "Instalando por primera vez..."; npm install --omit=dev; }
open http://localhost:3939/control
node server.mjs
