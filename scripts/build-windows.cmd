@echo off
rem Builds the Windows installer on this PC: gets the newest code, installs packages, builds,
rem then opens the folder with the installer. Run it by double-clicking.
cd /d "%~dp0\.."
echo Getting the newest version...
git pull || goto :fail
echo Installing packages...
call npm ci || goto :fail
echo Building (the first time takes 5-15 minutes, later ones about 2)...
call npm run tauri build || goto :fail
explorer "src-tauri\target\release\bundle\nsis"
echo Done. Run the .exe in the window that just opened.
pause
exit /b 0
:fail
echo Something went wrong. Copy the red text above and send it to Claude.
pause
exit /b 1
