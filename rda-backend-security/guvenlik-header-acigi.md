# Güvenlik header’ları yok — kanıt raporu

**Durum:** Açık doğrulandı (düzeltme öncesi)  
**Risk:** Medium  
**Kategori:** Configuration  
**Kaynak:** `rda-backend-security/backend-security.md` bulgu 8  
**Tarih:** 13 Ağustos 2026  
**Konum:** `next.config.ts` (boş); yanıt header’ları

Bu belge, canlı `http://localhost:3000/giris` yanıt başlıklarının incelenmesiyle üretilmiştir. Saldırı adımı yoktur.

---

## 1. Raporun iddiası

> CSP, HSTS, `X-Content-Type-Options`, `frame-ancestors` yok. Clickjacking ve XSS’in etkisi artar.

Not: HSTS yalnızca HTTPS production için önerilir; local HTTP’de beklenmez / eklenmemelidir.

---

## 2. Kod kanıtı (statik)

`next.config.ts` içinde `headers()` yok:

```ts
const nextConfig: NextConfig = {
  /* config options here */
};
```

```
config_has_headers_fn=false
```

---

## 3. Dinamik kanıt (HTTP yanıt)

```bash
curl -sI http://localhost:3000/giris
```

Gelen başlıklar (özet):

```
HTTP/1.1 200 OK
Vary: ...
Cache-Control: no-cache, must-revalidate
X-Powered-By: Next.js
Content-Type: text/html; charset=utf-8
```

Kontrol:

```
MISSING x-content-type-options
MISSING referrer-policy
MISSING x-frame-options
MISSING content-security-policy
MISSING strict-transport-security
```

**Sonuç:** Raporun localde beklediği güvenlik notları (nosniff, referrer, frame options, CSP) yanıtta yok. HSTS’in localde olmaması normal. Açık **kanıtlandı** → `HEADER_PROOF=YES` (aşağıdaki özet).

| Header | Localde beklenen | Durum |
|--------|------------------|--------|
| X-Content-Type-Options | Var olmalı | Yok |
| Referrer-Policy | Var olmalı | Yok |
| X-Frame-Options | Var olmalı | Yok |
| Content-Security-Policy | Var olmalı (en azından frame-ancestors) | Yok |
| Strict-Transport-Security | Localde yok olmalı | Yok (beklenen) |

`HEADER_PROOF=YES`

---

## 4. Etki (sade dil)

Tarayıcıya “bu siteyi başka sayfanın içine gömme”, “dosya tipini yanlış tahmin etme” gibi kurallar gitmiyor. Site çalışır; bazı kötüye kullanımlar biraz kolaylaşır.

---

## 5. Güvenli doğrulama notu

Yalnızca yanıt başlıkları okundu. Düzeltme: `guvenlik-header-fix.md`.
