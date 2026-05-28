@echo off
title SonicVault Server
cd /d "d:\sonicvault-complete\sonicvault-web"

REM Check if dist folder exists
if not exist "dist\index.html" (
    echo [SonicVault] Building app for the first time...
    call npm run build
)

echo [SonicVault] Starting server on http://localhost:5173
start "" "http://localhost:5173"
npx serve dist -l 5173 --no-clipboard
