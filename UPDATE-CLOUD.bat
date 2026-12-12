@echo off
chcp 65001 >nul
echo ============================================================
echo   STUDY STUDIO - CAP NHAT NHANH LEN CLOUD (5 GIAY)
echo   Giu nguyen 100%% du lieu Diary, Note, Chat, Lich tren Cloud
echo ============================================================
echo.
python "%~dp0cloud\deploy-cloud.py" --update-only
echo.
pause
