@echo off
chcp 65001 >nul
set "PYTHONUTF8=1"
set "A=%APPDATA%\DZRT"
set "PY=%A%\tgenv\Scripts\python.exe"
if exist "%PY%" goto run
where py >nul 2>nul && (py -3 -m venv "%A%\tgenv") || (python -m venv "%A%\tgenv")
if not exist "%PY%" (
  echo Python 3 is required. Install it from https://www.python.org/downloads/ then run this again.
  pause
  exit /b 1
)
:run
"%PY%" -c "import telethon" 2>nul || "%PY%" -m pip install -q telethon cryptg
"%PY%" "%~dp0tg_login.py"
pause
