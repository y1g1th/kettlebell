@echo off
chcp 65001 >nul
title IRON ATLAS 3D - iPhone Wi-Fi Kurulum Sunucusu
echo ====================================================================
echo   IRON ATLAS 3D - iPhone Tam Ekran Uygulama Kurulum Sunucusu
echo   QR Kodu tarayicida aciliyor... iPhone kameranizla okutun!
echo ====================================================================
cd /d "%~dp0"
if not exist "dist\index.html" (
  echo Ilk kurulum: Uretim paketi hazirlaniyor...
  call npm.cmd run build
)
start "" "http://localhost:5186/?iphone=1"
node tools/serveForIphone.mjs
pause
