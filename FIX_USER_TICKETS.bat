@echo off
echo ========================================
echo Fix User Tickets Issue
echo ========================================
echo.
echo This script will:
echo 1. Debug the issue
echo 2. Fix citizenId format in all tickets
echo 3. Show summary
echo.
pause

cd backend

echo.
echo ========================================
echo Step 1: Debugging...
echo ========================================
node debug-user-tickets.js

echo.
echo ========================================
echo Step 2: Fixing citizenId formats...
echo ========================================
node fix-citizen-ids.js

echo.
echo ========================================
echo Done!
echo ========================================
echo.
echo Next steps:
echo 1. Restart your backend server
echo 2. Logout and login again in the browser
echo 3. Go to "Track Tickets" page
echo 4. Click "Load All My Tickets"
echo.
echo Your tickets should now appear!
echo.
pause
