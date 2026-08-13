@echo off
echo.
echo ============================================================
echo   UYARI: Bu islem geri alinamaz!
echo   Silinecekler:
echo     - Tum araclar ve parcalar
echo     - Tum stok kalemleri ve alim kayitlari
echo     - Tum ustalar (mechanic rollü)
echo     - Tum tedarikçiler
echo     - Tum islem gecmisi
echo   Admin hesabi ve isyeri bilgileri KORUNUR.
echo ============================================================
echo.
set /p ONAY="Devam etmek istiyor musunuz? (evet / hayir): "
if /i not "%ONAY%"=="evet" (
    echo Islem iptal edildi.
    pause
    exit /b
)
echo.
echo Temizleniyor...
type log_clear.sql | npx prisma db execute --stdin
echo.
echo Tamamlandi. Tum veriler silindi.
pause