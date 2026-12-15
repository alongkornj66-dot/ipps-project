@echo off
chcp 65001 >nul
rem Rebuild every ISO 29110 document and the combined PDF from the latest data
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0_เครื่องมือสร้างเอกสาร\update-docs.ps1"
echo.
pause
