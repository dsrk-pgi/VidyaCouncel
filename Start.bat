@echo off
setlocal EnableExtensions EnableDelayedExpansion

cd /d "%~dp0"

title CounselFlow - CNET-2026

where node >nul 2>&1
if errorlevel 1 (
  echo [ERROR] Node.js is not installed or not on PATH.
  echo Install Node.js from https://nodejs.org/ and try again.
  pause
  exit /b 1
)

if not exist "backend\.env" (
  if exist "backend\.env.example" (
    echo Creating backend\.env from example...
    copy /Y "backend\.env.example" "backend\.env" >nul
  ) else (
    echo [ERROR] backend\.env missing. Run Setup-CounselFlow.bat first.
    pause
    exit /b 1
  )
)

echo.
echo Preparing to start CounselFlow...
echo.

echo Checking MongoDB...
sc query MongoDB >nul 2>&1
if not errorlevel 1 (
  sc query MongoDB | findstr /I "RUNNING" >nul 2>&1
  if errorlevel 1 (
    echo   Starting MongoDB service...
    net start MongoDB >nul 2>&1
    if errorlevel 1 (
      echo   [WARN] Could not start MongoDB service. Ensure MongoDB is running.
    ) else (
      echo   MongoDB service started.
    )
  ) else (
    echo   MongoDB service is running.
  )
) else (
  echo   MongoDB Windows service not found — ensure mongod is running locally.
)

echo.
echo Freeing ports 5000 and 5173 if already in use...
call :FreePort 5000
call :FreePort 5173
echo.

if not exist "node_modules\" (
  echo Installing root dependencies...
  call npm install
  if errorlevel 1 goto :failed
)

if not exist "backend\node_modules\" (
  echo Installing backend dependencies...
  pushd backend
  call npm install
  if errorlevel 1 goto :failed
  popd
)

if not exist "frontend\node_modules\" (
  echo Installing frontend dependencies...
  pushd frontend
  call npm install
  if errorlevel 1 goto :failed
  popd
)

echo.
echo Starting CounselFlow (development mode)...
echo   API:  http://localhost:5000
echo   UI:   http://localhost:5173
echo   Admin login: http://localhost:5173/admin/login  (password in backend\.env)
echo.
echo Press Ctrl+C to stop both servers.
echo.

call npm run dev
if errorlevel 1 goto :failed

exit /b 0

:FreePort
set "TARGET_PORT=%~1"
set "FOUND=0"
for /f "tokens=5" %%a in ('netstat -ano 2^>nul ^| findstr ":%TARGET_PORT% " ^| findstr "LISTENING"') do (
  set "FOUND=1"
  echo   Stopping stale process on port %TARGET_PORT% ^(PID %%a^)...
  taskkill /PID %%a /F >nul 2>&1
)
if "!FOUND!"=="0" echo   Port %TARGET_PORT% is free.
exit /b 0

:failed
echo.
echo [ERROR] CounselFlow failed to start.
echo.
echo Tips:
echo   - Port in use? Close other CounselFlow windows or run this script again.
echo   - MongoDB down? Start the MongoDB service, then retry.
echo   - Single-port hosting? Use Host-CounselFlow.bat instead.
echo.
pause
exit /b 1
