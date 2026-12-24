@echo off
title Frontier
cd /d "%~dp0"
set NODE_OPTIONS=
if not exist "app\runtime\node.exe" goto unpack
"app\runtime\node.exe" "app\launch.mjs"
if errorlevel 1 pause
exit /b

:unpack
echo.
echo   Please unpack the zip file first: right click it, choose "Extract All",
echo   and start "Play Frontier" from the folder that appears.
echo.
pause
