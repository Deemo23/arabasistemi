# Stok düşümünde yarış durumu — düzeltildi

**Durum:** Kapatıldı  
**Önceki risk:** Medium  
**Kaynak rapor:** `backend-security.md` bulgu #9  
**Kanıt (açık):** `stok-durumu-acigi.md`  
**Tarih:** 13 Ağustos 2026  
**Konum:** `app/actions/araclar.ts` → `parcaEkle` (+ yardımcı `stokSatirindanBirDus`)

Bu belge, stok TOCTOU açığının nasıl kapatıldığını, kod değişikliğini ve düzeltme sonrası doğrulama çıktısını anlatır. Saldırı adımı yoktur.

---

## 1. Açık neydi? (kısa)

`parcaEkle` stok düşümünde adedi önce bellekte / ayrı sorguda kontrol edip sonra `stockItem.update({ decrement: 1 })` yapıyordu. `where` içinde `quantity: { gt: 0 }` yoktu.

Sonuç: `quantity = 1` iken iki eşzamanlı istek ikisi de “stok var” görüp düşüm yapabiliyor; final **−1** olabiliyordu. Kanıt: `stok-durumu-acigi.md` → `STOK_RACE_PROOF=YES`, `final_quantity=-1`.

Etkilenen dallar:

1. Seçilen stok satırı, parça no yok → `stok.quantity <= 0` kontrolü + koşulsuz decrement  
2. Parça no ile en stoklu satır → `findFirst(gt:0)` + koşulsuz decrement  
3. Elle parça + parça no eşleşmesi → aynı TOCTOU; düşüm ile `part.create` ayrıca transaction dışıydı

---

## 2. Düzeltme

### 2.1 Atomik düşüm yardımcısı

Kontrol ve yazma tek SQL `UPDATE ... WHERE quantity > 0` ile birleştirildi. Etkilenen satır sayısı 1 değilse hata:

```ts
class StokYokError extends Error {
  constructor(message = "Bu parça stokta kalmamış.") {
    super(message);
    this.name = "StokYokError";
  }
}

async function stokSatirindanBirDus(
  tx: Prisma.TransactionClient,
  args: { id: string; businessId: string }
) {
  const dusum = await tx.stockItem.updateMany({
    where: {
      id: args.id,
      businessId: args.businessId,
      quantity: { gt: 0 },
    },
    data: { quantity: { decrement: 1 } },
  });
  if (dusum.count !== 1) {
    throw new StokYokError();
  }
}
```

`updateMany` + `quantity: { gt: 0 }` veritabanında atomiktir: aynı anda iki istek gelse bile yalnızca biri `count === 1` alır; diğeri `count === 0` → kullanıcıya “Bu parça stokta kalmamış.”

### 2.2 Düşüm + parça oluşturma aynı transaction

Başarılı düşüm sonrası `part.create` başarısız olursa stok geri alınmalı. Bu yüzden düşüm ve oluşturma `prisma.$transaction(async (tx) => { ... })` içinde; `StokYokError` yakalanıp form hatasına çevriliyor.

### 2.3 Üç dal da aynı yardımcıyı kullanıyor

| Dal | Önce | Sonra |
|-----|------|--------|
| Stok seçili, parça no var | `findFirst` + `update(decrement)` | `findFirst` + `stokSatirindanBirDus` + `part.create` (tx) |
| Stok seçili, parça no yok | `quantity <= 0` + `update(decrement)` | doğrudan `stokSatirindanBirDus` + `part.create` (tx) |
| Elle + parça no | `findFirst` + `update` sonra ayrı `part.create` | tek tx: atomik düşüm + create |

Bellekteki `stok.quantity <= 0` erken kontrolü kaldırıldı; yetki sınırı `businessId` `updateMany` where içinde korunuyor.

---

## 3. Neden bu yeterli?

- **TOCTOU kapanır:** İkinci istek `WHERE quantity > 0` yüzünden satırı güncelleyemez; negatif stok oluşmaz.  
- **İş kuralı:** Tek adetten en fazla bir düşüm.  
- **Tutarlılık:** Düşüm ile parça kaydı aynı transaction’da.  
- **Kapsam:** `parcaEkle` içindeki tüm stoktan-düşüm yolları. (`parcaSil` hâlâ `increment` ile iade eder; bu bulgunun konusu değil.)

Not: Parça no ile birden fazla satır varken yarışta ikinci istek, başka satırda stok olsa bile ilk seçilen satır tükendiyse hata alabilir. Güvenlik açısından doğru (negatif yok); isteğe bağlı retry ayrı iyileştirme olur.

---

## 4. Düzeltme sonrası doğrulama (2026-08-13)

Aynı senaryo: `quantity = 1`, iki eşzamanlı atomik düşüm (düzeltme mantığının kopyası):

```
STATIC_AFTER
  stokSatirindanBirDus=true
  atomic_updateMany_gt0=true
  old_quantity_check=false

RACE_AFTER_FIX
  istekA={"ok":true}
  istekB={"ok":false,"neden":"Bu parça stokta kalmamış."}
  final_quantity=0
  basarili=1 basarisiz=1

STOK_RACE_FIXED=YES
```

| Kontrol | Açıkken | Düzeltmeden sonra |
|---------|---------|-------------------|
| İki eşzamanlı düşüm | ikisi de ok | 1 ok, 1 hata |
| `final_quantity` | −1 | 0 |
| `updateMany` + `gt: 0` | yok | var |
| `stok.quantity <= 0` bellek kontrolü | var | yok |

Geçici test kaydı silindi.

---

## 5. Regresyon notları

- Stok 0 iken `stoktanDus` → “Bu parça stokta kalmamış.” (veya parça no dalında ilgili mesaj).  
- Stok 2+ iken ardışık iki düşüm → ikisi de başarılı, adet 0’a iner.  
- `stoktanDus` kapalıysa stok değişmez (önceki davranış).  
- `parcaSil` stok iadesi (`increment`) bu düzeltmeden etkilenmedi.

---

## 6. Sonuç

| Alan | Değer |
|------|--------|
| Bulgu | Stok düşümünde yarış durumu (TOCTOU) |
| Önceki kanıt | `STOK_RACE_PROOF=YES` (`final_quantity=-1`) |
| Düzeltme | `stokSatirindanBirDus` → `updateMany` + `quantity: { gt: 0 }` + tx |
| Retest | `basarili=1`, `basarisiz=1`, `final_quantity=0` |
| Durum | **Düzeltildi** |

`backend-security.md` bulgu #9 bu düzeltmeyle kapatılmış kabul edilir.
