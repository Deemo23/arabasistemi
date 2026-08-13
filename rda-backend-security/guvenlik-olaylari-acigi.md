# Güvenlik olaylarının loglanmaması — Açık kanıtı

**Tarih:** 2026-08-13  
**Risk:** Medium  
**Kategori:** Logging  
**Kaynak:** `backend-security.md` bulgu #10  
**Konum:** `lib/actions/auth.ts`; `lib/activity-log.ts`; `app/actions/araclar.ts` (`aracVeYetkiKontrol`); `app/api/upload/route.ts`

---

## Özet

İşlem geçmişi (`ActivityLog`) stok / tedarikçi / usta gibi iş olaylarını kaydedebiliyor; **başarısız giriş, yetki reddi ve şüpheli / reddedilen upload** için tanımlı action yok ve ilgili kod yolları `logKaydet` çağırmıyor. Yetki reddi yalnızca `throw new Error("Bu araca erişim yetkiniz yok.")` — panoda iz bırakmıyor. Saldırı veya tarama sonradan fark edilmez.

---

## Statik kanıt (2026-08-13)

```
LogAction_guvenlik_tipleri=false
auth_logKaydet=false
yetki_reddi_log=false
upload_reddi_log=false
yetki_sadece_throw=true
```

| Kontrol | Sonuç |
|---------|--------|
| `GIRIS_BASARISIZ` / `YETKI_REDDI` / `UPLOAD_REDDI` tipleri | Yok |
| Canlı giriş (`lib/actions/auth.ts`) log yazımı | Yok |
| `aracVeYetkiKontrol` log yazımı | Yok (sadece throw) |
| `POST /api/upload` red logu | Yok |

`lib/activity-log.ts` içindeki `LogAction` yalnızca iş operasyonları (araç/stok/tedarikçi/usta).

---

## Veritabanı kanıtı

```
guvenlik_activityLog_sayisi=0
```

`action IN (GIRIS_BASARISIZ, GIRIS_KILITLI, YETKI_REDDI, UPLOAD_REDDI)` için kayıt yok. Brute-force koruması konsola `[giris-koruma ...]` yazsa da bu **panelde / ActivityLog’da görünmez**; kalıcı denetim izi değildir.

---

## Etki

- Yanlış şifre denemeleri işletme geçmişinde yok.
- Başka araca erişim denemesi (yetki reddi) izlenemez.
- Geçersiz / şüpheli dosya yükleme reddi kayda geçmez.
- Olay sonrası “ne zaman, kim, ne denendi?” sorusu cevapsız kalır.

Şifre veya session token loglanmamalı; açık olan bunların eksikliği değil, **güvenlik olayının hiç yazılmaması**.

---

## Beklenen düzeltme

1. `LogAction` + etiketlere güvenlik aksiyonları ekle.  
2. Başarısız / kilitli giriş, yetki reddi, upload reddini `logKaydet` ile yaz (şifre/token yok; IP / neden / hedef id yeter).  
3. Yönetici için **salt okunur**, anlaşılır güvenlik logları ekranı.

---

## Durum

**Açık** — `GUVENLIK_LOG_EKSIK_PROOF=YES`.
