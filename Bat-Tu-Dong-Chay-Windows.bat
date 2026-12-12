@echo off
chcp 65001 >nul
echo ============================================================
echo   STUDY STUDIO - CAI TU DONG CHAY NGAM + MO CONG CHO ANDROID
echo ============================================================
echo.

set "STARTUP=%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup"
set "TARGET=%~dp0StudyStudio-Silent.vbs"

echo [1/2] Dang tao phim tat tu dong chay ngam khi mo Windows...
powershell -NoProfile -Command "$s=(New-Object -COM WScript.Shell).CreateShortcut('%STARTUP%\StudyStudio.lnk'); $s.TargetPath='wscript.exe'; $s.Arguments='\"%TARGET%\"'; $s.WorkingDirectory='%~dp0'; $s.IconLocation='%~dp0favicon.ico'; $s.Save()"
echo       Xong! Tu gio bat may tinh len la Study Studio tu chay ngam (khong hien cua so den).
echo.

echo [2/2] Mo cong 8765 trong Windows Firewall de dien thoai Android ket noi qua Wi-Fi...
netsh advfirewall firewall delete rule name="Study Studio LAN 8765" >nul 2>&1
netsh advfirewall firewall add rule name="Study Studio LAN 8765" dir=in action=allow protocol=TCP localport=8765 >nul 2>&1
if %errorlevel%==0 (
  echo       Da mo cong 8765 thanh cong!
) else (
  echo       LUU Y: De mo Firewall cho dien thoai Android ket noi qua Wi-Fi,
  echo       hay CHUOT PHAI vao file nay chon "Run as administrator" 1 lan nhe!
)
echo.
pause
