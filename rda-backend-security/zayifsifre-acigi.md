# Zayıf şifre politikası — kanıt raporu

**Durum:** Açık doğrulandı (düzeltme öncesi)  
**Risk:** Medium  
**Kategori:** Authentication  
**Kaynak:** `rda-backend-security/backend-security.md` bulgu 7  
**Tarih:** 13 Ağustos 2026  
**Konum:** `lib/validations.ts` `UstaOlusturSemasi`; `app/actions/ustalar.ts`; `app/actions/auth.ts` `sifreDegistir`

Bu belge, kod incelemesi ve Zod şemaları üzerinde yapılan kanıt testinin çıktısıdır. Gerçek kullanıcı hesabı oluşturulmamış / şifre kırılmamıştır. Saldırı adımı yoktur.

---

## 1. Raporun iddiası

> 4 karakterlik usta şifresi brute-force’u pratik kılar. Güncellemede kısa şifre kabul edilir.

İstenen düzeltme (kullanıcı onayıyla): **en az 8 karakter, harf içermeli, rakam içermeli**; usta oluşturma ve güncellemede aynı kural.

---

## 2. Kod kanıtı (statik)

| Yer | Eski kural |
|-----|------------|
| `UstaOlusturSemasi.sifre` | `min(4)` — harf/rakam yok |
| `UstaEkleFormSchema.password` | `min(4)` |
| `UstaGuncelleFormSchema.password` | `optional()` — uzunluk/karmaşıklık yok (`"x"` geçer) |
| `SifreDegistirSchema.yeniSifre` | `min(6)` — harf/rakam yok |

```
STATIC
  usta_olustur_min4=true
  usta_ekle_min4=true
  usta_guncelle_password_optional_no_strength=true
  sifreDegistir_min6=true
  harf_rakam_zorunlu=false
```

---

## 3. Dinamik kanıt (şema kabul testleri)

Zayıf örneklerin mevcut şemalarca kabul edilip edilmediği:

```
DYNAMIC_WEAK_ACCEPTED_BY_CURRENT_SCHEMAS
  "abcd"     → usta oluşturma: KABUL
  "1234"     → usta oluşturma: KABUL
  "abcdefgh" → yalnızca harf, 8 karakter: KABUL (rakam yok)
  "12345678" → yalnızca rakam, 8 karakter: KABUL (harf yok)
  "x"        → usta güncelleme: KABUL

  ornek_1234_ustaOlustur=true
  ornek_x_ustaGuncelle=true
ZAYIF_SIFRE_PROOF=YES
```

**Sonuç:** `1234` ile usta hesabı oluşturulabilir; güncellemede tek karakter `"x"` şifre olarak kabul edilir. Açık **kanıtlandı**.

---

## 4. Etki

Kısa / sadece rakam / sadece harf şifreler çevrimiçi denemeyi kolaylaştırır (özellikle brute-force koruması öncesi). Usta hesabı ele geçince araç, parça ve müşteri verisine erişim riski oluşur.

---

## 5. Güvenli doğrulama notu

Yalnızca validation şemaları test edildi; wordlist veya canlı hesap kırma yok. Düzeltme: `zayif-sifre-fix.md`.
