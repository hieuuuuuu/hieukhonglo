@echo off
chcp 65001 >nul
echo ============================================================
echo   TAO ICON DESKTOP "Study Studio" (KHONG CHAY NGAM TON RAM)
echo ============================================================
echo.

set "TARGET=%~dp0StudyStudio-App.vbs"
set "ICON=%~dp0favicon.ico"

powershell -NoProfile -Command "$desk=[Environment]::GetFolderPath('Desktop'); $lnk=Join-Path $desk 'Study Studio.lnk'; $s=(New-Object -COM WScript.Shell).CreateShortcut($lnk); $s.TargetPath='wscript.exe'; $s.Arguments='\"%TARGET%\"'; $s.WorkingDirectory='%~dp0'; $s.IconLocation='%ICON%'; $s.Description='Study Studio - On Thi & Tro Ly AI Edward'; $s.Save(); Write-Host ('[OK] Da tao shortcut tai: ' + $lnk)"

echo.
pause
