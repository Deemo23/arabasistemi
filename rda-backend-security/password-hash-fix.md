# Password hash sorguda geliyor — düzeltildi

**Durum:** Kapatıldı  
**Önceki risk:** Low  
**Kaynak rapor:** `backend-security.md` bulgu #11  
**Kanıt (açık):** `password-hash-acigi.md`  
**Tarih:** 14 Ağustos 2026  
**Konum:** `app/panel/ustalar/page.tsx`; `app/panel/ustalar/[id]/page.tsx`

Bu belge, usta sorgularında şifre hash’inin nasıl hariç tutulduğunu ve düzeltme sonrası doğrulamayı anlatır. Hash veya şifre örneği yoktur.

---

## 1. Açık neydi? (kısa)

`findMany` / `findFirst` + `include` kullanılıyordu; Prisma kullanıcı skaler alanlarının tamamını ( `password` dahil) çekiyordu. Sayfa yalnızca ad / e-posta / araç sayısı gösteriyordu; hash tarayıcıya prop olarak gitmiyordu ama bellekte ve potansiyel sızıntı yüzeyinde vardı.

Kanıt: `password-hash-acigi.md` → `liste_has_password=true`, `detay_has_password=true`, `ornek_hash_prefix=$2b$10$`.

---

## 2. Düzeltme

### 2.1 Usta listesi

`include` kaldırıldı; ihtiyaç alanları `select` ile alındı:

```ts
const ustalar = await prisma.user.findMany({
  where: { businessId: session.businessId, role: "MECHANIC" },
  orderBy: { createdAt: "desc" },
  select: {
    id: true,
    name: true,
    email: true,
    createdAt: true,
    _count: { select: { vehicles: true } },
  },
});
```

### 2.2 Usta detayı

`include` yerine üst seviyede `select`; `password` yok:

```ts
const usta = await prisma.user.findFirst({
  where: { id, businessId: session.businessId, role: "MECHANIC" },
  select: {
    id: true,
    name: true,
    email: true,
    createdAt: true,
    vehicles: {
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        plate: true,
        brand: true,
        model: true,
        customerName: true,
        status: true,
      },
    },
  },
});
```

UI aynı alanları kullanmaya devam ediyor (`name`, `email`, `_count.vehicles`, araç listesi).

---

## 3. Neden yeterli?

- `select` listesinde olmayan kolon Prisma sonucuna girmez → `password` yok.
- Yarın `ustalar={ustalar}` client’a geçilse bile hash taşınmaz.
- Giriş (`bcrypt.compare`) ayrı sorgularda hash’e ihtiyaç duyar; bu sayfalar hash gerektirmez.

Not: `araclar/yeni` ve `araclar/[id]` zaten usta listesinde `select: { id, name, email }` kullanıyordu. Bu bulgu özellikle ustalar sayfalarındaydı.

---

## 4. Düzeltme sonrası doğrulama (2026-08-14)

```
STATIC_AFTER
  liste= safe=true (select, password:true yok)
  detay= safe=true

DYNAMIC_AFTER
  liste_keys=id,name,email,createdAt,_count
  liste_has_password=false
  detay_keys=id,name,email,createdAt,vehicles
  detay_has_password=false

PASSWORD_HASH_FIXED=YES
```

| Kontrol | Açıkken | Sonra |
|---------|---------|--------|
| Liste sonucu `password` | var | yok |
| Detay sonucu `password` | var | yok |
| Sayfa alanları (ad, e-posta, araç sayısı) | çalışır | çalışır |

---

## 5. Regresyon notları

- `/panel/ustalar` listesi ve arama aynı.
- `/panel/ustalar/[id]` güncelleme formu ve araç listesi aynı.
- Şifre değiştirme server action kendi sorgusunda hash kullanır; bu sayfa düzeltmesinden etkilenmez.

---

## 6. Sonuç

| Alan | Değer |
|------|--------|
| Bulgu | Password hash sorguda geliyor |
| Önceki kanıt | `liste_has_password=true` / `detay_has_password=true` |
| Düzeltme | `select` ile `password` hariç |
| Retest | `PASSWORD_HASH_FIXED=YES` |
| Durum | **Düzeltildi** |

`backend-security.md` bulgu #11 bu düzeltmeyle kapatılmış kabul edilir.
