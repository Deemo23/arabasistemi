# `parcaSil` IDOR açığı — kanıt raporu

**Durum:** Açık doğrulandı (henüz düzeltilmeden önce)  
**Risk:** High  
**Kategori:** Broken Access Control / IDOR  
**Kaynak:** `backend-security.md` bulgu 3  
**Tarih:** 13 Ağustos 2026  
**Konum:** `app/actions/araclar.ts` → `parcaSil`

Bu belge, kod incelemesi ve yerel veritabanında **geçici fixture** ile çalıştırılan bir kanıt testinin çıktısıdır. Üretim verisine dokunulmadı; test kayıtları silindi. Saldırı adımı veya zararlı payload yoktur.

---

## 1. Raporun iddiası

`backend-security.md`:

> Araç yetkisi `aracId` ile kontrol ediliyor; `parcaId` için `parca.vehicleId === aracId` yok. Yetkili olduğu bir araç üzerinden başka aracın parçasını silebilir.

---

## 2. Kod kanıtı (statik)

Düzeltme öncesi `parcaSil` özeti:

```ts
export async function parcaSil(aracId: string, parcaId: string) {
  await aracVeYetkiKontrol(aracId); // yalnızca aracId yetkisi

  const parca = await prisma.part.findUnique({ where: { id: parcaId } });
  // ↑ vehicleId bağlanmıyor

  if (!parca) return;

  await prisma.$transaction([
    prisma.part.delete({ where: { id: parcaId } }),
    // stockItemId varsa stok da artar
  ]);
}
```

| Adım | Kontrol | Sonuç |
|------|---------|--------|
| 1 | `aracVeYetkiKontrol(aracId)` | Kullanıcının **A aracı** üzerinde yetkisi var mı? |
| 2 | `findUnique({ id: parcaId })` | Parça **hangi araca** ait? **Kontrol yok** |
| 3 | `delete({ id: parcaId })` | Parça silinir — başka araca ait olsa bile |

Yetki nesnesi (`aracId`) ile silinen nesne (`parcaId`) birbirine bağlanmadığı için klasik **IDOR** oluşur.

---

## 3. Dinamik kanıt (fixture testi)

Yöntem: Prisma ile iki araç ve iki parça oluşturuldu. Mevcut `parcaSil` mantığı birebir çalıştırıldı:

- Yetki parametresi: **aracA**
- Silinecek `parcaId`: **parcaB** (aracB’ye ait)

### 3.1 Fixture

```
FIXTURE
  aracA=cmsrnu8c700003kktanbao56k
  aracB=cmsrnu8ca00013kktna7j4zfz
  parcaA=cmsrnu8cc00023kkt27zhnvjm vehicleId=cmsrnu8c700003kktanbao56k
  parcaB=cmsrnu8ce00033kkt8g2h1xm4 vehicleId=cmsrnu8ca00013kktna7j4zfz
```

### 3.2 Güvensiz yol

```
VULN_PATH
  yetki_aracId=cmsrnu8c700003kktanbao56k   ← A
  silinen_parcaId=cmsrnu8ce00033kkt8g2h1xm4 ← B’nin parçası
  parca.vehicleId=cmsrnu8ca00013kktna7j4zfz ← B
  vehicleId_eslesmesi=false
  IDOR_kosulu=true
```

### 3.3 Sonuç

```
AFTER_VULN_DELETE
  parcaB_hala_var=false   ← başka aracın parçası silindi
  parcaA_hala_var=true

IDOR_PROOF=YES
```

**Sonuç:** A araç yetkisi ile B aracının parçası silindi. Açık **kanıtlandı**.

Test sonrası fixture araç/parça kayıtları temizlendi.

---

## 4. Etki

| Etki | Açıklama |
|------|----------|
| Veri bütünlüğü | Başka iş emrinin parçaları yetkisiz silinebilir |
| Stok | Parçanın `stockItemId`’si varsa stok `increment` edilir → sayım bozulur |
| İş akışı | Yanlış araçta parça kaybı / maliyet hesabı sapması |

UI’da sil butonu kendi `aracId` + `parcaId` çiftini gönderir; ancak server action parametreleri istemci tarafından değiştirilebilir. Sunucu `vehicleId` bağlamadığı sürece IDOR geçerlidir.

---

## 5. Güvenli doğrulama notu

Bu kanıt:

- Gerçek kullanıcı oturumu çalmadan,
- Yalnızca geçici test kayıtlarıyla,
- `findUnique(id)` + `delete(id)` mantığını çalıştırarak üretildi.

Zararlı payload veya internete yönelik saldırı talimatı yoktur. Düzeltme sonrası kapanış: `idor-fix.md`.
