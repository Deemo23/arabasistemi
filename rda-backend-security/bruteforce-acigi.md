# Girişte brute-force koruması yok — kanıt raporu

**Durum:** Açık doğrulandı (düzeltme öncesi)  
**Risk:** High (internet planı için)  
**Kategori:** API / Authentication  
**Kaynak:** `rda-backend-security/backend-security.md` bulgu 4  
**Tarih:** 13 Ağustos 2026  
**Konum:** `lib/actions/auth.ts` `girisYap` (canlı form: `app/giris/page.tsx`); aynı mantık `app/actions/auth.ts`

Bu belge, kod incelemesi ve **şifre kırmadan** yapılan başarısız giriş denemeleriyle üretilen kanıttır. Gerçek hesap şifresi denenmemiş, yalnızca bilinen yanlış bir değer kullanılmıştır. Saldırı adımı veya zararlı payload yoktur.

---

## 1. Raporun iddiası

`backend-security.md`:

> Deneme sayısı, yavaşlatma, hesap kilidi, CAPTCHA yok. Hata metni aynı (iyi); hız sınırı yok.

---

## 2. Kod kanıtı (statik)

Canlı giriş `lib/actions/auth.ts` üzerinden:

```ts
export async function girisYap(...) {
  // Zod doğrulama
  const kullanici = await prisma.user.findUnique(...);
  if (!kullanici) return { hata: "..." };
  const sifreDogruMu = await bcrypt.compare(sifre, kullanici.password);
  if (!sifreDogruMu) return { hata: "..." };
  await createSession(...);
  redirect("/panel");
}
```

| Beklenen koruma | Kodda var mı? |
|-----------------|---------------|
| Rate limit (IP / kullanıcı) | Hayır |
| Başarısız deneme sayacı | Hayır |
| Geçici hesap / IP kilidi | Hayır |
| Yavaşlatma / backoff | Hayır |
| CAPTCHA | Hayır |

Kaynak taraması (`rateLimit`, `kilitliMi`, `basarisizDeneme`, `login-rate-limit`): **eşleşme yok** → `STATIC_NO_RATE_LIMIT=YES`.

```
STATIC
  lib/actions/auth.ts_koruma=false
  BRUTEFORCE_GAP=YES
```

---

## 3. Dinamik kanıt (başarısız denemeler)

Yöntem: Mevcut `girisYap` içindeki kimlik doğrulama adımı (kullanıcı bulunur → `bcrypt.compare` yanlış şifreyle) **8 kez** art arda çalıştırıldı. Her denemede:

- Şifre **bilinçli olarak yanlış** (`yanlis-sifre-bruteforce-test`)
- Gerçek şifre tahmin listesi kullanılmadı
- Amaç: “N. denemeden sonra engelleniyor mu?” sorusuna cevap

### Çıktı

```
DYNAMIC_FAILED_ATTEMPTS
  deneme=1 sifreDogru=false engellendi=false ms=104
  deneme=2 sifreDogru=false engellendi=false ms=92
  deneme=3 sifreDogru=false engellendi=false ms=78
  deneme=4 sifreDogru=false engellendi=false ms=78
  deneme=5 sifreDogru=false engellendi=false ms=78
  deneme=6 sifreDogru=false engellendi=false ms=76
  deneme=7 sifreDogru=false engellendi=false ms=75
  deneme=8 sifreDogru=false engellendi=false ms=75

  deneme_sayisi=8
  hepsi_tamamlandi=true
  kilit_devreye_girdi=false
BRUTEFORCE_PROOF=YES
```

**Sonuç:** 8/8 başarısız deneme tamamlandı; hiçbiri kilit veya rate limit ile durdurulmadı. Açık **kanıtlandı**.

---

## 4. Etki

| Etki | Açıklama |
|------|---------|
| Çevrimiçi tahmin | Zayıf şifreler (özellikle 4 karakterlik usta şifreleri) sınırsız denenebilir |
| Hesap ele geçirme | Başarılı tahminde tam panel oturumu |
| Tespit yok | Başarısız girişler güvenlik loguna da yazılmıyor (bulgu 10 ile ilişkili) |

Hata metninin tek tip olması (`Kullanıcı adı veya şifre hatalı.`) iyi bir pratiktir; bu bulguyu kapatmaz.

---

## 5. Güvenli doğrulama notu

Bu kanıt:

- Şifre kırma / wordlist kullanmadan,
- Yalnızca yanlış kimlik bilgisiyle N denemenin engellenip engellenmediğini ölçerek,
- Kaynakta koruma kodu olmadığını göstererek üretildi.

Düzeltme sonrası kapanış: `bruteforce-fix.md`.
