# `aracDurumAyarla` — durum makinesi / rol yok (Açık kanıtı)

**Tarih:** 2026-08-15  
**Risk:** Medium  
**Kategori:** Business logic / Privilege  
**Kaynak:** `backend-securityv2.md` bulgu E  
**Konum:** `app/actions/araclar.ts` → `aracDurumAyarla`; UI: `durum-akisi.tsx` (sayfa importu yok)

---

## Özet

`aracDurumAyarla` araç yetkisini kontrol ediyor ama **ADMIN zorunluluğu yok**. Herhangi bir izinli status’a (ör. doğrudan `CLOSED`) atlanabiliyor. Fiyatlandırma (`pricedAt`) ve ödeme (`paidAt` / tam tahsilat) atlanabilir. `DurumAkisi` hiçbir sayfada import edilmiyor; action yine de export ve çağrılabilir.

---

## Statik kanıt (2026-08-15)

```
aracYetki=true
admin_role_check=false
any_allowed_status_jump=true
payment_gate_for_CLOSED=false
sets_status_directly=true
durum_akisi_importers=(none outside self)
ui_dead_but_action_exported=true
```

```
mechanic_can_jump_to_CLOSED=true
skips_pricing_payment_flow=true
ARAC_DURUM_AYARLA_PROOF=YES
```

Mevcut kod özeti:

```ts
export async function aracDurumAyarla(aracId: string, status: string) {
  await aracVeYetkiKontrol(aracId); // rol yok
  // izinli listedeyse doğrudan update — CLOSED için ödeme şartı yok
}
```

Karşılaştırma: `fiyatlandirmaOnayla` / `odemeKaydet` admin-only; `CLOSED` normalde tam ödemede set ediliyor.

---

## Etki

- Usta (kendi aracı) veya yetkili kullanıcı iş akışını bozarak “Teslim edildi” yapabilir.
- Rapor / ciro / tamamlanan araç listeleri gerçeği yansıtmaz.

---

## Beklenen düzeltme

1. Yalnızca `ADMIN`.  
2. `CLOSED` için ödeme tamamlanmış şartı (`paidAt` veya net tutar ≤ tahsilat).  
3. Kullanılmayan `durum-akisi.tsx` kaldırılabilir.  
4. Aynı sınıftaki `aracDurumDegistir` ile `CLOSED`’a adım atmayı da ödeme şartına bağla.

---

## Durum

**Açık** — `ARAC_DURUM_AYARLA_PROOF=YES`.
