# Stok düşümünde yarış durumu (TOCTOU) — Açık kanıtı

**Tarih:** 2026-08-13  
**Risk:** Medium  
**Kategori:** Business logic / integrity  
**Kaynak:** `backend-security.md` bulgu #9  
**Konum:** `app/actions/araclar.ts` → `parcaEkle` (stoktan düşüm dalları)

---

## Özet

Stok adedi önce bellekte / ayrı bir `find` ile kontrol edilip ardından `quantity: { decrement: 1 }` yapılıyor. Kontrol ile yazma **atomik değil**. Aynı stok satırına iki eşzamanlı istek geldiğinde her ikisi de “stok var” görüp düşüm yapabilir; sonuç **negatif stok** olabilir.

---

## Etkilenen kod yolları

### 1) Stok satırı seçildi, parça no yok

```ts
if (stok.quantity <= 0) return { hata: "Bu parça stokta kalmamış." };
await prisma.$transaction([
  prisma.stockItem.update({
    where: { id: stok.id },
    data: { quantity: { decrement: 1 } },
  }),
  // part.create ...
]);
```

`where` içinde `quantity: { gt: 0 }` yok.

### 2) Parça no ile en stoklu satır

```ts
const enStoklu = await prisma.stockItem.findFirst({
  where: { ..., quantity: { gt: 0 } },
  orderBy: { quantity: "desc" },
});
await prisma.stockItem.update({
  where: { id: enStoklu.id },
  data: { quantity: { decrement: 1 } },
});
```

Bulma anında `gt: 0` var; **güncelleme anında** yok → TOCTOU.

### 3) Elle parça + parça no eşleşmesi

Aynı pattern: `findFirst` + koşulsuz `decrement`.

---

## Statik kanıt

```
check_then_decrement_pattern=true
atomic_updateMany_gt0=false
```

---

## Dinamik yarış testi (2026-08-13)

`parcaEkle` ile aynı güvensiz sırayı Prisma üzerinde simüle ettik:

1. `quantity = 1` stok satırı oluşturuldu.
2. İki eşzamanlı iş:
   - `findUnique` → `quantity <= 0` değilse devam
   - kısa gecikme (yarışı büyütmek için)
   - `update({ decrement: 1 })` — `gt: 0` yok
3. Sonuç:

```
istekA={"ok":true}
istekB={"ok":true}
final_quantity=-1
negatif_veya_eksik=true
STOK_RACE_PROOF=YES
```

Beklenen iş kuralı: tek adetten en fazla **bir** düşüm; ikinci istek reddedilmeli. Gerçekte ikisi de başarılı → stok **-1**.

Geçici kayıt test sonunda silindi.

---

## Etki

- Stok ve maliyet bozulur (negatif adet).
- Raporlar / uyarılar yanlış olur.
- Aynı parçanın birden fazla araca “stoktan düşülmüş” gibi işlenmesi mümkün.

---

## Beklenen düzeltme

`updateMany` ile koşulu yazmaya bağlayın; `count !== 1` ise reddedin:

```ts
const dusum = await prisma.stockItem.updateMany({
  where: {
    id: stok.id,
    businessId: session.businessId,
    quantity: { gt: 0 },
  },
  data: { quantity: { decrement: 1 } },
});
if (dusum.count !== 1) return { hata: "Bu parça stokta kalmamış." };
```

Düşüm + `part.create` aynı transaction içinde olmalı.

---

## Durum

**Açık** — `STOK_RACE_PROOF=YES` (final_quantity=-1).
