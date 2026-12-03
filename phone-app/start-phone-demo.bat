@echo off
REM Starts ONLY the phone app (no database needed) and shows the address for phones.
REM Phones on the same Wi-Fi share one copy of the demo data (phone-app\demo-db.json).
cd /d "%~dp0"
taskkill /FI "WINDOWTITLE eq Frontend - React*" /T /F >nul 2>&1
REM Also stop anything else still using port 3000 (an old npm start)
for /f "tokens=5" %%p in ('netstat -ano ^| findstr ":3000 " ^| findstr LISTENING') do taskkill /PID %%p /T /F >nul 2>&1
timeout /t 2 /nobreak >nul
start "Frontend - React :3000" cmd /k "cd /d "%~dp0" && (if not exist node_modules npm install) && set BROWSER=none && npm start"
echo.
echo ===============================================================
echo   On your phone (same Wi-Fi), open one of these addresses:
echo ===============================================================
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /c:"IPv4"') do for /f "tokens=1" %%b in ("%%a") do echo      http://%%b:3000
echo.
echo   (Use the one that starts with 192.168 or 10.)
echo   If Windows asks about the firewall, click Allow.
echo ===============================================================
pause
