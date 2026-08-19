@echo off
setlocal

set "ROOT=%~dp0"
pushd "%ROOT%"
if errorlevel 1 (
  echo Could not open project directory: %ROOT%
  pause
  exit /b 1
)

"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -File "%ROOT%scripts\start-local.ps1" %*
set "EXIT_CODE=%ERRORLEVEL%"

if not "%EXIT_CODE%"=="0" (
  echo Startup failed. Exit code: %EXIT_CODE%
) else (
  echo Backend: http://127.0.0.1:18012
  echo Frontend: http://127.0.0.1:18013
)
echo The services continue running after this window is closed.
pause
popd
exit /b %EXIT_CODE%
