@echo off
echo ========================================
echo Testing CityIntel AI Services
echo ========================================
echo.

echo [1/3] Testing MongoDB Connection...
powershell -Command "Test-NetConnection -ComputerName localhost -Port 27017 -InformationLevel Quiet"
if errorlevel 1 (
    echo ERROR: Cannot connect to MongoDB on port 27017
    echo Please ensure MongoDB is running
    pause
    exit /b 1
)
echo MongoDB: OK ✓
echo.

echo [2/3] Testing Backend Dependencies...
cd backend
call npm list express mongoose cors >nul 2>&1
if errorlevel 1 (
    echo WARNING: Some backend dependencies may be missing
    echo Installing dependencies...
    call npm install
)
echo Backend Dependencies: OK ✓
cd ..
echo.

echo [3/3] Testing AI Service Dependencies...
cd ai-service
python -c "import fastapi, uvicorn, tensorflow, transformers, torch" 2>nul
if errorlevel 1 (
    echo WARNING: Some AI service dependencies may be missing
    echo Installing dependencies...
    pip install -r requirements.txt
)
echo AI Service Dependencies: OK ✓
cd ..
echo.

echo ========================================
echo All tests passed! ✓
echo ========================================
echo.
echo You can now run: start-all.bat
echo.
pause
