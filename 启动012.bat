@echo off
setlocal

cd /d "%~dp0"
echo 正在启动 012 本机系统...
echo.

powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\start-local.ps1" %*
set "EXIT_CODE=%ERRORLEVEL%"

echo.
if not "%EXIT_CODE%"=="0" (
  echo 启动失败，错误码：%EXIT_CODE%
) else (
  echo 启动命令已完成。后端：http://127.0.0.1:18012  前端：http://127.0.0.1:18013
)
echo 此窗口可关闭；服务会继续在后台运行。
pause
exit /b %EXIT_CODE%
