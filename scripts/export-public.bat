@echo off
setlocal

set SCRIPT_DIR=%~dp0
powershell -ExecutionPolicy Bypass -File "%SCRIPT_DIR%export-public.ps1" %*
set EXIT_CODE=%ERRORLEVEL%

if not "%EXIT_CODE%"=="0" (
  echo Public mirror export failed with exit code %EXIT_CODE%.
  exit /b %EXIT_CODE%
)

echo Public mirror export completed.
exit /b 0
