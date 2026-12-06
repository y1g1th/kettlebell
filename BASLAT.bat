@echo off
chcp 65001 >nul
title IRON ATLAS 3D - Gercek Anatomi & Kettlebell Antrenor Studyosu
echo ====================================================================
echo   IRON ATLAS 3D - Gercek BodyParts3D Anatomi & Kettlebell Egitmeni
echo   Tarayicinizda http://localhost:5185 aciliyor...
echo ====================================================================
cd /d "%~dp0"
start "" "http://localhost:5185"
call npm.cmd run dev
pause
