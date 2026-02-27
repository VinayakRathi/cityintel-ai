@echo off
echo ========================================
echo Strict Municipal Complaint Processor
echo ========================================
echo.

cd ai-service

echo Checking Python installation...
python --version
if errorlevel 1 (
    echo ERROR: Python is not installed or not in PATH
    pause
    exit /b 1
)

echo.
echo Installing dependencies...
pip install -r requirements_strict_processor.txt

echo.
echo ========================================
echo Starting Strict Processor Service
echo Port: 8006
echo ========================================
echo.
echo Service will start in 3 seconds...
timeout /t 3 /nobreak > nul

python strict_complaint_processor.py

pause
