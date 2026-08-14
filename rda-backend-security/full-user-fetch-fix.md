# Action katmanında gereksiz full User fetch (düzeltildi)

**Durum:** Kapatıldı  
**Önceki risk:** Low  
**Kaynak rapor:** `backend-securityv2.md` bulgu G  
**Kanıt (açık):** `full-user-fetch-acik.md`  
**Tarih:** 15 Ağustos 2026  
**Konum:** `app/actions/ustalar.ts`; `lib/actions/mechanics.ts`

Bu belge, varlık sorgularında `select` daraltmasını ve doğrulamayı anlatır. Hash örneği yoktur.

---

## 1. Açık neydi? (kısa)

`ustaGuncelle` / e-posta çakışması / paralel `mechanics` action’larında `findFirst` / `findUnique` (ve bazı `create` dönüşleri) **`select` yoktu** → `password` dahil tüm User skalerleri belleğe geliyordu. Client’a gitmiyordu; savunma derinliği riski.

`FULL_USER_FETCH_PROOF=YES`.

---

## 2. Düzeltme

Varlık / çakışma kontrolleri:

```ts
const usta = await prisma.user.findFirst({
  where: { id: ustaId, businessId: yonetici.businessId, role: "MECHANIC" },
  select: { id: true },
});

const ayniKullaniciAdi = await prisma.user.findFirst({
  where: { email, NOT: { id: ustaId } },
  select: { id: true },
});
```

E-posta varlık + create dönüşü:

```ts
await prisma.user.findUnique({ where: { email }, select: { id: true } });
await prisma.user.create({ data: { … }, select: { id: true } });
```

`ustaSil` (canlı) zaten `select: { name: true, email: true }` kullanıyordu; log için yeterli — değişmedi.  
`lib/actions/mechanics.ts` `ustaSil` existence → `select: { id: true }`.

| Sorgu | Önce | Sonra |
|-------|------|--------|
| Existence / e-posta çakışması | full row (+ `password`) | `id` |
| `create` dönüşü | full row | `id` |
| `ustaSil` log (canlı) | `name`, `email` | aynı |
| Şifre doğrulama (`auth` vb.) | — | kapsanmadı (bilinçli istisna) |

---

## 3. Neden yeterli?

- Varlık için yalnızca `id` gerekir; hash artık bu yollarda çekilmiyor.  
- Panel listesi/detayında önceki `password-hash-fix` ile aynı model.  
- Şifre değiştirme akışı hâlâ hash’e ihtiyaç duyar; orası ayrı ve bilinçli.

---

## 4. Düzeltme sonrası doğrulama (2026-08-15)

```
STATIC_AFTER
  ustalar.ts / mechanics.ts → tüm user find*/create select’li
  without_select=[]
  selects_password=[]

all_user_queries_have_select=true
password_not_selected_in_existence_checks=true
FULL_USER_FETCH_FIXED=YES
```

---

## 5. Durum

**Kapatıldı** — `FULL_USER_FETCH_FIXED=YES`.
