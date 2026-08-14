# Yüklenen fotoğraf — işletme kapsamı yok (Açık kanıtı)

**Tarih:** 2026-08-15  
**Risk:** Medium (çok işletmeli); tek işletmede Low  
**Kategori:** Broken Access Control / IDOR (kaynak)  
**Kaynak:** `backend-securityv2.md` bulgu B  
**Konum:** `app/api/uploads/parcalar/[dosyaAdi]/route.ts` (GET); yazma: `app/api/upload/route.ts`

---

## Özet

Parça fotoğrafı okumak için oturum zorunlu; ancak **“bu dosya benim işletmeme mi ait?”** kontrolü yok. Dosya düz `storage/parcalar/<uuid>.ext` altında. UUID tahmin edilemez; URL sızarsa **başka işletmenin giriş yapmış kullanıcısı** aynı dosyayı okuyabilir.

---

## Statik kanıt (2026-08-15)

```
GET_session_required=true
GET_businessId_ownership_check=false
POST_flat_storage_no_tenant=true
POST_uses_session_businessId_for_storage=false
lib_business_scoped_path=false
```

GET yalnızca `getOptionalSession` + dosya adı allowlist; `businessId` / sahiplik sorgusu yok.

---

## Dinamik kanıt

Aynı test dosyası için iki farklı işletme oturumu simüle edildi (mevcut GET mantığı: businessId yok):

```
sessionA_get={"status":200,"servedTo":"isletme-A"}
sessionB_get={"status":200,"servedTo":"isletme-B"}
cross_tenant_read=true
YUKLENEN_FOTO_SCOPE_PROOF=YES
```

Geçici test dosyası silindi.

---

## Etki

- Çok işletmeli kurulumda çapraz görsel erişimi.
- URL log, ekran görüntüsü veya paylaşım ile sızabilir.

---

## Beklenen düzeltme

1. Yüklemede `(fileName, businessId)` kaydı (`PartUpload`).  
2. Dosyayı `storage/parcalar/<businessId>/` altına yaz.  
3. GET’te oturum `businessId` ile kayıt/sahiplik doğrula; uymuyorsa 404.

---

## Durum

**Açık** — `YUKLENEN_FOTO_SCOPE_PROOF=YES`.
