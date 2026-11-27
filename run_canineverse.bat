@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ======================================================
echo     Starting Canineverse Full-Stack Server...
echo ======================================================
start http://localhost:3000
npm run dev
