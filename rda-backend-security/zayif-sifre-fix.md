# Zayıf şifre politikası — düzeltildi

**Durum:** Kapatıldı  
**Önceki risk:** Medium  
**Kaynak rapor:** `backend-security.md` bulgu 7  
**Kanıt (açık):** `zayifsifre-acigi.md`  
**Tarih:** 13 Ağustos 2026

Usta hesabı oluştururken / güncellerken ve kendi şifre değiştirmede artık:

- **en az 8 karakter**
- **en az bir harf** (`A–Z` / `a–z`)
- **en az bir rakam** (`0–9`)

zorunlu.

---

## 1. Açık neydi? (kısa)

Usta şifresi 4 karakter olabiliyordu (`1234` kabul). Güncellemede `"x"` bile geçiyordu. Kanıt: `ZAYIF_SIFRE_PROOF=YES`.

---

## 2. Düzeltme

Ortak şema `lib/validations.ts`:

```ts
export const SifreSemasi = z
  .string()
  .min(8, "Şifre en az 8 karakter olmalı.")
  .regex(/[A-Za-z]/, "Şifre en az bir harf içermeli.")
  .regex(/[0-9]/, "Şifre en az bir rakam içermeli.");
```

| Yer | Uygulama |
|-----|----------|
| Usta oluştur (`UstaOlusturSemasi` / `UstaEkleFormSchema`) | `SifreSemasi` |
| Usta güncelle (şifre doluysa) | `OpsiyonelSifreSemasi` — boş = değişmez; doluysa aynı kural |
| `sifreDegistir` yeni şifre | `SifreSemasi` |
| Form placeholder’lar | “en az 8 karakter, harf ve rakam” |

Giriş (`GirisSemasi`) bilinçli olarak sadece “boş olmasın” — mevcut hesaplara giriş politikası değil, **yeni şifre belirleme** politikasıdır.

---

## 3. Değişen dosyalar

| Dosya | Değişiklik |
|-------|------------|
| `lib/validations.ts` | `SifreSemasi`, `OpsiyonelSifreSemasi`; usta oluşturma bağlandı |
| `app/actions/ustalar.ts` | Ekle / güncelle şemaları |
| `app/actions/auth.ts` | `yeniSifre: SifreSemasi` |
| `app/panel/ustalar/usta-ekle-formu.tsx` | Placeholder |
| `app/panel/usta-ekle-form.tsx` | Placeholder |
| `app/panel/ustalar/[id]/usta-guncelle-form.tsx` | Placeholder |

Veritabanı migration’ı **yok** (yalnızca validation).

---

## 4. Düzeltme sonrası doğrulama

```
PASS  1234 reddedilir
PASS  abcdefgh reddedilir          (yalnız harf)
PASS  12345678 reddedilir          (yalnız rakam)
PASS  Admin123 kabul
PASS  usta 1234 reddedilir
PASS  usta Admin123 kabul
PASS  guncelle x reddedilir
PASS  guncelle bos OK
PASS  guncelle Admin123 OK
PASS  sifreDegistir 1234 red
PASS  sifreDegistir Admin123 OK
FIX_PROOF=YES
```

---

## 5. Örnekler

| Şifre | Sonuç |
|-------|--------|
| `1234` | Red — kısa |
| `abcdefgh` | Red — rakam yok |
| `12345678` | Red — harf yok |
| `Admin123` | Kabul |
| `a1b2c3d4` | Kabul |

---

## 6. Bilinçli sınırlar

- Özel karakter zorunlu değil (rapor + senin isteğin: 8 + harf + rakam).
- Mevcut zayıf şifreli hesaplar otomatik zorlanmaz; bir sonraki şifre değişiminde yeni kural uygulanır.
- Brute-force kilidi (bulgu 4) ayrı katman; bu düzeltme şifre gücünü artırır.

---

## 7. Sonuç

**Zayıf şifre politikası açığı düzeltildi.**

- Kanıt (açık): `zayifsifre-acigi.md` → `ZAYIF_SIFRE_PROOF=YES`
- Kanıt (kapanış): bu belge → `FIX_PROOF=YES`
- Usta oluşturma: **en az 8 karakter, harf ve rakam zorunlu** — evet, istediğin gibi.
