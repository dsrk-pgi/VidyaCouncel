@echo off
setlocal EnableExtensions

cd /d "%~dp0"
title CounselFlow — Computer Setup

echo.
echo  ============================================================
echo   CounselFlow — Prepare This Computer
echo   Installs dependencies, MongoDB check, env, build, firewall
echo  ============================================================
echo.

:: Prefer PowerShell 5+ for setup script
where powershell >nul 2>&1
if errorlevel 1 (
  echo [ERROR] PowerShell is required but was not found.
  pause
  exit /b 1
)

:: Run setup; bypass execution policy for this script only
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\Setup-CounselFlow.ps1"
set "EXIT_CODE=%ERRORLEVEL%"

echo.
if not "%EXIT_CODE%"=="0" (
  echo Setup finished with errors. See messages above.
) else (
  echo Setup finished successfully.
)
echo.
pause
exit /b %EXIT_CODE%
