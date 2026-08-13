# Oturum: rol JWT’de, şifre değişince düşmüyor — kanıt raporu

**Durum:** Açık doğrulandı (düzeltme öncesi)  
**Risk:** Medium  
**Kategori:** JWT / Session  
**Kaynak:** `rda-backend-security/backend-security.md` bulgu 6  
**Tarih:** 13 Ağustos 2026  
**Konum:** `lib/session.ts`; `lib/dal.ts`; `app/actions/auth.ts` `sifreDegistir`

Bu belge, kod incelemesi ve kontrollü bir kanıt testinin çıktısıdır. Test sırasında admin şifresi geçici değiştirilmiş, ardından **orijinal hash ve ADMIN rolü geri yüklenmiştir**. Saldırı adımı veya çalıntı cookie kullanımı yoktur.

---

## 1. Raporun iddiası

> Cookie’de `role` ve `userId` 7 gün. `verifyAdmin` DB’ye bakmıyor. Şifre değişince `tokenVersion` yok; çalıntı cookie geçerli kalır.

---

## 2. Kod kanıtı (statik)

| Kontrol | Sonuç |
|---------|--------|
| `prisma/schema.prisma` içinde `tokenVersion` | Yok |
| `SessionPayload` içinde `tokenVersion` | Yok |
| `verifySession` DB’den kullanıcı okuyor mu? | Hayır — yalnızca JWT |
| `verifyAdmin` rolü nereden alıyor? | JWT `session.role` |
| `sifreDegistir` version artırıyor mu? | Hayır — yalnızca `password` hash |

```
STATIC
  schema_tokenVersion=false
  session_tokenVersion=false
  dal_db_check=false
  sifreDegistir_version_bump=false
```

---

## 3. Dinamik kanıt

Yöntem:

1. Admin için mevcut `createSession` ile aynı formatta JWT üret (tokenVersion yok).
2. Şifreyi DB’de değiştir (`sifreDegistir` gibi — version yok).
3. Eski JWT’yi `jwtVerify` ile doğrula → hâlâ geçerli.
4. DB’de rolü `MECHANIC` yap; JWT hâlâ `ADMIN` → `verifyAdmin` eski mantığı yetkiyi sürdürürdü.
5. Admin şifre + rolü geri yükle.

### Çıktı

```
BEFORE_PASSWORD_CHANGE
  jwt_gecerli=true
  jwt_role=ADMIN
  jwt_tokenVersion=YOK

AFTER_PASSWORD_CHANGE
  eski_jwt_hala_gecerli=true
  verifyAdmin_jwt_role_ile=true

AFTER_ROLE_DOWNGRADE_IN_DB
  db_role=MECHANIC
  jwt_role=ADMIN
  privilege_persistence=true

JWTSESSION_PROOF=YES
RESTORE: admin sifre+rol geri yuklendi
```

**Sonuç:** Şifre değişse ve DB rolü düşse bile eski JWT imza/süre açısından geçerli kalıyor; yetki JWT’deki eski `ADMIN` rolüne göre devam edebilirdi. Açık **kanıtlandı**.

---

## 4. Etki

| Senaryo | Etki |
|---------|------|
| Çalıntı oturum çerezi | Şifre değişse bile 7 güne kadar geçerli |
| Rol düşürme | JWT’deki eski rol ile admin işlemleri sürebilir |
| Kullanıcı silme | Token bitene kadar `userId` ile yetki denemesi (DB yoksa hata; şu an DB kontrolü yok) |

---

## 5. Güvenli doğrulama notu

Kanıt şifre kırma veya production cookie çalma içermez. Geçici DB değişikliği geri alındı. Düzeltme sonrası: `jwtsession-fix.md`.
