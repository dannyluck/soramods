@echo off

:: Force redeploy file
echo Redeploy %date% %time% > redeploy.txt

git add .

set /p msg="Enter commit message: "
if "%msg%"=="" set msg=force redeploy

git commit -m "%msg%"
git pull --rebase origin main
git push origin main

pause