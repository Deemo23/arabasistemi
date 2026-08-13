# Girişte brute-force koruması — düzeltildi

**Durum:** Kapatıldı  
**Önceki risk:** High  
**Kaynak rapor:** `backend-security.md` bulgu 4  
**Kanıt (açık):** `bruteforce-acigi.md`  
**Tarih:** 13 Ağustos 2026  
**Konum:** `lib/login-rate-limit.ts`, `lib/actions/auth.ts`, `app/actions/auth.ts`

Bu belge, brute-force açığının nasıl kapatıldığını, parametreleri ve düzeltme sonrası doğrulamayı anlatır. Şifre kırma veya wordlist kullanımı yoktur.

---

## 1. Açık neydi? (kısa)

`girisYap` başarısız girişleri saymıyor, kilitlemiyor ve yavaşlatmıyordu. 8 art arda yanlış deneme engellenmeden tamamlandı → `BRUTEFORCE_PROOF=YES` (`bruteforce-acigi.md`).

---

## 2. Düzeltme özeti

Raporun istediği: **IP + kullanıcı adına göre rate limit**, N hatadan sonra geçici kilit, mümkünse dummy `bcrypt.compare`.

| İstenen | Uygulama |
|---------|----------|
| Anahtar | `ip:kullaniciAdi` (küçük harf) |
| Eşik | 5 başarısız deneme / 15 dk pencere |
| Kilit | 15 dakika |
| Hata metni | Değişmedi: `Kullanıcı adı veya şifre hatalı.` |
| Dummy bcrypt | Kullanıcı yokken sabit hash ile `compare` (bulgu 12’ye kısmi kapanış) |
| Her iki giriş yolu | `lib/actions/auth.ts` (canlı) + `app/actions/auth.ts` |

---

## 3. Yeni modül — `lib/login-rate-limit.ts`

Bellek içi sayaç (tek Next.js process / localhost için uygun):

```ts
girisRateLimitAnahtari(ip, kullaniciAdi)
girisKilitliMi(anahtar)
basarisizGirisKaydet(anahtar)   // 5. denemede kilitBitis set eder
girisDenemeleriniSifirla(anahtar) // başarılı girişte
```

Sabitler:

- `maxBasarisiz = 5`
- `pencereMs = 15 * 60 * 1000`
- `kilitMs = 15 * 60 * 1000`

---

## 4. `girisYap` akışı (yeni)

```
FormData
  → Zod
  → anahtar = ip:kullaniciAdi
  → kilitli mi? → aynı genel hata, bcrypt yok
  → findUnique
  → bcrypt.compare(sifre, user.password ?? DUMMY_HASH)
  → yanlış / yok → basarisizGirisKaydet → aynı hata
  → doğru → denemeleri sıfırla → createSession → redirect
```

IP kaynağı: `x-forwarded-for` (ilk adres) veya `x-real-ip`, yoksa `unknown`.

---

## 5. Değişen dosyalar

| Dosya | Rol |
|-------|-----|
| `lib/login-rate-limit.ts` | **Yeni** — rate limit + dummy hash |
| `lib/actions/auth.ts` | Canlı giriş formu; kilit + dummy bcrypt |
| `app/actions/auth.ts` | İkinci `girisYap` kopyası aynı koruma |

UI değişmedi; hata mesajı bilerek aynı bırakıldı (kullanıcı varlığı sızdırılmaz).

---

## 6. Düzeltme sonrası doğrulama

Rate limit modülüyle 5+2 deneme simülasyonu (şifre yok, yalnızca sayaç/kilit):

```
FIX_VERIFY
  maxBasarisiz=5
  deneme=1 onceKilit=false sonraKilit=false sayac=1
  deneme=2 onceKilit=false sonraKilit=false sayac=2
  deneme=3 onceKilit=false sonraKilit=false sayac=3
  deneme=4 onceKilit=false sonraKilit=false sayac=4
  deneme=5 onceKilit=false sonraKilit=true sayac=5
  deneme=6 onceKilit=true sonraKilit=true sayac=5
  deneme=7 onceKilit=true sonraKilit=true sayac=5

  5._denemede_kilit=true
  6._deneme_engellendi=true
FIX_PROOF=YES
```

| Senaryo | Beklenen | Gerçek |
|---------|----------|--------|
| 1–4. başarısız | Kilit yok | Kilit yok |
| 5. başarısız | Kilit açılır | Kilit açıldı |
| 6.+ | İstek başında engel | Engellendi |
| Typecheck | Temiz | Geçti |

---

## 7. Elle panel kontrolü (isteğe bağlı)

1. `/giris` açın.
2. Bilinen kullanıcı + **bilinçli yanlış** şifre ile 5 kez deneyin.
3. 6. denemede de aynı genel hata görünür; doğru şifre bile kilit süresince reddedilir (bilinçli trade-off: kilit mesajı ayrı sızdırılmaz).
4. 15 dk sonra veya process restart sonrası sayaç sıfırlanır (bellek içi).

Gerçek şifreyi deneme listesine koymayın; amaç kilidin devreye girmesidir.

---

## 8. Bilinçli sınırlar

- **Bellek içi store:** `next dev` hot reload veya çok instance (birden fazla Node) sayacı paylaşmaz. Production’da Redis / DB tablosu önerilir.
- **Proxy arkası:** `x-forwarded-for` güvenilir reverse proxy ile set edilmeli; aksi halde IP `unknown`’a düşebilir ve anahtarlar birleşir.
- **Kilit mesajı ayrı değil:** Kullanıcı “hesabınız kilitli” görmez; bu, enumeration’ı azaltır ama UX olarak belirsizdir.
- **CAPTCHA yok:** Raporda opsiyoneldi; rate limit + kilit bu bulgu için yeterli kabul edildi.
- **Başarısız giriş audit log’u** hâlâ yok (`backend-security.md` bulgu 10).
- Zayıf şifre politikası (bulgu 7) ayrı konu; bu düzeltme deneme hızını sınırlar, şifre gücünü artırmaz.

---

## 9. Sonuç

**Girişte brute-force koruması açığı düzeltildi.**

- Kanıt (açık): `bruteforce-acigi.md` → `BRUTEFORCE_PROOF=YES`
- Kanıt (kapanış): bu belge → `FIX_PROOF=YES`
- 5 başarısız denemeden sonra 15 dk kilit; IP + kullanıcı adı anahtarlı; her iki `girisYap` korumalı.
