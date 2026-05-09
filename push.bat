@echo off
git add .

set /p msg="Enter commit message: "
if "%msg%"=="" set msg=quick update
git commit --allow-empty -m "%msg%"
git push origin main