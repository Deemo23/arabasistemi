# Password hash sorguda geliyor — Açık kanıtı

**Tarih:** 2026-08-14  
**Risk:** Low  
**Kategori:** Excessive Data  
**Kaynak:** `backend-security.md` bulgu #11  
**Konum:** `app/panel/ustalar/page.tsx` (`findMany`); `app/panel/ustalar/[id]/page.tsx` (`findFirst`)

---

## Özet

Usta listesi ve usta detayı sorguları Prisma’da `select` ile `password` hariç tutulmadan çalışıyor. Varsayılan davranış tüm skaler alanları (şifre hash’i dahil) belleğe çeker. Şu an hash tarayıcıya prop olarak gitmiyor; yarın `ustalar={ustalar}` gibi bir geçişte sızma riski doğar. Savunma derinliği zayıf.

---

## Etkilenen kod

### Liste — `app/panel/ustalar/page.tsx`

```ts
const ustalar = await prisma.user.findMany({
  where: { businessId: session.businessId, role: "MECHANIC" },
  orderBy: { createdAt: "desc" },
  include: { _count: { select: { vehicles: true } } },
});
```

`include` yalnızca ilişkileri ekler; kullanıcı skaler alanlarında `password` hâlâ gelir.

### Detay — `app/panel/ustalar/[id]/page.tsx`

```ts
const usta = await prisma.user.findFirst({
  where: { id, businessId: session.businessId, role: "MECHANIC" },
  include: { vehicles: { ... select ... } },
});
```

Araçlar `select` ile kısıtlı; usta kaydının kendisi değil → `password` gelir.

---

## Dinamik kanıt (2026-08-14)

Aynı sorgu şekilleri local DB’de çalıştırıldı:

```
mechanic_count=4
liste_keys=id,name,email,password,role,businessId,tokenVersion,createdAt,_count
liste_has_password=true
detay_keys=id,name,email,password,role,businessId,tokenVersion,createdAt,vehicles
detay_has_password=true
ornek_hash_prefix=$2b$10$
client_prop_ustalar=false
```

| Kontrol | Sonuç |
|---------|--------|
| Liste sorgusu `password` alanı | Var |
| Detay sorgusu `password` alanı | Var |
| Hash bcrypt öneki (`$2b$10$`) | Var |
| Şu an client’a `ustalar={...}` prop sızıntısı | Yok |

**PASSWORD_HASH_QUERY_PROOF=YES** (dinamik: hash bellekte; client prop henüz yok).

---

## Etki

- Pratik sızıntı şu an yok (sayfa yalnızca `name` / `email` / `_count` kullanıyor).
- Server log, hata dump veya yanlışlıkla client’a nesne geçirme hash’i açığa çıkarabilir.
- Hash düz şifre değildir ama offline kırma hedefi olur.

---

## Beklenen düzeltme

`select` ile ihtiyaç duyulan alanlar; `password` yok:

```ts
select: {
  id: true,
  name: true,
  email: true,
  createdAt: true,
  _count: { select: { vehicles: true } },
},
```

Detay sayfasında da aynı şekilde `password` hariç `select` (+ vehicles ilişkisi).

---

## Durum

**Açık** — sorguda hash geliyor; client’a henüz prop olarak gitmiyor.
