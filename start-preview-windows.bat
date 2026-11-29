@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Please install Node.js first: https://nodejs.org  ^(LTS version^)
  start https://nodejs.org
  pause
  exit /b
)
if not exist node_modules (
  echo Installing packages ^(first time only, takes 1-2 minutes^)...
  call npm install
)
echo.
echo Live preview: http://localhost:5173
echo Edit files in src\customize and save - the browser updates automatically.
echo Phone/tablet frames: http://localhost:5173/devices.html
echo Real phone on the same Wi-Fi: open the "Network:" address shown below.
echo Close this window to stop the preview.
echo.
call npm run edit
pause
