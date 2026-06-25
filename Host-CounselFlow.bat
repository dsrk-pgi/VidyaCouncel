@echo off
setlocal EnableExtensions

cd /d "%~dp0"
title CounselFlow — Host (Production)

where node >nul 2>&1
if errorlevel 1 (
  echo [ERROR] Node.js not found. Run Setup-CounselFlow.bat first.
  pause
  exit /b 1
)

if not exist "backend\.env" (
  echo [ERROR] backend\.env missing. Run Setup-CounselFlow.bat first.
  pause
  exit /b 1
)

if not exist "frontend\dist\index.html" (
  echo Building frontend...
  call npm run build --prefix frontend
  if errorlevel 1 goto :failed
)

echo.
echo Starting CounselFlow on http://localhost:5000
echo Press Ctrl+C to stop.
echo.

pushd backend
call npm start
set "CODE=%ERRORLEVEL%"
popd

if not "%CODE%"=="0" goto :failed
exit /b 0

:failed
echo.
echo [ERROR] CounselFlow failed to start.
pause
exit /b 1
