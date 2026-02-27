@echo off
title CityIntel AI - Launcher
color 0A

echo.
echo  ╔════════════════════════════════════════════════════════════╗
echo  ║                                                            ║
echo  ║              CityIntel AI - Smart City Platform            ║
echo  ║                                                            ║
echo  ╚════════════════════════════════════════════════════════════╝
echo.
echo.

:MENU
echo  ┌────────────────────────────────────────────────────────────┐
echo  │                      MAIN MENU                             │
echo  └────────────────────────────────────────────────────────────┘
echo.
echo   [1] Start All Services (Recommended)
echo   [2] Fix Errors and Dependencies
echo   [3] Check System Status
echo   [4] Stop All Services
echo   [5] View Documentation
echo   [6] Exit
echo.
echo  ────────────────────────────────────────────────────────────
echo.

set /p choice="  Enter your choice (1-6): "

if "%choice%"=="1" goto START
if "%choice%"=="2" goto FIX
if "%choice%"=="3" goto CHECK
if "%choice%"=="4" goto STOP
if "%choice%"=="5" goto DOCS
if "%choice%"=="6" goto EXIT

echo.
echo  ERROR: Invalid choice. Please enter 1-6.
echo.
timeout /t 2 >nul
cls
goto MENU

:START
cls
echo.
echo  ┌────────────────────────────────────────────────────────────┐
echo  │              Starting CityIntel AI Services                │
echo  └────────────────────────────────────────────────────────────┘
echo.
call start-all.bat
goto END

:FIX
cls
echo.
echo  ┌────────────────────────────────────────────────────────────┐
echo  │           Fixing Errors and Dependencies                   │
echo  └────────────────────────────────────────────────────────────┘
echo.
call fix-errors.bat
echo.
echo  Press any key to return to menu...
pause >nul
cls
goto MENU

:CHECK
cls
echo.
echo  ┌────────────────────────────────────────────────────────────┐
echo  │                 System Status Check                        │
echo  └────────────────────────────────────────────────────────────┘
echo.
call check-system.bat
echo.
echo  Press any key to return to menu...
pause >nul
cls
goto MENU

:STOP
cls
echo.
echo  ┌────────────────────────────────────────────────────────────┐
echo  │              Stopping All Services                         │
echo  └────────────────────────────────────────────────────────────┘
echo.
echo  Stopping services on ports 3000, 3001, and 8001...
echo.

for /f "tokens=5" %%a in ('netstat -ano ^| find ":3000" ^| find "LISTENING"') do (
    echo  Stopping Backend (Port 3000)...
    taskkill /PID %%a /F >nul 2>&1
)

for /f "tokens=5" %%a in ('netstat -ano ^| find ":3001" ^| find "LISTENING"') do (
    echo  Stopping Frontend (Port 3001)...
    taskkill /PID %%a /F >nul 2>&1
)

for /f "tokens=5" %%a in ('netstat -ano ^| find ":8001" ^| find "LISTENING"') do (
    echo  Stopping AI Service (Port 8001)...
    taskkill /PID %%a /F >nul 2>&1
)

echo.
echo  All services stopped successfully!
echo.
echo  Press any key to return to menu...
pause >nul
cls
goto MENU

:DOCS
cls
echo.
echo  ┌────────────────────────────────────────────────────────────┐
echo  │                    Documentation                           │
echo  └────────────────────────────────────────────────────────────┘
echo.
echo  Available Documentation:
echo.
echo   • QUICK_START.md          - Quick start guide
echo   • HOW_TO_RUN.md           - Detailed setup instructions
echo   • README.md               - Project overview
echo.
echo  Opening QUICK_START.md...
start QUICK_START.md
echo.
echo  Press any key to return to menu...
pause >nul
cls
goto MENU

:EXIT
cls
echo.
echo  ┌────────────────────────────────────────────────────────────┐
echo  │                    Thank You!                              │
echo  └────────────────────────────────────────────────────────────┘
echo.
echo  CityIntel AI - Building Smarter Cities
echo.
timeout /t 2 >nul
exit

:END
echo.
echo  ════════════════════════════════════════════════════════════
echo.
echo  Services are starting in separate windows.
echo  This window will close automatically.
echo.
echo  ════════════════════════════════════════════════════════════
echo.
timeout /t 3 >nul
exit
