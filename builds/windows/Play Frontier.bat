@echo off
title Frontier
cd /d "%~dp0"
set NODE_OPTIONS=
set FRONTIER_BAT=%~f0
if not exist "app\runtime\node.exe" goto unpack
if not exist "app\launch.mjs" goto unpack
"app\runtime\node.exe" --version >nul 2>nul && goto play

echo.
echo   Windows does not let the game start. What it says:
echo.
"app\runtime\node.exe" --version
echo.
echo   It needs a 64-bit Windows 10 or 11. This is:
ver
echo   %PROCESSOR_ARCHITECTURE% %PROCESSOR_ARCHITEW6432%
echo.
echo   If a virus scanner has blocked   app\runtime\node.exe   please allow it.
echo   Otherwise send a picture of this window to whoever gave you the game.
echo.
whoami /groups | find "S-1-16-12288" >nul && goto end
choice /c YN /m "  Try once more as administrator"
if errorlevel 2 exit /b 1
powershell -NoProfile -Command "Start-Process -FilePath $env:FRONTIER_BAT -Verb RunAs"
exit /b 0

:end
pause
exit /b 1

:play
"app\runtime\node.exe" "app\launch.mjs" && exit /b 0
echo.
pause
exit /b 1

:unpack
echo.
echo   Some files of the game are missing beside this one.
echo   If you opened it inside the zip file: right click the zip, choose "Extract All",
echo   and start "Play Frontier" from the folder that appears.
echo.
pause
exit /b 1
