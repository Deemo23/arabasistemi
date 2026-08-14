# Rate limit: bellek + spoofable XFF — düzeltildi

**Durum:** Kapatıldı  
**Önceki risk:** Medium  
**Kaynak rapor:** `backend-securityv2.md` bulgu C  
**Kanıt (açık):** `rate-limit-acik.md`  
**Tarih:** 15 Ağustos 2026  
**Konum:** `lib/login-rate-limit.ts`, `lib/istemci-ip.ts`, `lib/actions/auth.ts`, `app/actions/auth.ts`

Bu belge, giriş kilidinin Postgres’e taşınmasını ve IP spoof kapatılmasını anlatır. Saldırı adımı yoktur.

---

## 1. Açık neydi? (kısa)

1. Sayaç **bellek `Map`** — restart / ikinci process kilidi düşürür veya paylaşmaz.  
2. IP, `x-forwarded-for` **ilk** hop’tan — istemci sahte IP ile yeni anahtar açıp kilidi baypas eder.

Kanıt: `RATE_LIMIT_WEAK_PROOF=YES` (`spoof_ip_bypasses_lock=true`, `memory_clear_drops_lock=true`).

---

## 2. Düzeltme

### 2.1 Postgres `LoginRateLimit`

```prisma
model LoginRateLimit {
  id               String    @id @default(cuid())
  anahtar          String    @unique
  sayac            Int       @default(0)
  pencereBaslangic DateTime
  kilitBitis       DateTime?
  updatedAt        DateTime  @updatedAt
}
```

Migration: `20260815014100_add_login_rate_limit`  
`girisKilitliMi` / `basarisizGirisKaydet` / `girisDenemeleriniSifirla` artık **async** + Prisma. Transaction ile sayaç güncellenir. DB hatasında kilit kontrolü fail-closed (reddet).

Redis şart değil — mevcut Postgres yeterli (tek dükkan / az instance).

### 2.2 Güvenilir IP — `lib/istemci-ip.ts`

| Ortam | Davranış |
|-------|----------|
| `TRUST_PROXY` yok / false | `X-Forwarded-For` ve `X-Real-Ip` **yok sayılır** → IP = `direct` |
| `TRUST_PROXY=true` veya `1` | Önce `X-Real-Ip` (proxy yazmalı); yoksa XFF zincirinin **son** hop’u |

Böylece local/direct erişimde istemci sahte XFF göndererek anahtar değiştiremez. Reverse proxy arkasında production’da:

```bash
TRUST_PROXY=true
```

Proxy’nin istemci XFF’ini ezmesi / `X-Real-Ip` yazması gerekir.

### 2.3 Auth kablolama

Her iki giriş dosyası `istemciIp` import eder; rate limit çağrıları `await` edilir.

---

## 3. Neden yeterli?

| Senaryo | Önce | Sonra |
|---------|------|--------|
| 5 fail → kilit | Evet (bellek) | Evet (DB) |
| Sahte XFF ile yeni IP | Kilit baypas | XFF yok sayılır → aynı `direct:user` |
| Process restart | Kilit düşer | DB’de kalır |
| İkinci instance | Ayrı Map | Aynı tablo |

---

## 4. Düzeltme sonrası doğrulama (2026-08-15)

```
STATIC_AFTER
  no_memory_Map=true
  uses_prisma=true
  trust_proxy_gate=true
  ignores_xff_without_trust=true

DYNAMIC_AFTER
  locked_after_5=true
  same_direct_key_still_locked=true
  survives_without_memory=true
  db_sayac=5 db_kilitli=true

RATE_LIMIT_FIXED=YES
```

Test kayıtları temizlendi.

---

## 5. Dağıtım

```bash
npx prisma migrate deploy
npx prisma generate
```

Production + nginx/Caddy arkasında: `.env` → `TRUST_PROXY=true`

---

## 6. Sonuç

| Alan | Değer |
|------|--------|
| Bulgu | Rate limit bellek + spoofable XFF |
| Önceki kanıt | `RATE_LIMIT_WEAK_PROOF=YES` |
| Düzeltme | `LoginRateLimit` + `TRUST_PROXY` IP kapısı |
| Retest | `RATE_LIMIT_FIXED=YES` |
| Durum | **Düzeltildi** |

`backend-securityv2.md` bulgu C bu düzeltmeyle kapatılmış kabul edilir.
