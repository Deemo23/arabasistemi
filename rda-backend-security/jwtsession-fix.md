# Oturum: rol JWT’de, şifre değişince düşmüyor — düzeltildi

**Durum:** Kapatıldı  
**Önceki risk:** Medium  
**Kaynak rapor:** `backend-security.md` bulgu 6  
**Kanıt (açık):** `jwtsession-acigi.md`  
**Tarih:** 13 Ağustos 2026

Bu belge, JWT oturum iptali / rolün DB’den okunması düzeltmesini ve doğrulama çıktısını anlatır.

---

## 1. Açık neydi? (kısa)

Oturum çerezi 7 gün boyunca `role` + `userId` taşıyordu. `verifySession` / `verifyAdmin` veritabanına bakmıyordu. `sifreDegistir` yalnızca hash güncelliyordu; eski JWT geçerliliğini koruyordu. Kanıt: `JWTSESSION_PROOF=YES` (`jwtsession-acigi.md`).

---

## 2. Düzeltme özeti

Raporun istediği: `User.tokenVersion`; her istekte DB doğrulama; şifre değişince version artır.

| İstenen | Uygulama |
|---------|----------|
| `tokenVersion` kolonu | `User.tokenVersion Int @default(0)` + migration |
| JWT payload | `tokenVersion: number` zorunlu; eksikse oturum `null` |
| `verifySession` | DB’den user + `tokenVersion` eşleşmesi; rol DB’den |
| `verifyAdmin` | `verifySession` sonrası DB `role === ADMIN` |
| `sifreDegistir` | `tokenVersion: { increment: 1 }` + yeni `createSession` |
| Usta şifre güncelleme | Aynı increment (eski usta JWT’leri düşer) |
| Upload API | `getOptionalSession` (DB + version) |

---

## 3. Değişen dosyalar

| Dosya | Değişiklik |
|-------|------------|
| `prisma/schema.prisma` | `tokenVersion` |
| `prisma/migrations/20260813180000_add_user_token_version/` | `ALTER TABLE "User" ADD COLUMN ...` |
| `lib/session.ts` | Payload + sıkı decode |
| `lib/dal.ts` | DB doğrulamalı `verifySession` / `getOptionalSession` |
| `lib/actions/auth.ts` | Girişte `tokenVersion` cookie’ye |
| `app/actions/auth.ts` | Giriş + `sifreDegistir` version bump |
| `app/actions/ustalar.ts` | Usta şifre değişince increment |
| `app/api/upload/route.ts` | `getOptionalSession` |
| `app/api/uploads/parcalar/[dosyaAdi]/route.ts` | `getOptionalSession` |

---

## 4. Yeni doğrulama akışı

```
Cookie JWT
  → jwtVerify + zorunlu alanlar (tokenVersion number)
  → prisma.user.findUnique(id)
  → user yok VEYA user.tokenVersion !== jwt.tokenVersion
        → cookie sil / null → /giris
  → yetki için role = user.role (JWT’deki role değil)
```

Şifre değişince:

```
password hash güncelle
tokenVersion += 1
createSession(... yeni tokenVersion ...)
→ eski çerezler version uyuşmazlığı ile düşer
→ mevcut tarayıcı yeni çerezle devam eder
```

---

## 5. Düzeltme sonrası doğrulama

```
BEFORE
  oturum_gecerli=true tokenVersion=0

AFTER_PASSWORD_AND_VERSION_BUMP
  db_tokenVersion=1
  eski_jwt_gecerli=false neden=version-uyusmazligi
  jwtV=0 dbV=1

AFTER_ROLE_DOWNGRADE
  yeni_jwt_hala_version_ok=true
  db_role_from_verify=MECHANIC

FIX_PROOF=YES
RESTORE: admin sifre+rol geri yuklendi
```

| Senaryo | Beklenen | Gerçek |
|---------|----------|--------|
| Şifre değişmeden JWT | Geçerli | Geçerli |
| Şifre + version bump sonrası eski JWT | Red | `version-uyusmazligi` |
| Yeni JWT | Geçerli | Geçerli |
| DB rol MECHANIC | Yetki DB’den MECHANIC | `db_role_from_verify=MECHANIC` |

---

## 6. Kullanıcı için not

- Eski oturum çerezlerinde `tokenVersion` yoksa decode `null` döner → yeniden giriş gerekir (`admin` / `admin123`).
- Kanıt testinde admin `tokenVersion` artmış olabilir; şifre yine `admin123`, sorun değil.

---

## 7. Bilinçli sınırlar

- `proxy.ts` hâlâ yalnızca JWT imzasını çözer (sayfa koruması için hızlı yönlendirme). Asıl yetki `verifySession` / `getOptionalSession` ile DB’den gelir.
- `tokenVersion` Int; overflow pratikte sorun değil. İsterseniz UUID `sessionEpoch` da kullanılabilir.
- Çok cihaz: şifre değişince **tüm** eski cihaz oturumları düşer (bilinçli güvenlik tercihi).

---

## 8. Sonuç

**JWT oturum / şifre değişince düşmeme açığı düzeltildi.**

- Kanıt (açık): `jwtsession-acigi.md` → `JWTSESSION_PROOF=YES`
- Kanıt (kapanış): bu belge → `FIX_PROOF=YES`
- Rol DB’den; şifre (veya usta şifre) değişince eski JWT geçersiz.
