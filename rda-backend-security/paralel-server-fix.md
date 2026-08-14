# Çağrılabilir ölü / paralel server action yüzeyi — düzeltildi

**Durum:** Kapatıldı  
**Önceki risk:** Medium  
**Kaynak rapor:** `backend-securityv2.md` bulgu D  
**Kanıt (açık):** `paralel-server-acik.md`  
**Tarih:** 15 Ağustos 2026  
**Konum:** `lib/actions/vehicles.ts` (silindi); canlı yol: `app/actions/araclar.ts`

Bu belge, kullanılmayan paralel server action yüzeyinin nasıl kaldırıldığını anlatır.

---

## 1. Açık neydi? (kısa)

`lib/actions/vehicles.ts` UI’da kullanılmıyordu ama `"use server"` ile çağrılabiliyordu. Usta bu yoldan fiyat/işçilik yazabiliyor; canlı `aracEkle` ise ustada fiyatı `null` yapıyordu. `aracDurumDegistir` `businessId` olmadan OPEN↔CLOSED toggle ediyordu.

Kanıt: `PARALEL_SERVER_ACTION_PROOF=YES`, `ui_imports=(none)`.

---

## 2. Düzeltme

1. **`lib/actions/vehicles.ts` silindi** — saldırı yüzeyi kalktı.  
2. Yalnızca bu dosyaya hizmet eden **`AracEkleSemasi`** (`lib/validations.ts`) kaldırıldı (başka kullanım yoktu).  
3. Canlı araç ekleme / durum akışı **`app/actions/araclar.ts`** üzerinden devam ediyor (usta fiyat strip korundu).

Hizalama yerine silme seçildi: tek doğru uygulama kalsın, ikinci kopya yeniden sapmasın.

---

## 3. Neden yeterli?

| Kontrol | Önce | Sonra |
|---------|------|--------|
| `lib/actions/vehicles.ts` | Var, callable | Yok |
| UI import | Yok | — |
| Usta fiyat bypass yolu | Ölü action | Yok |
| Canlı `aracEkle` usta `price: null` | Var | Var |

Server action export olmayınca client’tan çağrılamaz.

---

## 4. Düzeltme sonrası doğrulama (2026-08-15)

```
STATIC_AFTER
  vehicles_ts_deleted=true
  leftover_refs=(none)
  live_aracEkle_mechanic_price_null=true

PARALEL_SERVER_FIXED=YES
```

---

## 5. Regresyon

- Panel araç ekleme (`app/actions/araclar` + formlar) etkilenmez.  
- `lib/actions/mechanics` / `lib/actions/auth` duruyor (UI kullanıyor).  
- Not: `aracDurumAyarla` (bulgu E) ayrı konu; bu düzeltmenin kapsamında değil.

---

## 6. Sonuç

| Alan | Değer |
|------|--------|
| Bulgu | Çağrılabilir ölü / paralel server action |
| Önceki kanıt | `PARALEL_SERVER_ACTION_PROOF=YES` |
| Düzeltme | `lib/actions/vehicles.ts` + kullanılmayan sema silindi |
| Retest | `PARALEL_SERVER_FIXED=YES` |
| Durum | **Düzeltildi** |

`backend-securityv2.md` bulgu D bu düzeltmeyle kapatılmış kabul edilir.
