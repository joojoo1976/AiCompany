@echo off
setlocal
cd /d "%~dp0"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\start-command-center.ps1"
if errorlevel 1 goto :fail
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\start-n8n.ps1"
if errorlevel 1 goto :fail
start "" http://127.0.0.1:55005/
echo AI Company is running: http://127.0.0.1:55005/  (n8n: http://127.0.0.1:5678/)
exit /b 0
:fail
echo Failed to start AI Company services. See logs\command-center\stderr.log and logs\n8n\stderr.log
exit /b 1
