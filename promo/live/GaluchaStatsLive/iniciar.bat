@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Falta instalar Node.js: https://nodejs.org  ^(version LTS^) & pause & exit /b)
if not exist node_modules (echo Instalando por primera vez... & call npm install --omit=dev)
start "" http://localhost:3939/control
node server.mjs
pause
