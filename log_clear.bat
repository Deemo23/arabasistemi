@echo off
echo.
echo ============================================================
echo   UYARI: Bu islem geri alinamaz!
echo   Silinecekler:
echo     - Tum islem gecmisi (ActivityLog)
echo   KORUNANLAR:
echo     - Tum araclar ve parcalar
echo     - Tum stok kalemleri ve alim kayitlari
echo     - Tedarikçiler
echo     - Ustalar
echo     - Admin hesabi ve isyeri bilgileri
echo ============================================================
echo.
set /p ONAY="Devam etmek istiyor musunuz? (evet / hayir): "
if /i not "%ONAY%"=="evet" (
    echo Islem iptal edildi.
    pause
    exit /b
)
echo.
echo Loglar temizleniyor...
type log_clear.sql | npx prisma db execute --stdin
echo.
echo Tamamlandi. Islem gecmisi silindi.
pause