# Çağrılabilir ölü / paralel server action yüzeyi (Açık kanıtı)

**Tarih:** 2026-08-15  
**Risk:** Medium  
**Kategori:** Attack surface / Business logic inconsistency  
**Kaynak:** `backend-securityv2.md` bulgu D  
**Konum:** `lib/actions/vehicles.ts` (`aracEkle`, `aracDurumDegistir`)

---

## Özet

Canlı UI `app/actions/araclar.ts` kullanıyor. Eski kopya `lib/actions/vehicles.ts` hiçbir sayfadan import edilmiyor ama `"use server"` export olduğu için **doğrudan çağrılabilir**. Bu kopyada usta formdan `fiyat` / `iscilik` yazabiliyor; canlı yolda usta fiyatı sunucuda `null` yapılıyor. Durum değiştirme `businessId` süzgeci olmadan yalnızca `createdById` ile OPEN↔CLOSED toggle ediyor.

---

## Statik kanıt (2026-08-15)

```
file_exists=true
use_server=true
exports_aracEkle=true
exports_aracDurumDegistir=true
dead_writes_mechanic_price=true
dead_durum_no_businessId=true
ui_imports=(none)
```

### Canlı vs ölü fark

| Kural | Canlı `app/actions/araclar.ts` | Ölü `lib/actions/vehicles.ts` |
|-------|-------------------------------|-------------------------------|
| UI import | Var (formlar) | Yok |
| Usta fiyat/işçilik | `ustaMi ? null : ...` | `price: fiyat`, `labor: iscilik` |
| Durum değişimi | Ayrı akış / yetki | `createdById` only, `businessId` yok |

```
live: // Usta hesapları fiyat/işçilik giremez — formda görünmese bile sunucuda yok sayılır
live: price: ustaMi ? null : paraDegerineCevir(price),
dead: price: fiyat, labor: iscilik,
PARALEL_SERVER_ACTION_PROOF=YES
```

---

## Etki

- Düzeltmeler yalnızca canlı dosyaya uygulanmış; arka kapı eski kurallarla açık.
- Usta, ölü `aracEkle` ile fiyat yazabilir.
- Ölü `aracDurumDegistir` ile iş akışını OPEN/CLOSED’a zıplatabilir.

---

## Beklenen düzeltme

Kullanılmayan `lib/actions/vehicles.ts` dosyasını sil (veya canlı ile birebir hizala). Silmek saldırı yüzeyini kaldırır.

---

## Durum

**Açık** — `PARALEL_SERVER_ACTION_PROOF=YES`.
