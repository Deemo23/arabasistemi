# Yüklenen fotoğraf — işletme kapsamı (düzeltildi)

**Durum:** Kapatıldı  
**Önceki risk:** Medium (çok işletmeli) / Low (tek işletme)  
**Kaynak rapor:** `backend-securityv2.md` bulgu B  
**Kanıt (açık):** `yuklenen-foto-acik.md`  
**Tarih:** 15 Ağustos 2026  
**Konum:** `app/api/upload/route.ts`, `app/api/uploads/parcalar/[dosyaAdi]/route.ts`, `lib/parca-yukleme.ts`, `PartUpload` modeli

Bu belge, fotoğraf okuma yetkisinin işletmeye nasıl bağlandığını anlatır. Saldırı adımı yoktur.

---

## 1. Açık neydi? (kısa)

GET oturum istiyordu ama `businessId` sahipliği yoktu. Dosya düz klasördeydi. Aynı UUID’yi bilen **başka işletme** kullanıcısı da 200 alabiliyordu.

Kanıt: `YUKLENEN_FOTO_SCOPE_PROOF=YES` (`cross_tenant_read=true`).

---

## 2. Düzeltme

### 2.1 `PartUpload` tablosu

```prisma
model PartUpload {
  id         String   @id @default(cuid())
  fileName   String   @unique
  businessId String
  uploadedBy String?
  createdAt  DateTime @default(now())
  business   Business @relation(...)
}
```

Migration: `prisma/migrations/20260815013000_add_part_upload_business_scope/`

### 2.2 Depolama yolu

Yeni dosyalar: `storage/parcalar/<businessId>/<uuid>.ext`  
`businessId` allowlist (`^[a-z0-9]{20,36}$`) + `resolve` prefix kontrolü.

### 2.3 POST `/api/upload`

- Dosyayı işletme klasörüne yazar.
- `partUpload.create({ fileName, businessId, uploadedBy })`.
- URL formatı aynı kalır: `/api/uploads/parcalar/<uuid>.ext` (mevcut `photoUrl` allowlist bozulmaz).

### 2.4 GET `/api/uploads/parcalar/[dosyaAdi]`

1. Oturum zorunlu.  
2. `PartUpload` where `fileName` + `session.businessId` → varsa işletme yolundan oku.  
3. Kayıt yoksa **eski dosya** fallback: `Part.photoUrl` bu işletmenin aracına bağlı mı? Evetse düz veya kapsamlı yoldan oku.  
4. Aksi halde 404 + `UPLOAD_REDDI` güvenlik logu.

---

## 3. Neden yeterli?

| Senaryo | Önce | Sonra |
|---------|------|--------|
| İşletme A dosyası, oturum A | 200 | 200 |
| İşletme A dosyası, oturum B | 200 | 404 |
| Geçersiz dosya adı | 404 | 404 |
| Eski düz klasör + Part kaydı aynı işletme | 200 | 200 (fallback) |

Çapraz işletme okuma `PartUpload` / `Part.vehicle.businessId` ile engellenir.

---

## 4. Düzeltme sonrası doğrulama (2026-08-15)

```
STATIC_AFTER
  get_partUpload=true
  get_businessId=true
  post_partUpload=true
  post_scoped_path=true

DYNAMIC_AFTER
  owner_A_can_read=true
  other_B_can_read=false

YUKLENEN_FOTO_FIXED=YES
```

Geçici test işletmesi / dosya / `PartUpload` kaydı silindi.

---

## 5. Dağıtım notu

Arkadaş / diğer ortam:

```bash
npx prisma migrate deploy
npx prisma generate
```

---

## 6. Regresyon

- Yeni yükleme → işletme klasörü + DB kaydı → aynı URL.  
- Eski fotoğraflar (düz klasör, Part’a bağlı) aynı işletmede okunur.  
- Orphan eski dosya (hiç Part / PartUpload yok) artık okunmaz (bilinçli sıkılaştırma).

---

## 7. Sonuç

| Alan | Değer |
|------|--------|
| Bulgu | Yüklenen fotoğraf — işletme kapsamı yok |
| Önceki kanıt | `YUKLENEN_FOTO_SCOPE_PROOF=YES` |
| Düzeltme | `PartUpload` + işletme klasörü + GET sahiplik |
| Retest | `YUKLENEN_FOTO_FIXED=YES` |
| Durum | **Düzeltildi** |

`backend-securityv2.md` bulgu B bu düzeltmeyle kapatılmış kabul edilir.
