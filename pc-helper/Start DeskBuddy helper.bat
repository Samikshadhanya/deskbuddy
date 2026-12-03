@echo off
title DeskBuddy helper
where python >/dev/null 2>nul
if %errorlevel%==0 (python "%~dp0deskbuddy_helper.py") else (py "%~dp0deskbuddy_helper.py")
pause
