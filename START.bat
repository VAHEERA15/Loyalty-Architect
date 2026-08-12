@echo off
echo ============================================
echo   Loyalty Architect - Starting Servers
echo ============================================

where node >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Node.js not found. Run INSTALL_ONLY.bat first.
    pause & exit /b 1
)

:: Start backend
start "Backend - Loyalty Architect" cmd /k "cd /d "%~dp0backend" && node src/index.js"

:: Wait then start frontend
timeout /t 3 /nobreak >nul
start "Frontend - Loyalty Architect" cmd /k "cd /d "%~dp0frontend" && npm run dev"

:: Open browser
timeout /t 5 /nobreak >nul
start "" "http://localhost:5173"

echo.
echo Servers started!
echo Backend  : http://localhost:3001
echo Frontend : http://localhost:5173
echo Login    : demo@acme.com / demo1234
echo.
echo You can close this window.
timeout /t 5 /nobreak >nul
