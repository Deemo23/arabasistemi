# `parcaSil` IDOR — düzeltildi

**Durum:** Kapatıldı  
**Önceki risk:** High  
**Kaynak rapor:** `backend-security.md` bulgu 3  
**Kanıt (açık):** `idor-acigi.md`  
**Tarih:** 13 Ağustos 2026  
**Konum:** `app/actions/araclar.ts` → `parcaSil`

Bu belge, IDOR’un nasıl kapatıldığını, kod değişikliğini ve düzeltme sonrası doğrulama çıktısını anlatır. Saldırı adımı yoktur.

---

## 1. Açık neydi? (kısa)

`parcaSil(aracId, parcaId)` önce `aracVeYetkiKontrol(aracId)` ile araç yetkisini doğruluyordu; parçayı ise yalnızca `id` ile bulup siliyordu. `parca.vehicleId === aracId` yoktu.

Sonuç: Kullanıcı yetkili olduğu A aracı üzerinden B aracının `parcaId` değerini göndererek B’nin parçasını silebiliyordu. Kanıt: `idor-acigi.md` → `IDOR_PROOF=YES`.

---

## 2. Düzeltme

Raporun önerdiği gibi parça sorgusuna `vehicleId` eklendi:

```ts
export async function parcaSil(aracId: string, parcaId: string) {
  await aracVeYetkiKontrol(aracId);

  const parca = await prisma.part.findFirst({
    where: { id: parcaId, vehicleId: aracId },
  });
  if (!parca) return;

  await prisma.$transaction([
    prisma.part.delete({ where: { id: parca.id } }),
    ...(parca.stockItemId
      ? [
          prisma.stockItem.update({
            where: { id: parca.stockItemId },
            data: { quantity: { increment: 1 } },
          }),
        ]
      : []),
  ]);

  revalidatePath(`/panel/araclar/${aracId}`);
  revalidatePath("/panel/stok");
  revalidatePath("/panel/uyarilar");
  revalidatePath("/panel");
}
```

### Eski vs yeni

| | Eski | Yeni |
|---|---|---|
| Parça bulma | `findUnique({ id: parcaId })` | `findFirst({ id: parcaId, vehicleId: aracId })` |
| Uyuşmazlık | Yine de silinirdi | `null` → erken `return` (no-op) |
| Silme anahtarı | İstemciden gelen `parcaId` | Bulunan kaydın `parca.id` |
| Stok iade | Bağlıysa artardı (yanlış hedefte bile) | Yalnızca eşleşen parça silinirse |

İş kuralı aynı: kendi aracındaki parçayı sil; stoktan düşülmüşse adedi geri ekle. Değişen tek şey **nesne bağının zorunlu olması**.

---

## 3. Neden yeterli?

IDOR’un tanımı: yetki verilen kimlik (`aracId`) ile işlem yapılan kimlik (`parcaId`) arasında sunucu tarafı ilişki kontrolünün olmaması.

Yeni sorguda ilişki SQL/Prisma düzeyinde zorunlu:

```
WHERE id = :parcaId AND vehicleId = :aracId
```

B aracının parçası A `aracId` ile asla eşleşmez → silme çalışmaz → stok da artmaz.

`aracVeYetkiKontrol` hâlâ businessId / usta sahipliğini kontrol eder; bu düzeltme onun üzerine ikinci bir bağ katmanı ekler.

---

## 4. Düzeltme sonrası doğrulama

Aynı fixture modeli (iki araç, iki parça) ile yeni mantık çalıştırıldı.

### 4.1 Fixture

```
FIXTURE
  aracA=cmsrnvhny0000lmktys0py4zl
  aracB=cmsrnvho10001lmktnu2ggjgn
  parcaA=cmsrnvho30002lmkty49iappx
  parcaB=cmsrnvho40003lmktiechqox9
```

### 4.2 IDOR denemesi (aracA + parcaB)

```
IDOR_ATTEMPT_AFTER_FIX
  sonuc={"silindi":false,"neden":"no-match"}
  parcaB_hala_var=true
```

Başka aracın parçası **silinmedi**.

### 4.3 Meşru silme (aracA + parcaA)

```
LEGIT_DELETE
  sonuc={"silindi":true,"neden":"ok"}
  parcaA_hala_var=false
```

Doğru çift ile silme **çalıştı**.

### 4.4 Sonuç

```
FIX_PROOF=YES
```

| Senaryo | Beklenen | Gerçek |
|---------|----------|--------|
| Yetkili araç + yabancı parça | No-op | No-op |
| Yetkili araç + kendi parçası | Silinir | Silindi |
| Fixture temizliği | Evet | Evet |

---

## 5. Değişen dosya

| Dosya | Değişiklik |
|-------|------------|
| `app/actions/araclar.ts` | `parcaSil`: `findFirst({ id, vehicleId })`; silmede `parca.id` |

UI (`ParcaSilButonu`) değişmedi; zaten doğru `aracId`/`parcaId` gönderiyordu. Kilit sunucu tarafındadır.

---

## 6. Bilinçli sınırlar

- Bu kapanış **yalnızca `parcaSil` IDOR** içindir. Brute-force, varsayılan şifre, JWT iptali vb. `backend-security.md` içinde duruyor.
- `parcaEkle` zaten `aracVeYetkiKontrol(aracId)` sonrası o araca yazıyor; bu düzeltmeyle tutarlı hale geldi.
- Stok yarış durumu (TOCTOU, bulgu 9) ayrı konu; burada yalnızca yanlış parçaya stok iadesi engellendi.
- No-op sessiz `return` bilinçli: UI’da yabancı id zorlanınca hata mesajı sızdırmadan reddeder. İsterseniz sonra audit log eklenebilir (bulgu 10).

---

## 7. Sonuç

**`parcaSil` IDOR açığı düzeltildi.**

- Kanıt (açık): `idor-acigi.md` → `IDOR_PROOF=YES`
- Kanıt (kapanış): bu belge → `FIX_PROOF=YES`
- Sunucu artık parçayı yalnızca `aracId` ile eşleştiğinde siler.
