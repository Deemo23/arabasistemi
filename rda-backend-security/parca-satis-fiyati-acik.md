# Parça satış fiyatı — yetki yalnızca UI’da (Açık kanıtı)

**Tarih:** 2026-08-15  
**Risk:** Medium  
**Kategori:** Broken Access Control / Privilege (frontend-only gate)  
**Kaynak:** `backend-securityv2.md` bulgu A  
**Konum:** `app/actions/araclar.ts` → `parcaFiyatGuncelle`; UI: `arac-detay-form.tsx` (`fiyatGoster`)

---

## Özet

Usta ekranında satış fiyatı formu gizleniyor (`fiyatGoster={false}`). Sunucu aksiyonu `parcaFiyatGuncelle` ise yalnızca araç yetkisi kontrol ediyor; **ADMIN zorunluluğu yok**. Stoktan gelmeyen parçada usta, UI’yı atlayıp server action çağırarak satış fiyatını değiştirebilir.

---

## Statik kanıt (2026-08-15)

```
parcaFiyatGuncelle_aracYetki=true
parcaFiyatGuncelle_admin_check=false
parcaFiyatGuncelle_sellPrice_validation=false
ui_usta_fiyatGoster_false=true
ui_admin_fiyatGoster_true=true
ui_form_gated_by_fiyatGoster=true
```

| Kontrol | Sonuç |
|---------|--------|
| Araç yetki kontrolü | Var |
| `session.role === ADMIN` | Yok |
| `sellPrice` sunucu validasyonu | Yok |
| Usta UI’da form gizli | Evet (`fiyatGoster={false}`) |
| Admin UI’da form açık | Evet |

Mevcut sunucu kodu (özet):

```ts
export async function parcaFiyatGuncelle(aracId, parcaId, sellPrice) {
  const { session } = await aracVeYetkiKontrol(aracId);
  // ADMIN kontrolü yok
  const parca = await prisma.part.findFirst({
    where: { id: parcaId, vehicleId: aracId, stockItemId: null },
  });
  await prisma.part.update({ where: { id: parcaId }, data: { sellPrice } });
}
```

UI kapısı yalnızca istemci:

```tsx
// usta-arac-detay.tsx
<ParcaListesi ... fiyatGoster={false} />

// arac-detay-form.tsx
{fiyatGoster && !parca.stockItemId && (
  <ParcaFiyatDuzenle ... />
)}
```

---

## Dinamik kanıt

Usta hesabına ait araç + `stockItemId: null` parça (sellPrice=100) oluşturuldu. Sunucu mantığında ADMIN yokken usta kendi aracına yetkili → fiyat **999**’a güncellenebildi:

```
usta_role=MECHANIC
arac_owner_mechanic=true
parca_stockItemId_null=true
onceki_sellPrice=100
sonra_sellPrice=999
usta_sunucuda_engellenmiyor=true
fiyat_degisti=true
PARCA_FIYAT_UI_ONLY_PROOF=YES
```

Geçici kayıtlar test sonunda silindi.

---

## Etki

- Usta, yönetici onayı olmadan satış fiyatını değiştirir.
- Ciro / fiyatlandırma paneli yanlış tutar gösterir.
- `fiyatlandirmaOnayla` / `odemeKaydet` admin-only iken bu yol tutarsız bırakılmış.

---

## Beklenen düzeltme

```ts
if (session.role !== "ADMIN") {
  return { hata: "Yalnızca yönetici parça fiyatı güncelleyebilir." };
}
if (!Number.isFinite(sellPrice) || sellPrice < 0) {
  return { hata: "Geçerli bir tutar girin." };
}
```

---

## Durum

**Açık** — `PARCA_FIYAT_UI_ONLY_PROOF=YES`.
