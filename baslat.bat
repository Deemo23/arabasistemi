@echo off
chcp 65001 > nul
title Tamirci Paneli
cd /d "%~dp0"

echo =============================================
echo   Tamirci Paneli baslatiliyor, lutfen bekleyin...
echo =============================================

echo Eski takili sunucu varsa temizleniyor...
powershell -NoProfile -ExecutionPolicy Bypass -Command "$root=(Resolve-Path '.').Path; Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -and $_.CommandLine -like '*next*dev*' -and $_.CommandLine -like ('*' + $root + '*') } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }; Get-NetTCPConnection -LocalPort 3000 -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -Unique | ForEach-Object { Stop-Process -Id $_ -Force -ErrorAction SilentlyContinue }"

if exist ".next\dev\lock" del /f /q ".next\dev\lock" > nul 2> nul

start "Tamirci Paneli Sunucusu" cmd /k "npm run dev -- --port 3000"

echo Site hazir olana kadar bekleniyor...
powershell -NoProfile -ExecutionPolicy Bypass -Command "$ok=$false; for($i=0; $i -lt 40; $i++){ try { $r=Invoke-WebRequest -Uri 'http://localhost:3000/giris' -UseBasicParsing -TimeoutSec 2; if($r.StatusCode -eq 200){ $ok=$true; break } } catch { Start-Sleep -Seconds 1 } }; if(-not $ok){ Write-Host 'Site henuz cevap vermedi. Sunucu penceresinde hata olup olmadigini kontrol edin.'; exit 1 }"

if errorlevel 1 (
  pause
  exit /b 1
)

start "" "http://localhost:3000/"

echo Tarayici acildi. Bu pencereyi kapatabilirsiniz.
echo Siteyi durdurmak icin acilan "Tamirci Paneli Sunucusu" penceresini kapatin.
pause > nul
