@echo off
SETLOCAL ENABLEDELAYEDEXPANSION

:: ============================================================
::  AI Automation Dashboard — Start All Services
::  Root: D:\Internship\Ai Automation Dashboard
:: ============================================================

SET ROOT=D:\Internship\Ai Automation Dashboard

echo.
echo  ============================================================
echo   AI Automation Dashboard ^| Starting All Services...
echo  ============================================================
echo.

:: ── 1. Upwork Discord Bot (Python) ──────────────────────────
echo [1/4] Starting Upwork Discord Bot...
start "Upwork Discord Bot" cmd /k ^
  "cd /d "%ROOT%\upwork-discord-bot 2\upwork-discord-bot" && python bot.py"

timeout /t 2 /nobreak >nul

:: ── 2. Cron Job (Node) ──────────────────────────────────────
echo [2/4] Starting Cron Job Sync...
start "Cron Job Sync" cmd /k ^
  "cd /d "%ROOT%\cron-job" && node sync.js"

timeout /t 2 /nobreak >nul

:: ── 3. Listing Website (Node) ───────────────────────────────
echo [3/4] Starting Listing Website...
start "Listing Website" cmd /k ^
  "cd /d "%ROOT%\listing-website" && npm start"

timeout /t 2 /nobreak >nul

:: ── 4. Electron Dashboard (Main App) ────────────────────────
echo [4/4] Starting Electron Dashboard...
start "Electron Dashboard" cmd /k ^
  "cd /d "%ROOT%\Github-SEO-upwork-tool-and-platform" && npm start"

echo.
echo  ============================================================
echo   All services launched in separate windows.
echo   Close each window individually to stop a service.
echo  ============================================================
echo.
pause