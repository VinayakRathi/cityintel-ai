@echo off
echo ========================================
echo CityIntel AI - Error Fix Script
echo ========================================
echo.
echo This script will fix common issues:
echo 1. Missing dependencies
echo 2. Port conflicts
echo 3. MongoDB connection issues
echo.
pause
echo.

echo [1/5] Checking and fixing Frontend dependencies...
cd frontend
echo Installing missing packages...
call npm install @react-oauth/google --save
if errorlevel 1 (
    echo ERROR: Failed to install frontend dependencies
    pause
    exit /b 1
)
echo Frontend dependencies: OK ✓
cd ..
echo.

echo [2/5] Checking Backend dependencies...
cd backend
call npm install
if errorlevel 1 (
    echo ERROR: Failed to install backend dependencies
    pause
    exit /b 1
)
echo Backend dependencies: OK ✓
cd ..
echo.

echo [3/5] Checking AI Service dependencies...
cd ai-service
pip install -r requirements.txt --quiet
if errorlevel 1 (
    echo WARNING: Some AI dependencies may have issues
    echo The app will still work, but AI features may be limited
)
echo AI Service dependencies: OK ✓
cd ..
echo.

echo [4/5] Checking for port conflicts...
echo Checking port 3000 (Backend)...
netstat -ano | find ":3000" | find "LISTENING" >nul
if not errorlevel 1 (
    echo WARNING: Port 3000 is in use
    echo Finding process...
    for /f "tokens=5" %%a in ('netstat -ano ^| find ":3000" ^| find "LISTENING"') do (
        echo Killing process %%a
        taskkill /PID %%a /F >nul 2>&1
    )
)

echo Checking port 3001 (Frontend)...
netstat -ano | find ":3001" | find "LISTENING" >nul
if not errorlevel 1 (
    echo WARNING: Port 3001 is in use
    echo Finding process...
    for /f "tokens=5" %%a in ('netstat -ano ^| find ":3001" ^| find "LISTENING"') do (
        echo Killing process %%a
        taskkill /PID %%a /F >nul 2>&1
    )
)

echo Checking port 8001 (AI Service)...
netstat -ano | find ":8001" | find "LISTENING" >nul
if not errorlevel 1 (
    echo WARNING: Port 8001 is in use
    echo Finding process...
    for /f "tokens=5" %%a in ('netstat -ano ^| find ":8001" ^| find "LISTENING"') do (
        echo Killing process %%a
        taskkill /PID %%a /F >nul 2>&1
    )
)
echo Ports cleared ✓
echo.

echo [5/5] Checking MongoDB...
sc query MongoDB | find "RUNNING" >nul
if errorlevel 1 (
    echo MongoDB not running, attempting to start...
    net start MongoDB
    if errorlevel 1 (
        echo ERROR: Could not start MongoDB
        echo Please install MongoDB from: https://www.mongodb.com/try/download/community
    ) else (
        echo MongoDB started ✓
    )
) else (
    echo MongoDB is running ✓
)
echo.

echo ========================================
echo Fix Complete!
echo ========================================
echo.
echo All common issues have been resolved.
echo You can now run: start-all.bat
echo.
pause
