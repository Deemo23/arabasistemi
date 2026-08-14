# Parça satış fiyatı — yetki yalnızca UI’da (düzeltildi)

**Durum:** Kapatıldı  
**Önceki risk:** Medium  
**Kaynak rapor:** `backend-securityv2.md` bulgu A  
**Kanıt (açık):** `parca-satis-fiyati-acik.md`  
**Tarih:** 15 Ağustos 2026  
**Konum:** `app/actions/araclar.ts` → `parcaFiyatGuncelle`

Bu belge, fiyat yetkisinin nasıl sunucuya taşındığını ve doğrulamayı anlatır. Saldırı adımı yoktur.

---

## 1. Açık neydi? (kısa)

Usta arayüzünde fiyat formu `fiyatGoster={false}` ile gizleniyordu; `parcaFiyatGuncelle` ise yalnızca `aracVeYetkiKontrol` yapıyordu — **ADMIN yok**, `sellPrice` sayı kontrolü yok.

Sonuç: Kendi aracına yetkili usta, UI’yı atlayıp stoktan gelmeyen parçanın satış fiyatını değiştirebiliyordu (kanıt: 100 → 999).  
`PARCA_FIYAT_UI_ONLY_PROOF=YES`.

---

## 2. Düzeltme

```ts
export async function parcaFiyatGuncelle(
  aracId: string,
  parcaId: string,
  sellPrice: number
): Promise<{ hata?: string }> {
  const { session } = await aracVeYetkiKontrol(aracId);

  if (session.role !== "ADMIN") {
    return { hata: "Yalnızca yönetici parça fiyatı güncelleyebilir." };
  }

  if (!Number.isFinite(sellPrice) || sellPrice < 0) {
    return { hata: "Geçerli bir tutar girin." };
  }

  const parca = await prisma.part.findFirst({
    where: { id: parcaId, vehicleId: aracId, stockItemId: null },
  });
  if (!parca) {
    return { hata: "Parça bulunamadı veya stoktan gelen parça değiştirilemez." };
  }

  await prisma.part.update({
    where: { id: parcaId },
    data: { sellPrice },
  });
  // log + revalidate aynı
}
```

| Kontrol | Önce | Sonra |
|---------|------|--------|
| Araç yetkisi | var | var |
| Yalnızca ADMIN | yok | var |
| `sellPrice` finite / ≥ 0 | yok (yalnızca UI) | sunucuda var |
| Usta UI gizli | evet | evet (değişmedi) |

---

## 3. Neden yeterli?

- Yetki artık sunucuda; UI gizlemesi tek başına güvenlik sayılmaz.  
- `fiyatlandirmaOnayla` / `odemeKaydet` ile aynı rol modeli (yönetici).  
- NaN / negatif tutar sunucuda reddedilir (UI bypass’ına karşı).  
- `vehicleId` + `stockItemId: null` kısıtları korundu.

---

## 4. Düzeltme sonrası doğrulama (2026-08-15)

```
STATIC_AFTER
  admin_check=true
  sellPrice_validation=true

LOGIC_AFTER
  mechanic_blocked=true
  admin_allowed=true
  nan_blocked=true
  negative_blocked=true

PARCA_FIYAT_FIXED=YES
```

Önceki kanıt fixture’ları (`fiyat-ui-only-*`) temizlendi.

---

## 5. Regresyon notları

- Yönetici panelinde stok dışı parça fiyat formu aynı çalışır.  
- Usta ekranında form zaten yoktu; artık server action da reddeder.  
- Stoktan gelen parçalar hâlâ bu aksiyonla değiştirilemez.

---

## 6. Sonuç

| Alan | Değer |
|------|--------|
| Bulgu | Parça satış fiyatı — yetki yalnızca UI’da |
| Önceki kanıt | `PARCA_FIYAT_UI_ONLY_PROOF=YES` (100→999) |
| Düzeltme | ADMIN + `Number.isFinite` / `>= 0` |
| Retest | `PARCA_FIYAT_FIXED=YES` |
| Durum | **Düzeltildi** |

`backend-securityv2.md` bulgu A bu düzeltmeyle kapatılmış kabul edilir.
