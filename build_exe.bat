@echo off
setlocal
cd /d "%~dp0"

echo ============================================
echo   Scribzen.exe Builder
echo ============================================
echo.

set "PY_CMD="
py -3 --version >nul 2>&1 && set "PY_CMD=py -3"
if "%PY_CMD%"=="" (
    python --version >nul 2>&1 && set "PY_CMD=python"
)

if "%PY_CMD%"=="" (
    echo [ERROR] Python 3.8+ was not found.
    echo Please install Python from https://www.python.org/downloads/
    pause
    exit /b 1
)

echo [1/4] Creating temporary build environment...
%PY_CMD% -m venv .venv_build
if errorlevel 1 (
    echo [ERROR] Failed to create virtual environment.
    pause
    exit /b 1
)

echo [2/4] Installing PyInstaller...
".venv_build\Scripts\python.exe" -m pip install --upgrade pip pyinstaller
if errorlevel 1 (
    echo [ERROR] Failed to install PyInstaller.
    rmdir /s /q .venv_build 2>nul
    pause
    exit /b 1
)

echo [3/4] Building Scribzen.exe...
".venv_build\Scripts\pyinstaller.exe" --onefile --noconsole --clean --name Scribzen --add-data "static;static" server.py
if errorlevel 1 (
    echo [ERROR] PyInstaller build failed.
    rmdir /s /q .venv_build 2>nul
    pause
    exit /b 1
)

echo [4/4] Cleaning up temporary files...
copy /y "dist\Scribzen.exe" "Scribzen.exe" >nul
rmdir /s /q build 2>nul
rmdir /s /q dist 2>nul
rmdir /s /q .venv_build 2>nul
del /q Scribzen.spec 2>nul

echo.
echo ============================================
echo   SUCCESS! Created: Scribzen.exe
echo ============================================
pause
