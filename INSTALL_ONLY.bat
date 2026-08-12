@echo off
echo ============================================
echo   Loyalty Architect - Installing
echo ============================================
echo.

where node >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Node.js not found.
    echo Download from: https://nodejs.org
    pause & exit /b 1
)
echo Node.js found:
node --version
npm --version

echo.
echo [1/3] Installing backend (no compilation needed)...
cd /d "%~dp0backend"
call npm install --ignore-scripts
if %ERRORLEVEL% NEQ 0 ( echo Backend install failed & pause & exit /b 1 )

echo.
echo [2/3] Seeding demo data...
node src/seed.js

echo.
echo [3/3] Installing frontend...
cd /d "%~dp0frontend"
call npm install
if %ERRORLEVEL% NEQ 0 ( echo Frontend install failed & pause & exit /b 1 )

echo.
echo ============================================
echo  DONE! Now double-click START.bat
echo ============================================
pause
