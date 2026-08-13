# Güvenlik olaylarının loglanmaması — düzeltildi

**Durum:** Kapatıldı  
**Önceki risk:** Medium  
**Kaynak rapor:** `backend-security.md` bulgu #10  
**Kanıt (açık):** `guvenlik-olaylari-acigi.md`  
**Tarih:** 13 Ağustos 2026  

Bu belge, güvenlik olaylarının nasıl kalıcı ve anlaşılır şekilde kaydedildiğini, panodaki salt okunur ekranı ve doğrulama çıktısını anlatır. Saldırı adımı yoktur; şifre/token örnekleri yoktur.

---

## 1. Açık neydi? (kısa)

`ActivityLog` iş operasyonları (stok, tedarikçi, usta) için vardı; **başarısız giriş, yetki reddi, upload reddi** için action yoktu ve ilgili kod yolları log yazmıyordu. Yetki reddi yalnızca `throw new Error(...)`.

Kanıt: `guvenlik-olaylari-acigi.md` → `GUVENLIK_LOG_EKSIK_PROOF=YES`, `guvenlik_activityLog_sayisi=0`.

---

## 2. Düzeltme özeti

| Olay | Action | Nerede yazılır |
|------|--------|----------------|
| Yanlış şifre (bilinen hesap) | `GIRIS_BASARISIZ` | `lib/actions/auth.ts`, `app/actions/auth.ts` |
| Kilitliyken giriş | `GIRIS_KILITLI` | aynı |
| Araç yetki reddi | `YETKI_REDDI` | `app/actions/araclar.ts` → `aracVeYetkiKontrol` |
| Upload / şüpheli dosya | `UPLOAD_REDDI` | `app/api/upload/route.ts`, GET uploads, geçersiz `photoUrl` |

Hepsi `entity: "Security"` ile `guvenlikLogKaydet` üzerinden gider. **Şifre, hash, session token detail’e yazılmaz**; tipik detail: `IP: … · Yanlış şifre`.

Bilinmeyen kullanıcı adı (hesap yok) için işletme bağlanamadığından ActivityLog yazılmaz; rate-limit konsol koruması devam eder. Bilinen hesaba yanlış şifre / kilit loglanır.

---

## 3. Kod değişiklikleri

### 3.1 `lib/activity-log.ts`

- Yeni tipler: `GIRIS_BASARISIZ`, `GIRIS_KILITLI`, `YETKI_REDDI`, `UPLOAD_REDDI`
- `guvenlikLogKaydet(...)` — güvenlik olayları için sarmalayıcı
- `LOG_ETIKET` + `GUVENLIK_ACIKLAMA` — panelde Türkçe, anlaşılır metinler

### 3.2 Giriş

Başarısız ve kilitli dallarda, kullanıcı DB’de varsa `guvenlikLogKaydet` çağrılır.

### 3.3 Yetki reddi

`aracVeYetkiKontrol` throw etmeden önce işletme + kullanıcı + hedef araç bilgisiyle log yazar (plaka veya “bilinmeyen-arac”).

### 3.4 Upload

- Boş dosya, boyut aşımı, tanınmayan içerik → `UPLOAD_REDDI`
- Geçersiz / şüpheli dosya adı ile GET → `UPLOAD_REDDI`
- `parcaEkle` içinde izin verilmeyen `photoUrl` → `UPLOAD_REDDI`

---

## 4. Salt okunur güvenlik logları ekranı

**URL:** `/panel/guvenlik-loglari` (yalnızca `ADMIN`)

- Menü: **Güvenlik Logları** (Finans grubu + mobil “Güvenlik”)
- Liste: Türkçe başlık, kısa açıklama, hedef, IP/neden, ilgili kullanıcı, zaman
- Filtre: Tümü / Başarısız giriş / Kilitli / Yetki reddi / Yükleme reddi
- **Sil, düzenle, dışa aktar butonu yok** — salt okunur denetim izi
- İşlem Geçmişi (`/panel/gecmis`) `entity: Security` kayıtlarını hariç tutar; güvenlik buraya karışmaz; geçmiş sayfasından güvenlik sayfasına link vardır

---

## 5. Düzeltme sonrası doğrulama (2026-08-13)

```
STATIC_AFTER
  auth_guvenlikLog=true
  yetki_log=true
  upload_log=true
  sil_butonu_yok=true

DYNAMIC
  once=0 sonra=3 delta=3
  (GIRIS_BASARISIZ, YETKI_REDDI, UPLOAD_REDDI yazıldı; şifre detail’de yok)

GUVENLIK_LOG_FIXED=YES

E2E_LOGIN_FAIL_LOG
  action=GIRIS_BASARISIZ
  detail=IP: 127.0.0.1 · Yanlış şifre
  sifre_veya_hash_sizdi=false
  LOGIN_FAIL_LOG_OK=YES
```

Doğrulama amaçlı geçici kayıtlar test sonunda silindi.

| Kontrol | Açıkken | Sonra |
|---------|---------|--------|
| Güvenlik action tipleri | yok | var |
| Başarısız giriş ActivityLog | yok | var (bilinen hesap) |
| Yetki reddi log | yok | var |
| Upload reddi log | yok | var |
| Yönetici salt okunur UI | yok | `/panel/guvenlik-loglari` |

---

## 6. Regresyon / kullanım notları

- Yönetici: panel → **Güvenlik Logları** ile olayları okur.
- Yanlış şifre denemesi (admin hesabı) → “Başarısız giriş denemesi” satırı.
- Usta yetkisiz araca dokunursa → “Yetkisiz erişim denemesi”.
- Geçersiz dosya yükleme → “Dosya yükleme reddedildi”.
- Log yazma hatası ana işlemi bozmaz (`logKaydet` try/catch).

---

## 7. Sonuç

| Alan | Değer |
|------|--------|
| Bulgu | Güvenlik olayları loglanmıyor |
| Önceki kanıt | `GUVENLIK_LOG_EKSIK_PROOF=YES` |
| Düzeltme | `guvenlikLogKaydet` + 4 action + salt okunur sayfa |
| Retest | `GUVENLIK_LOG_FIXED=YES`, `LOGIN_FAIL_LOG_OK=YES` |
| Durum | **Düzeltildi** |

`backend-security.md` bulgu #10 bu düzeltmeyle kapatılmış kabul edilir.
