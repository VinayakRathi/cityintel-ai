@echo off
echo ========================================
echo Starting CityIntel AI System
echo ========================================
echo.

REM Check if MongoDB is running
echo [1/4] Checking MongoDB...
sc query MongoDB | find "RUNNING" >nul
if errorlevel 1 (
    echo WARNING: MongoDB service not found or not running
    echo Attempting to start MongoDB...
    net start MongoDB 2>nul
    if errorlevel 1 (
        echo.
        echo ERROR: Could not start MongoDB!
        echo Please ensure MongoDB is installed and configured.
        echo.
        echo Installation guide:
        echo 1. Download from: https://www.mongodb.com/try/download/community
        echo 2. Install with "Complete" option
        echo 3. Check "Install MongoDB as a Service"
        echo.
        pause
        exit /b 1
    )
)
echo MongoDB is running ✓
echo.

REM Start AI Service
echo [2/4] Starting AI Service (Port 8001)...
start "AI Service - CityIntel" cmd /k "cd /d "%~dp0ai-service" && echo Starting AI Service... && python main.py"
timeout /t 2 /nobreak >nul
echo AI Service starting... ✓
echo.

REM Start Backend
echo [3/4] Starting Backend API (Port 3000)...
start "Backend API - CityIntel" cmd /k "cd /d "%~dp0backend" && echo Starting Backend... && npm run dev"
timeout /t 2 /nobreak >nul
echo Backend starting... ✓
echo.

REM Start Frontend
echo [4/4] Starting Frontend (Port 3001)...
start "Frontend - CityIntel" cmd /k "cd /d "%~dp0frontend" && echo Starting Frontend... && npm start"
echo Frontend starting... ✓
echo.

echo ========================================
echo All services are starting!
echo ========================================
echo.
echo Three terminal windows have been opened:
echo.
echo 1. AI Service (Port 8001)
echo    - First run may take 1-2 minutes to download models
echo    - Status: http://localhost:8001/health
echo.
echo 2. Backend API (Port 3000)
echo    - Should be ready in 5-10 seconds
echo    - MongoDB connection required
echo.
echo 3. Frontend (Port 3001)
echo    - Will compile and open browser automatically
echo    - Takes 15-30 seconds on first run
echo.
echo ========================================
echo NEXT STEPS:
echo ========================================
echo.
echo 1. Wait for "Compiled successfully!" in Frontend window
echo 2. Browser will open automatically to http://localhost:3001
echo 3. If browser doesn't open, manually visit: http://localhost:3001
echo.
echo Test Accounts:
echo   Admin: admin@cityintel.com / admin123
echo   Citizen: citizen@test.com / citizen123
echo.
echo To stop all services: Close all 3 terminal windows
echo.
echo ========================================
pause
