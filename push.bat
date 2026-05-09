@echo off
git add .

git diff --cached --quiet
if not errorlevel 1 (
    echo No changes detected. Make sure you saved your files and try again.
    pause
    exit /b
)

set /p msg="Enter commit message: "
if "%msg%"=="" set msg=quick update
git commit -m "%msg%"
git push origin main