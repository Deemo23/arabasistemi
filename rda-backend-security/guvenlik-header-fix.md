# Güvenlik header’ları — düzeltildi

**Durum:** Kapatıldı  
**Önceki risk:** Medium  
**Kaynak rapor:** `backend-security.md` bulgu 8  
**Kanıt (açık):** `guvenlik-header-acigi.md`  
**Tarih:** 13 Ağustos 2026  
**Konum:** `next.config.ts`

Bu belge, tarayıcıya gönderilen güvenlik kurallarının (header) nasıl eklendiğini ve doğrulama çıktısını anlatır. HSTS bilerek **yalnızca production**’da açıldı; localhost HTTP bozulmasın diye.

---

## 1. Açık neydi? (kısa)

Yanıtta güvenlik notları yoktu (`nosniff`, frame koruması, CSP, referrer). Kanıt: `HEADER_PROOF=YES` / tüm kritik header’lar `MISSING`.

---

## 2. Düzeltme

`next.config.ts` içine `headers()` eklendi:

| Header | Değer | Ne işe yarar (sade) |
|--------|--------|---------------------|
| `X-Content-Type-Options` | `nosniff` | Tarayıcı dosya tipini yanlış tahmin etmesin |
| `Referrer-Policy` | `same-origin` | Adres bilgisini her yere taşımasın |
| `X-Frame-Options` | `DENY` | Siteyi başka sayfanın içine gömmeyi engelle |
| `Content-Security-Policy` | `frame-ancestors 'none'` + kaynak kuralları | Frame yasağı + içerik kaynak sınırı |
| `Strict-Transport-Security` | production’da | “Bundan sonra sadece HTTPS” — **localde yok** |
| `poweredByHeader: false` | — | `X-Powered-By: Next.js` gizlendi |

CSP’de Next.js’in ihtiyaç duyduğu `unsafe-inline` / `unsafe-eval` (script) ve `unsafe-inline` (style) bilinçli bırakıldı; aksi halde panel kırılırdı. Raporun asıl clickjacking hedefi `frame-ancestors 'none'` + `X-Frame-Options: DENY` ile karşılandı.

---

## 3. Değişen dosya

| Dosya | Değişiklik |
|-------|------------|
| `next.config.ts` | `headers()` + production HSTS + `poweredByHeader: false` |

Migration / DB yok.

---

## 4. Düzeltme sonrası doğrulama

```bash
curl -sI http://localhost:3000/giris
```

```
PRESENT X-Content-Type-Options: nosniff
PRESENT Referrer-Policy: same-origin
PRESENT X-Frame-Options: DENY
PRESENT Content-Security-Policy: frame-ancestors 'none'; default-src 'self'; ...
MISSING strict-transport-security   ← localde beklenen
MISSING x-powered-by                ← bilerek kapatıldı
```

| Kontrol | Beklenen (local) | Gerçek |
|---------|------------------|--------|
| nosniff | Var | Var |
| Referrer-Policy | Var | Var |
| X-Frame-Options | Var | Var |
| CSP frame-ancestors | Var | Var |
| HSTS | Yok | Yok |
| X-Powered-By | Yok | Yok |

`HEADER_FIX_PROOF=YES`

---

## 5. Production notu

Canlıya HTTPS ile çıkınca `NODE_ENV=production` iken otomatik eklenir:

```
Strict-Transport-Security: max-age=63072000; includeSubDomains; preload
```

Local `npm run dev` altında HSTS eklenmez.

---

## 6. Bilinçli sınırlar

- CSP henüz “en sıkı” değil (`unsafe-inline` var); Next App Router ile uyum için. İleride nonce tabanlı CSP sıkılaştırılabilir.
- Header’lar savunma katmanıdır; XSS / upload gibi uygulama açıklarının yerini tutmaz (onlar ayrı kapatıldı).

---

## 7. Sonuç

**Güvenlik header’ları açığı düzeltildi.**

- Kanıt (açık): `guvenlik-header-acigi.md` → header’lar yoktu  
- Kanıt (kapanış): bu belge → localde gerekli header’lar var, HSTS yok (doğru)  
- Arkadaşa özet: “Sunucu artık tarayıcıya ‘bu siteyi başka sayfanın içine gömme, dosya tipini yanlış okuma’ gibi güvenlik notları gönderiyor.”
