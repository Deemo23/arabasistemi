# OtoPanel — Denetim Takip Listesi

> Denetim başlangıç tarihi: 2026-08-28
> Her alan tamamlandıkça "Durum" sütunu güncellenir ve aşağıdaki ilgili rapor bölümüne tam analiz yazılır.

---

## Özet Tablo

| Alan | Alt Kapsam | Durum | Kritik Sorun Sayısı | Not |
|---|---|---|---|---|
| **Finans** | Cari Ekstre, Faturalar, ödeme mantığı | Tamamlandı | 4 | |
| **Stok** | Stok Alımı, Stok Dışı Parçalar, Uyarılar | Tamamlandı | 2 | |
| **Araç İşleri** | Araçlar, Tamamlanan Araçlar, ödeme paneli | Tamamlandı | 3 | |
| **Kayıt** | Ustalar, Tedarikçiler | Tamamlandı | 1 | |
| **Güvenlik** | İşlem Geçmişi, Güvenlik Logları, Şifre Değiştir, yetki kontrolleri | Tamamlandı | 1 | |
| **Çapraz Kontrol** | Tüm alanların sınır bulgularını birleştir | Tamamlandı | 6 | |

---

## Durum Açıklamaları

| Durum | Anlamı |
|---|---|
| Bekliyor | Denetim henüz başlamadı |
| Devam Ediyor | Aktif olarak inceleniyor |
| Tamamlandı | İnceleme bitti, rapor aşağıda |

---

## Alan Raporları

Aşağıdaki bölümler, her alan denetimi tamamlandıkça doldurulacaktır.
Tamamlanmamış bölümler kasıtlı olarak boş bırakılmıştır.

---

### ALAN 1 — Finans

**Kapsam:** `app/panel/ciro/`, `app/panel/faturalar/`, `app/actions/araclar.ts` (odemeKaydet, fiyatlandirmaOnayla), `app/actions/fatura.ts`

**Durum:** Tamamlandı — 2026-08-28

---

#### F-01 · KRİTİK · Kısmi ödemede `collectedAmount` birikmez — üzerine yazar

| Alan | Değer |
|---|---|
| Dosya/satır | `app/actions/araclar.ts` sat. 474–483 |
| Etiket | İç |
| Önem | Kritik |

**Sorun:** `odemeKaydet()` içinde `collectedAmount: collectedHam` doğrudan formdan gelen değerle güncellenir; veritabanındaki önceki değere ekleme yapılmaz. Müşteri 300 TL ödedikten sonra 400 TL daha ödediğinde `collectedAmount` 700 değil 400 olur. Tam ödeme kontrolü (`odenenSayi >= netTutar`) her seferinde yalnızca son girilen tutarı `netTutar` ile karşılaştırır. Bu nedenle:
- Kısmi ödemeler yanlış birikir, ödeme geçmişi kaybolur.
- Müşteri gerçekte tam ödeme yapmış olsa bile sistem bunu algılayamayabilir (ya da tam ödeme yanlış tetiklenebilir).

**Kanıt:**
```
// sat. 474-483
await prisma.vehicle.update({
  where: { id: aracId },
  data: {
    collectedAmount: collectedHam,   // ← eski değerle toplanmıyor
    ...
  },
});
```
**Beklenen davranış:** `collectedAmount: { increment: odenenSayi }` veya önceki `collectedAmount` okunup toplanmalı; tam ödeme kontrolü kümülatif toplam üzerinden yapılmalı.

**Sınır etkisi:** Cari Ekstre'de `collectedAmount` gelir tabanı olarak kullanılır → gelir rakamları yanlış olur (Alan 1 / Ciro sınırı).

---

#### F-02 · KRİTİK · Cari Ekstre gider filtresi dönem filtresinden bağımsız — tüm zamanlar toplanıyor

| Alan | Değer |
|---|---|
| Dosya/satır | `app/panel/ciro/page.tsx` sat. 9–16, `ciro-dashboard.tsx` sat. 128–153 |
| Etiket | İç |
| Önem | Kritik |

**Sorun:** `CiroPage` içinde `toplamGider` tüm zamanların fatura giderlerini tek bir sayı olarak hesaplar ve client'a iletir. Kullanıcı dönem filtresi seçtiğinde araç gelirleri filtrelenir (`donemFiltrele`), ancak fatura gideri sabit kalır. Böylece "Bu ay" filtresi seçildiğinde ayın gelirleri ile tüm zamanların giderleri karşılaştırılır → Net Kâr/Gider her zaman hatalı gösterilir.

**Kanıt:**
```
// ciro/page.tsx sat. 9-16 — dönem filtresi yok
const faturalar = await prisma.invoice.findMany({
  where: { businessId: session.businessId },
  ...
});
const toplamGider = faturalar.reduce(...);  // tüm zamanlar

// ciro-dashboard.tsx sat. 153 — araçlar filtrelendi, gider filtrelenmedi
const netKar = brutKar - faturaGider;
```
**Beklenen davranış:** Tüm fatura verisi raw olarak client'a gönderilmeli; `donemFiltrele` ile dönem filtresi fatura giderlerine de uygulanmalı. Ya da server'da dönem parametresi alınarak sorguda `where: { date: { gte: bas, lte: bit } }` uygulanmalı.

**Sınır etkisi:** Finans alanının temel çıktısı olan Net Kâr güvenilmezdir → tüm yönetici kararları hatalı temele dayanır.

---

#### F-03 · Kritik · `aracVeYetkiKontrol` — `findUnique` businessId filtresi içermiyor (potansiyel IDOR)

| Alan | Değer |
|---|---|
| Dosya/satır | `app/actions/araclar.ts` sat. 126–153 |
| Etiket | İç (Güvenlik alanıyla sınır) |
| Önem | Kritik |

**Sorun:** `aracVeYetkiKontrol()` fonksiyonunda `prisma.vehicle.findUnique({ where: { id: aracId } })` sorgusu `businessId` filtresi içermez. Araç bulunamazsa veya businessId uyuşmazsa sonrasında manuel kontrol yapılıyor (`arac.businessId !== session.businessId`), ancak bu yaklaşım tüm araç alanlarının (plate, marka, müşteri adı) okunmasına izin verir — güvenlik logu yazılsa bile veri sızıntısı gerçekleşir. Daha güvenli yaklaşım `findUnique({ where: { id: aracId, businessId: session.businessId } })` şeklinde DB seviyesinde filtrelemektir; bu durumda null dönünce erişim reddedilir, araç bilgileri hiç okunmaz.

**Kanıt:**
```
// sat. 129 — businessId koşulu DB sorgusunda yok
const arac = await prisma.vehicle.findUnique({ where: { id: aracId } });

if (!arac || arac.businessId !== session.businessId || ...) {
  // güvenlik logu — ama arac.plate vs. zaten okundu
```

**Sınır etkisi:** Güvenlik alanını da etkiler (Alan 5 sınırı).

---

#### F-04 · Orta · `araciBeklemeyeAl` — ödeme alanları (`discount`, `collectedAmount`) sıfırlanmıyor

| Alan | Değer |
|---|---|
| Dosya/satır | `app/actions/araclar.ts` sat. 1012–1045 |
| Etiket | İç |
| Önem | Orta |

**Sorun:** `araciBeklemeyeAl()` fonksiyonu `pricedAt`, `paidAmount`, `labor`, `price`, `finishedAt` alanlarını sıfırlarken `discount` ve `collectedAmount` alanlarını sıfırlamaz. Araç tekrar fiyatlandırma → ödeme aşamasına girdiğinde eski iskonto ve tahsilat değerleri kalır; tam ödeme kontrolü (`aracOdemeTamamMi`) eski değerlerle hatalı sonuç üretebilir.

**Kanıt:**
```
// sat. 1019-1028 — discount ve collectedAmount eksik
data: {
  pricedAt: null,
  paidAmount: null,
  labor: null,
  price: null,
  finishedAt: null,
  status: "OPEN",
  // discount: null   ← YOK
  // collectedAmount: null  ← YOK
}
```

---

#### F-05 · Orta · `fiyatlandirmaOnayla` — `finishedAt` guard'ı yok, Beklemede aracına uygulanabilir

| Alan | Değer |
|---|---|
| Dosya/satır | `app/actions/araclar.ts` sat. 358–419 |
| Etiket | İç |
| Önem | Orta |

**Sorun:** `fiyatlandirmaOnayla()` action'ı yalnızca `session.role === "ADMIN"` kontrolü yapar; `finishedAt != null` kontrolü yoktur. Yönetici UI'da fiyatlandırma sekmesini görmeden doğrudan action'ı çağırırsa (`finishedAt = null` olan araçta), `pricedAt` set edilir ve araç fiyatlandırma sekmesine ilerler. İş akışı sekme mantığıyla korunsa da server action seviyesinde guard eksiktir.

**Beklenen davranış:** Action başında `if (!arac.finishedAt) return { hata: "Araç henüz tamamlanmadı." }` kontrolü eklenmeli.

---

#### F-06 · Orta · `TamamlananAraclar` — `iscilik` ve `brutKar` sabit 0 geçiliyor

| Alan | Değer |
|---|---|
| Dosya/satır | `app/panel/tamamlanan-araclar/page.tsx` sat. 125–126 |
| Etiket | İç |
| Önem | Orta |

**Sorun:** `TamamlananKart` bileşenine `iscilik={0}` ve `brutKar={0}` sabit değerleri geçilmektedir. Veriler DB'den çekilmesine rağmen (`parts` ve araç alanları `include` ile geliyor) bu değerler hesaplanıp bileşene iletilmiyor. Bileşenin bu alanları gösterip göstermediği bileşen koduna bağlı; ancak sunucu tarafında hesaplama atlanmış görünmektedir.

**Kanıt:**
```
// sat. 125-126
iscilik={0}
brutKar={0}
```

**Sınır etkisi:** Tamamlanan araçlar üzerinden gösterilen kâr bilgisi Cari Ekstre ile tutarsız olabilir (Alan 1 / Alan 3 sınırı).

---

#### F-07 · Düşük · `fatura.ts` — `faturaEkle`'de `activityLog` kaydı yok

| Alan | Değer |
|---|---|
| Dosya/satır | `app/actions/fatura.ts` sat. 51–69 |
| Etiket | İç (Güvenlik alanıyla sınır) |
| Önem | Düşük |

**Sorun:** `faturaEkle()` ve `faturaSil()` fonksiyonları `ActivityLog`'a kayıt yazmaz. Diğer tüm kritik action'lar (`stokEkle`, `aracEkle`, `parcaSil` vb.) log kaydeder. Fatura silme geri alınamaz bir işlemdir ve izlenebilirlik açısından log kaydı beklenir.

**Sınır etkisi:** İşlem Geçmişi sayfasında fatura işlemleri görünmez (Alan 5 sınırı).

---

#### F-08 · Düşük · `odemeKaydet` — `discount` hesaplamasında önceki değeri okuma mantığı karmaşık

| Alan | Değer |
|---|---|
| Dosya/satır | `app/actions/araclar.ts` sat. 464 |
| Etiket | İç |
| Önem | Düşük |

**Sorun:** `discountSayi = discountHam ? parseFloat(discountHam) : Number(aracMevcut?.discount ?? 0)` — form boş bırakılırsa eski DB değeri kullanılır, ancak form 0 gönderirse (string "0") eski değer korunmaz, 0 kullanılır. Bu davranış bilinçliyse dokümante edilmeli; bilinçsizse eski değer her durumda korunmalı ya da her zaman formdan gelen değer kullanılmalı.

---

#### Özet

| # | Bulgu | Önem | Etiket |
|---|---|---|---|
| F-01 | Kısmi ödemede collectedAmount birikmiyor, üzerine yazıyor | Kritik | İç |
| F-02 | Cari Ekstre gider dönem filtresi uygulanmıyor | Kritik | İç |
| F-03 | aracVeYetkiKontrol — findUnique'te businessId yok (IDOR riski) | Kritik | İç / Güvenlik sınırı |
| F-04 | araciBeklemeyeAl — discount ve collectedAmount sıfırlanmıyor | Orta | İç |
| F-05 | fiyatlandirmaOnayla — finishedAt guard'ı eksik | Orta | İç |
| F-06 | TamamlananAraclar — iscilik ve brutKar sabit 0 | Orta | İç / Alan 3 sınırı |
| F-07 | faturaEkle/faturaSil — ActivityLog kaydı yok | Düşük | İç / Alan 5 sınırı |
| F-08 | odemeKaydet — discount geri alma mantığı belirsiz | Düşük | İç |

**Kritik sorun sayısı: 4** (F-01, F-02, F-03 doğrudan kritik; F-04 kritik sonuç doğurabilir ama üretim etkisi orta düzeyde)

---

---

### ALAN 2 — Stok

**Kapsam:** `app/panel/stok/`, `app/panel/stok-alim/`, `app/panel/uyarilar/`, `app/actions/stok.ts`

**Durum:** Tamamlandı — 2026-08-28

---

#### S-01 · KRİTİK · `stokGuncelle` — `quantity` doğrudan üzerine yazılıyor, stok alımıyla tutarsız davranış

| Alan | Değer |
|---|---|
| Dosya/satır | `app/actions/stok.ts` sat. 300–310, `stok-guncelle-form.tsx` sat. 99 |
| Etiket | İç (Alan 3 Stok sınırı) |
| Önem | Kritik |

**Sorun:** `stokGuncelle()` action'ı `quantity` alanını `{ increment: n }` yerine doğrudan `data.quantity` olarak günceller (sat. 300–310, `...data` spread içinde). Bu demektir ki yönetici güncelleme formunu açıp kaydettiğinde, o anda gösterilen mevcut miktarı yeniden yazar. Eğer formun açılmasından kaydetmeye kadar geçen sürede başka bir parça eklenerek stok düşmüşse (`parcaEkle → stokSatirindanDus`), güncelleme o düşümü silecektir — stok sayısı gerçek miktarın üzerinde kalır. `stokEkle` ve `stokAlimiKaydet`'te ise `{ increment: quantity }` kullanılıyor; davranışlar birbiriyle tutarsız.

**Kanıt:**
```
// stok.ts sat. 300-310
await prisma.stockItem.update({
  where: { id: stokId },
  data: {
    ...data,        // ← data.quantity direkt yazılıyor
    brand: brand || null,
    ...
  },
});
```
**Beklenen davranış:** Güncelleme formu stok miktarını değiştirmek için ayrı, açık bir alan içermeli ya da miktar değişikliği ayrı bir action'la yapılmalı (örn. "Düzeltme girişi" olarak fark bazlı).

**Sınır etkisi:** Araç parçası eklenirken stok düşümü (Alan 3) ile güncelleme aynı anda gerçekleşirse stok sayısı gerçek değerin üstüne çıkabilir. Uyarı eşiği ve stok değeri hesabı da etkilenir.

---

#### S-02 · KRİTİK · `stokAlimiKaydet` — `existingStockId` seçilince unique constraint kontrolü atlanıyor, ad/partNo tutarsızlığı oluşabilir

| Alan | Değer |
|---|---|
| Dosya/satır | `app/actions/stok.ts` sat. 168–189 |
| Etiket | İç |
| Önem | Kritik |

**Sorun:** Kullanıcı "Mevcut stoğa bağla" ile bir `existingStockId` seçtiğinde, action doğrudan o satırı günceller ve `name`, `brand`, `partNo` alanlarını formdan gelen değerlerle **üzerine yazar** (sat. 178–181). Bu şu sorunlara yol açar:
1. Formda farklı `name` veya `partNo` girilirse `@@unique([businessId, name, partNo, supplierId])` kısıtını ihlal edebilecek yeni bir kombinasyon oluşabilir ve başka bir satırla çakışır.
2. Kullanıcı yanlışlıkla farklı ürün adı girerse mevcut stok satırının adı kalıcı olarak değişir.
3. Stok alımının tarihsel kaydı (`StockPurchase`) `name`'i formdan alır; ama `StockItem.name` artık farklıysa geçmiş ve güncel kayıt arasında isim tutarsızlığı oluşur.

**Kanıt:**
```
// sat. 175-188 — mevcut satırın adı ve partNo'su güncelleniyor
await prisma.stockItem.update({
  where: { id: mevcut.id },
  data: {
    name,          // ← formdan gelen değer, mevcut değerin üzerine yazar
    partNo: partNo || mevcut.partNo || null,
    ...
  },
});
```
**Beklenen davranış:** `existingStockId` kullanıldığında `name`, `brand`, `partNo` alanları değiştirilmemeli; yalnızca `quantity`, `buyPrice`, `sellPrice` güncellenmeli. Form bu modda söz konusu alanları salt okunur göstermeli.

---

#### S-03 · Orta · `stokEkle` — mevcut satır güncellenirken `supplierId` güncellenmediğinden tedarikçi tutarsız kalabilir

| Alan | Değer |
|---|---|
| Dosya/satır | `app/actions/stok.ts` sat. 89–98 |
| Etiket | İç (Alan 4 Kayıt sınırı) |
| Önem | Orta |

**Sorun:** `stokEkle()` mevcut satır bulursa `update` içinde `supplier` ve `supplierId` alanlarını güncellemez (sat. 89–98'de bu alanlar yok). Yeni stok ekleme formu (`stok-form.tsx`) tedarikçi seçtirse ve aynı `name+partNo` kombinasyonu mevcutsa, seçilen yeni tedarikçi `StockItem`'a yansımaz. `stokAlimiKaydet`'te ise tedarikçi güncelleniyor (sat. 184–185); iki action arasında tutarsızlık var.

---

#### S-04 · Orta · `stokAlimForm` — fiyat validasyonu yalnızca client-side, sunucuda tekrarlanmıyor

| Alan | Değer |
|---|---|
| Dosya/satır | `stok-alim-form.tsx` sat. 181–209, `app/actions/stok.ts` sat. 25–37 |
| Etiket | İç |
| Önem | Orta |

**Sorun:** Formda "Satış fiyatı alış fiyatından küçük olamaz" uyarısı yalnızca client-side JavaScript ile gösterilir (`fiyatHata` state). `stokAlimiKaydet` Zod şemasında (`StokAlimSchema`) `buyPrice <= sellPrice` kısıtı yoktur. Form devre dışı bırakılırsa ya da doğrudan action çağrılırsa satış fiyatı alış fiyatının altında kaydedilebilir. Bu durumda Cari Ekstre'de negatif parça kârı hesaplanır.

**Sınır etkisi:** `ciro/page.tsx`'te `stokParcaKari = (sellPrice - buyPrice) * quantity` hesabı — satış < alış ise negatif kâr görünür ama `Math.max(0, ...)` ile sıfırlanır, gerçek zarar görünmez (Alan 1 sınırı).

---

#### S-05 · Orta · Uyarı eşiği (`quantity <= 2`) sabit kodlanmış, yapılandırılamaz

| Alan | Değer |
|---|---|
| Dosya/satır | `app/panel/uyarilar/page.tsx` sat. 17, `app/panel/layout.tsx` (sidebar rozet) |
| Etiket | İç |
| Önem | Orta |

**Sorun:** Düşük stok eşiği `quantity: { lte: 2 }` hem Uyarılar sayfasında hem layout'taki rozet sorgusunda sabit kodlanmıştır. İşletme büyüklüğüne göre eşiğin farklılaştırılması şu anda mümkün değil. Eşik tutarsız değiştirilirse (bir yerde değişip diğerinde unutulursa) rozet ile sayfa farklı sonuç gösterir. Mevcut haliyle iki ayrı sorguda aynı sabit kullanıldığı sürece işlevsel sorun yoktur; ancak değişime kapalı tasarım kırılganlık yaratır.

---

#### S-06 · Düşük · `stokSil` — bağlı `Part` kayıtlarında `stockItemId` `SetNull` olur ama kullanıcıya bildirim yok

| Alan | Değer |
|---|---|
| Dosya/satır | `app/actions/stok.ts` sat. 332–357, `prisma/schema.prisma` sat. 180 |
| Etiket | İç (Alan 3 sınırı) |
| Önem | Düşük |

**Sorun:** Şemada `Part.stockItemId` ilişkisi `onDelete: SetNull` olarak tanımlı. Stok kalemi silindiğinde bağlı `Part` kayıtları `stockItemId = null` olur — bu kayıtlar artık "elle eklenmiş parça" gibi davranır ve stok iadesi yapılabilir olmaktan çıkar. `stokSil` action'ı bu durumu kullanıcıya bildirmez; kaç tane aktif araç parçasının etkileneceği gösterilmez. `stokSil` çağrılmadan önce bağlı `Part` sayısı sorgulanıp uyarı gösterilmesi gerekir.

**Sınır etkisi:** Etkilenen parçalar Cari Ekstre'de "stok dışı parça" olarak yeniden sınıflandırılır (Alan 1 sınırı).

---

#### S-07 · Düşük · `stokAlimPage` — son 30 alım sabit; filtreleme/sayfalama yok

| Alan | Değer |
|---|---|
| Dosya/satır | `app/panel/stok-alim/page.tsx` sat. 21–29 |
| Etiket | İç |
| Önem | Düşük |

**Sorun:** `take: 30` sabit kodlanmış; tarih veya tedarikçiye göre filtreleme yok. Yoğun işletmelerde eski alımlar görüntülenemez ve denetim yapılamaz. İşlevsel değil; eksik özellik.

---

#### Özet

| # | Bulgu | Önem | Etiket |
|---|---|---|---|
| S-01 | stokGuncelle — quantity doğrudan üzerine yazılıyor, race condition / tutarsız güncelleme | Kritik | İç / Alan 3 sınırı |
| S-02 | stokAlimiKaydet — existingStockId seçilince name/partNo üzerine yazılıyor | Kritik | İç |
| S-03 | stokEkle — güncelleme yolunda supplierId yazılmıyor | Orta | İç / Alan 4 sınırı |
| S-04 | Fiyat validasyonu client-only; sunucuda buyPrice <= sellPrice kontrolü yok | Orta | İç / Alan 1 sınırı |
| S-05 | Uyarı eşiği sabit kodlanmış, yapılandırılamaz | Orta | İç |
| S-06 | stokSil — bağlı Part kayıtları SetNull olduğu kullanıcıya bildirilmiyor | Düşük | İç / Alan 1,3 sınırı |
| S-07 | Son 30 alım sabit; filtreleme/sayfalama yok | Düşük | İç |

**Kritik sorun sayısı: 2**

---

---

### ALAN 3 — Araç İşleri

**Kapsam:** `app/panel/araclar/`, `app/panel/tamamlanan-araclar/`, `app/actions/araclar.ts` (araç ve parça işlemleri, ödeme paneli)

**Durum:** Tamamlandı — 2026-08-28

---

#### A-01 · KRİTİK · Usta aracını `pricedAt` sonrası da silebilir — finansal kayıtlar siliniyor

| Alan | Değer |
|---|---|
| Dosya/satır | `usta-arac-detay.tsx` sat. 406–423, `app/actions/araclar.ts` sat. 915–941 |
| Etiket | İç (Alan 1 Finans sınırı) |
| Önem | Kritik |

**Sorun:** `UstaAracSilButonu` bileşeni `!arac.fiyatlandirildiMi` koşuluna göre sayfada gösterilmemekte, ancak `aracSil` action'ı içinde yalnızca `aracVeYetkiKontrol` çağrılıyor — araç ustaya ait olduğu sürece (`createdById === session.userId`) silmeye izin veriliyor. Usta düzenleme formundaki "Düzenle" butonu `!arac.fiyatlandirildiMi` ile gizlendiğinde `UstaAracSilButonu` da gizlenirse de UI koşulu ile action koruması farklı yerlerde tanımlanmıştır; doğrudan action çağrısıyla veya bileşen koşul hatasıyla usta fiyatlandırılmış/ödenmiş araca `aracSil` uygulayabilir. Fiyatlandırılmış veya ödeme aşamasındaki bir araç silinirse `paidAmount`, `collectedAmount`, `pricedAt` ve bağlı `Part` kayıtları da cascade ile silinir; Cari Ekstre'de hayalet gelir kalmaları önlenemez.

**Beklenen davranış:** `aracSil` action'ında `arac.pricedAt != null || arac.paidAt != null` durumunda MECHANIC rolü için silme engellenmeli; yalnızca ADMIN silebilmeli.

---

#### A-02 · KRİTİK · `parcaEkle` — stok düşümü fiyatlandırma aşamasında da yapılabiliyor, `paidAmount` güncellenmez

| Alan | Değer |
|---|---|
| Dosya/satır | `app/actions/araclar.ts` sat. 578–717, `arac-detay-form.tsx` sat. 267–268 |
| Etiket | İç (Alan 1 Finans sınırı) |
| Önem | Kritik |

**Sorun:** `parcaEkle` action'ı araç aşamasını (`finishedAt`, `pricedAt`) kontrol etmez; herhangi bir açık araçta her zaman çağrılabilir. UI'da `!asamaOdeme && !asamaTamamlandi` koşuluyla parça listesi ödeme/tamamlandı aşamasında gizlenir, ancak:
1. Fiyatlandırma aşamasındayken parça eklenebilir (UI'da `ParcaListesi` görünür, `silmeGoster` ve `fiyatDuzenleGoster` aktif). Bu durumda stok düşümü gerçekleşir ama `paidAmount` değişmez → müşteriden eksik para alınır.
2. Action seviyesinde fiyatlandırma/ödeme aşamasında parça ekleme yasağı yoktur; doğrudan çağrıyla da tetiklenebilir.

**Kanıt:** `arac-detay-form.tsx` sat. 267–268: `silmeGoster={!asamaFiyatlandirma}`, `fiyatDuzenleGoster={asamaFiyatlandirma}` — fiyatlandırma aşamasında parça görünür ve fiyat düzenlenebilir; `parcaEkle` formu da aynı koşulda açıktır.

**Beklenen davranış:** `parcaEkle` action'ında `arac.pricedAt != null` durumunda yeni parça ekleme reddedilmeli. `parcaSil` için de aynı kural geçerli (stok iadesi + `paidAmount` tutarsızlığı).

---

#### A-03 · KRİTİK · `toplamFiyat` hesabı detay sayfasında `arac.price` içeriyor, `paidAmount`'tan farklı

| Alan | Değer |
|---|---|
| Dosya/satır | `app/panel/araclar/[id]/page.tsx` sat. 119–120 |
| Etiket | İç (Alan 1 Finans sınırı) |
| Önem | Kritik |

**Sorun:** Araç detay sayfasında `toplamFiyat = Number(arac.price ?? 0) + Number(arac.labor ?? 0) + parcaSatisi` olarak hesaplanıyor. Bu değer `AdminOdemePanel`'e `toplamFiyat` prop'u olarak geçiliyor ve `paidAmount` null/sıfır olduğunda fallback olarak kullanılıyor (sat. 200: `paidAmount={Number(arac.paidAmount ?? 0) || toplamFiyat}`). Ancak `fiyatlandirmaOnayla` action'ında `paidAmount = iscilikSayi + parcaSatisi` — yani `arac.price` dahil edilmiyor. Aynı araç için iki farklı hesaplama modeli mevcuttur:
- Detay sayfası: `price + labor + parcaSatisi`
- `fiyatlandirmaOnayla`: `labor + parcaSatisi`

`arac.price` her zaman null ise fark yoktur; ancak `aracGuncelle` yoluyla `price` doldurulabilir ve bu durumda ödeme panelindeki "Alınacak tutar" ile DB'deki `paidAmount` arasında uçurum oluşur.

---

#### A-04 · Orta · `aracBitir` — zaten `finishedAt` set edilmiş araca tekrar çağrılabilir, idempotent değil

| Alan | Değer |
|---|---|
| Dosya/satır | `app/actions/araclar.ts` sat. 527–549 |
| Etiket | İç |
| Önem | Orta |

**Sorun:** `aracBitir()` içinde `arac.finishedAt != null` kontrolü yok; fonksiyon her çağrıda `finishedAt = new Date()` ve `status = READY` yazar. Hâlihazırda bitti işaretli ve fiyatlandırma aşamasına girmiş bir araçta `aracBitir` tekrar çağrılırsa `finishedAt` güncelleşir (log'da "bitti işaretlendi" kaydı oluşur) ve `status` tekrar READY yapılır — `pricedAt` varsa aşama mantığını karıştırabilir.

---

#### A-05 · Orta · Usta görünümünde `stoklar` tüm stok listesini içeriyor — gereksiz veri sızıntısı

| Alan | Değer |
|---|---|
| Dosya/satır | `app/panel/araclar/[id]/page.tsx` sat. 47–51, `usta-arac-detay.tsx` sat. 93–101 |
| Etiket | İç (Alan 5 Güvenlik sınırı) |
| Önem | Orta |

**Sorun:** Araç detay sayfasında usta rolü için `stoklar` tam liste (`findMany` tüm `StockItem`) client bileşene geçiliyor. Bu liste `sellPrice`, `quantity`, `supplierId` gibi ticari hassas bilgileri içeriyor. Usta görünümünde stok listesi yalnızca parça ekleme dropdown'u için kullanılıyor; `buyPrice` ve `supplierId` bu amaç için gerekli değil. Gereksiz alanlar `select` ile budanmalı.

---

#### A-06 · Orta · `parcaSil` — fiyatlandırma/ödeme aşamasında çağrılabilir, `paidAmount` güncellenmez

| Alan | Değer |
|---|---|
| Dosya/satır | `app/actions/araclar.ts` sat. 878–913 |
| Etiket | İç (Alan 1 Finans sınırı) |
| Önem | Orta |

**Sorun:** `parcaSil()` içinde araç aşaması kontrol edilmiyor. UI'da ödeme/tamamlandı aşamasında `silmeGoster={false}` ile buton gizleniyor, ancak fiyatlandırma aşamasında `silmeGoster={!asamaFiyatlandirma}` = `false` olduğundan parça silinemez (doğru). Fakat doğrudan action çağrısıyla her aşamada silinebilir. Öte yandan `pricedAt` sonrasında parça silinirse stok iadesi yapılır ama `paidAmount` güncellenmez → müşteriden fazla para alınır.

---

#### A-07 · Düşük · `araclar/page.tsx` — üç ayrı sorgu yerine tek `findMany` + client filtreleme daha tutarlı olurdu

| Alan | Değer |
|---|---|
| Dosya/satır | `app/panel/araclar/page.tsx` sat. 14–30 |
| Etiket | İç |
| Önem | Düşük |

**Sorun:** Beklemede, fiyatlandırma ve ödeme sekmeleri için üç ayrı DB sorgusu çalışıyor. İki sorgu arasında geçen sürede yeni bir araç aşama değiştirirse aynı araç iki sekmede birden (veya hiçbirinde) görünebilir. Tek `findMany` + client tarafı sekme ayrımı (SYSTEM_MAP'te belgelendiği gibi) tutarlılığı artırır. Mevcut uygulama SYSTEM_MAP ile tutarsız.

---

#### A-08 · Düşük · `tamamlanan-araclar` — `buyPrice`/`discount` olmadan `parts` geliyor, kâr hesabı yapılamıyor

| Alan | Değer |
|---|---|
| Dosya/satır | `app/panel/tamamlanan-araclar/page.tsx` sat. 24–34 |
| Etiket | İç (Alan 1 Finans sınırı) |
| Önem | Düşük |

**Sorun:** `include: { parts: { select: { id, name, number, quantity, sellPrice } } }` — `buyPrice` ve `discount` alanları getirilmiyor. Kâr hesabı yapılmak istenseydi eksik kalırdı. F-06 ile de bağlantılı: `iscilik={0}` ve `brutKar={0}` sabit geçildiğinden hesap zaten yapılmıyor; bu sorun şimdilik işlevsiz ama gelecek bir kâr hesabı eklenirse hata kaynağı olacak.

---

#### Özet

| # | Bulgu | Önem | Etiket |
|---|---|---|---|
| A-01 | Usta pricedAt/paidAt sonrası da aracı silebilir | Kritik | İç / Alan 1 sınırı |
| A-02 | parcaEkle fiyatlandırma aşamasında stok düşüyor, paidAmount güncellenmez | Kritik | İç / Alan 1 sınırı |
| A-03 | toplamFiyat hesabı arac.price ekliyor, paidAmount hesabından farklı | Kritik | İç / Alan 1 sınırı |
| A-04 | aracBitir idempotent değil, finishedAt koruması yok | Orta | İç |
| A-05 | Usta görünümüne gereksiz stok alanları (buyPrice, supplierId) geçiliyor | Orta | İç / Alan 5 sınırı |
| A-06 | parcaSil fiyatlandırma/ödeme aşamasında çağrılabilir, paidAmount güncellenmez | Orta | İç / Alan 1 sınırı |
| A-07 | Araçlar sayfası 3 ayrı sorgu yapıyor, tutarsızlık riski var | Düşük | İç |
| A-08 | TamamlananAraclar parts sorgusunda buyPrice ve discount eksik | Düşük | İç / Alan 1 sınırı |

**Kritik sorun sayısı: 3**

---

---

### ALAN 4 — Kayıt

**Kapsam:** `app/panel/ustalar/`, `app/panel/tedarikciler/`, `app/actions/ustalar.ts`, `app/actions/tedarikciler.ts`

**Durum:** Tamamlandı — 2026-08-28

---

#### K-01 · KRİTİK · Tedarikçi borç hesabı `stokDisiParcalar`'ı yanlış filtreler — tamamlanmamış araçların borçları da toplanıyor

| Alan | Değer |
|---|---|
| Dosya/satır | `tedarikciler/page.tsx` sat. 16–19, `tedarikciler/[id]/page.tsx` sat. 27–32 |
| Etiket | İç (Alan 1 Finans sınırı) |
| Önem | Kritik |

**Sorun:** Tedarikçi borç hesabı yapılırken `parts` ilişkisi `{ stockItemId: null, buyPrice: { not: null } }` filtresiyle çekiliyor — yani stok dışı, alış fiyatı olan tüm parçalar borç sayılıyor. Ancak bu parçalar aktif araçlara (henüz ödeme alınmamış, hatta sadece eklendi aşamasındaki) ait olabilir. Tedarikçiye yönelik borç, o parçanın alınmasıyla oluşur; araç ödeme durumuna (`paidAt`) bağlı değildir — bu kısmen doğru bir modelleme. Asıl sorun şudur: `parcaSil` ile araçtan silinen parçaların borç kaydı geriye dönük düzeltilmiyor (ilişkili `Part` silinince `supplierId` kaybolur, ama daha önce oluşmuş borç hiç kaydedilmemişti çünkü `SupplierPayment` yalnızca ödeme kaydeder). Bu modelde tedarikçi borcu `Part` tablosundan anlık hesaplanıyor — parça silinirse borç otomatik düşüyor (doğru); ancak `stokSil` (S-06) ile `Part.stockItemId = null` olunca stok dışı parça gibi ikinci kez borç hesabına giriyor. Tedarikçi silindi ama `Part.supplierId` referansı `SetNull` olduğunda o parça artık hiçbir tedarikçinin borcuna girmez — silinme öncesinde ödeme yapılmamışsa borç kaybolur.

**Somut senaryo:** Stok kalemi silinir → `Part.stockItemId = null` → aynı `Part` hem `stokDisiParcalar` borcuna girer hem de `stokAlimBorcu`'nda `StockPurchase` kaydı var → aynı parça için çift borç hesaplanır.

**Beklenen davranış:** `StockItem` silinirken bağlı `Part`'ların `supplierId`'si ve `buyPrice`'ı korunuyor — borç hesabında `stockItemId` durumuna göre değil `supplierId` varlığına göre filtreleme yapılmalı; ya da silinme senaryosu için `SupplierPayment` modeline geçilmeli.

---

#### K-02 · Orta · `ustaGuncelle` — `email` benzersizlik kontrolünde `businessId` filtresi yok

| Alan | Değer |
|---|---|
| Dosya/satır | `app/actions/ustalar.ts` sat. 164–171 |
| Etiket | İç (Alan 5 Güvenlik sınırı) |
| Önem | Orta |

**Sorun:** `ayniKullaniciAdi` kontrolünde `prisma.user.findFirst({ where: { email, NOT: { id: ustaId } } })` kullanılıyor; `businessId` filtresi yok. Bu demektir ki farklı bir işletmede aynı `email`'i kullanan usta varsa güncelleme "Bu kullanıcı adı başka bir hesapta kullanılıyor." hatası döner — işlevsel değil ama bilgi sızdırır (başka işletmede o email'in var olduğu anlaşılır). `ustaEkle`'de ise `findUnique({ where: { email } })` ile aynı sorun mevcut; her iki action'da da `businessId` koşulu eklenmeli.

---

#### K-03 · Orta · `ustalar/page.tsx` — `tahsilEdilen` yalnızca `labor` topluyor, parça kârını dahil etmiyor

| Alan | Değer |
|---|---|
| Dosya/satır | `app/panel/ustalar/page.tsx` sat. 39–43 |
| Etiket | İç |
| Önem | Orta |

**Sorun:** Her usta için "kazanç" metriği `u.vehicles.reduce((t, v) => t + Number(v.labor ?? 0), 0)` hesabıyla yalnızca işçilik ücretini topluyor. Ustanın eklediği parçaların getirdiği kâr bu metriğe dahil değil. Usta sıralaması ve performans değerlendirmesi eksik bir metriğe dayanıyor. Adı "tahsilEdilen" olduğundan beklenti yönlendirici; gerçekte sadece işçilik.

---

#### K-04 · Orta · `tedarikciSil` — bağlı stok, parça, ödeme kayıtlarından önce uyarı yok

| Alan | Değer |
|---|---|
| Dosya/satır | `app/actions/tedarikciler.ts` sat. 165–188 |
| Etiket | İç (Alan 1, 2 sınırı) |
| Önem | Orta |

**Sorun:** `tedarikciSil()` doğrudan `prisma.supplier.delete()` çağırıyor. Şemada `Supplier → StockItem`, `StockPurchase`, `Part`, `SupplierPayment` ilişkileri `onDelete: SetNull` ile tanımlı. Bu demektir ki tedarikçi silinince:
- Bağlı `StockItem.supplierId` → null (tedarikçisiz stok)
- Bağlı `Part.supplierId` → null (borç hesabından düşer)
- Bağlı `StockPurchase.supplierId` → null (tarihsel alım kaydı tedarikçisiz kalır)
- Bağlı `SupplierPayment` → cascade (tüm ödeme geçmişi silinir)

Kullanıcıya silmeden önce kaç kayıt etkileneceği gösterilmiyor; geri alınamaz.

---

#### K-05 · Düşük · `ustaSil` — cascade hatası genel mesajla gizleniyor, hangi araçlar var gösterilmiyor

| Alan | Değer |
|---|---|
| Dosya/satır | `app/actions/ustalar.ts` sat. 99–111 |
| Etiket | İç |
| Önem | Düşük |

**Sorun:** `ustaSil()` içinde `try/catch` genel hata mesajı döndürüyor: "Bu usta silinemedi. Kayıtlı araçları olabilir." Yönetici hangi araçların engellediğini göremez. Silmeden önce `Vehicle.findMany({ where: { createdById: ustaId } })` ile araç sayısı sorgulanıp gösterilmeli.

---

#### K-06 · Düşük · `tedarikciBorcOde` — tutar sınırı yok, maksimum ödeme kontrolü yok

| Alan | Değer |
|---|---|
| Dosya/satır | `app/actions/tedarikciler.ts` sat. 132–137 |
| Etiket | İç |
| Önem | Düşük |

**Sorun:** Manuel borç ödeme tutarı için yalnızca `> 0` ve format kontrolü yapılıyor; mevcut borç miktarını aşan ödeme kaydedilebilir. Bu negatif `netBorc` üretir (tedarikçide alacak görünür) — kasıtlı alacak girişi yapılmak isteniyorsa belgelenmiş olmalı; kasıtsızsa üst limit eklenmeli.

---

#### K-07 · Düşük · `tedarikciGuncelle` — `name` güncellenince `StockItem.supplier` metin alanı güncellenmez

| Alan | Değer |
|---|---|
| Dosya/satır | `app/actions/tedarikciler.ts` sat. 91–100, `prisma/schema.prisma` StockItem.supplier |
| Etiket | İç (Alan 2 Stok sınırı) |
| Önem | Düşük |

**Sorun:** `StockItem` ve `StockPurchase` tablolarında `supplier` adında düz metin alanı var (normalize edilmemiş denormalize kopya). Tedarikçi adı değiştirildiğinde bu metin alanları güncellenmez → stok listesinde eski tedarikçi adı görünmeye devam eder. `StockItem.supplier` yerine `supplierId` üzerinden join yapılması bu sorunu kökten çözer; mevcut haliyle tutarsızlık kalıcıdır.

---

#### Özet

| # | Bulgu | Önem | Etiket |
|---|---|---|---|
| K-01 | Tedarikçi borç hesabı: stokSil sonrası çift borç; SetNull sonrası kayıp borç riski | Kritik | İç / Alan 1,2 sınırı |
| K-02 | ustaGuncelle/ustaEkle email benzersizliğinde businessId filtresi yok | Orta | İç / Alan 5 sınırı |
| K-03 | ustalar sayfasında tahsilEdilen yalnızca işçilik; parça kârı dahil değil | Orta | İç |
| K-04 | tedarikciSil önce etki analizi göstermiyor, geri alınamaz | Orta | İç / Alan 1,2 sınırı |
| K-05 | ustaSil genel hata mesajı, hangi araçlar engellediği bilinmiyor | Düşük | İç |
| K-06 | tedarikciBorcOde tutar üst sınırı yok, negatif borç oluşabilir | Düşük | İç |
| K-07 | tedarikciGuncelle name değişince StockItem.supplier metin alanı güncellenmiyor | Düşük | İç / Alan 2 sınırı |

**Kritik sorun sayısı: 1**

---

---

### ALAN 5 — Güvenlik

**Kapsam:** `app/panel/gecmis/`, `app/panel/guvenlik-loglari/`, `app/panel/sifre/`, `lib/dal.ts`, `lib/session.ts`, `lib/login-rate-limit.ts`, `lib/activity-log.ts`, yetki kontrolleri (tüm server actions)

**Durum:** Tamamlandı — 2026-08-28

---

#### G-01 · KRİTİK · Bilinmeyen email brute-force denemeleri ActivityLog'a yazılmıyor

| Alan | Değer |
|---|---|
| Dosya/satır | `app/actions/auth.ts` sat. 93–107 |
| Etiket | İç |
| Önem | Kritik |

**Sorun:** `girisYap()` içinde kullanıcı bulunamazsa `guvenlikLogKaydet` çağrılmıyor (sat. 95'teki `if (kullanici)` koşulu). Bilinmeyen email adreslerine yönelik brute-force denemeleri `LoginRateLimit` sayacını artırır ama `ActivityLog`'a hiç yazılmaz. Güvenlik Logları sayfasında bu denemeler görünmez — saldırı denetim izinde kaybolur. Benzer sorun `GIRIS_KILITLI` logunda da var: kullanıcı DB'de yoksa `basarisizGirisGuvenlikLogu` `return` yapar ve kilit olayı loglanmaz.

**Beklenen davranış:** Bilinmeyen email denemeleri en azından IP bazlı olarak sistem genelinde bir log kaydına düşmeli.

---

#### G-02 · Orta · `sifreDegistir` — başarı durumunda ActivityLog kaydı yok

| Alan | Değer |
|---|---|
| Dosya/satır | `app/actions/auth.ts` sat. 139–190 |
| Etiket | İç (Alan 4 Kayıt sınırı) |
| Önem | Orta |

**Sorun:** `sifreDegistir()` başarılı olduğunda `tokenVersion` artırılıp yeni oturum oluşturuluyor, ancak `logKaydet` veya `guvenlikLogKaydet` çağrısı yok. Kullanıcı kendi şifresini değiştirdiğinde bu işlem ne İşlem Geçmişi'nde ne de Güvenlik Logları'nda görünür. `ustaGuncelle` şifre değiştirince "şifre değiştirildi" logu yazıyor — tutarsızlık.

---

#### G-03 · Orta · Rate limit sabit pencere kullanıyor — pencere sınırında ek deneme hakkı

| Alan | Değer |
|---|---|
| Dosya/satır | `lib/login-rate-limit.ts` sat. 70–92 |
| Etiket | İç |
| Önem | Orta |

**Sorun:** `basarisizGirisKaydet()` içinde `simdi - mevcut.pencereBaslangic.getTime() > PENCERE_MS` koşulu sağlanırsa `pencereBaslangic` yeni deneme anına güncelleniyor ve sayaç 1'e sıfırlanıyor. Bu "sabit pencere" yaklaşımıdır. Klasik saldırı: 14 dakika 59 saniye bekle → 5 deneme yap → pencere sıfırla → tekrar 5 deneme. 30 dakikada 10 deneme yapılabilir. Kayan pencere (sliding window) bu açığı kapatır.

---

#### G-04 · Orta · Finansal işlemler (fatura ekleme/silme, tedarikçi borç ödeme) ActivityLog'a yazılmıyor

| Alan | Değer |
|---|---|
| Dosya/satır | `app/actions/tedarikciler.ts` sat. 139–162, `app/actions/fatura.ts` |
| Etiket | İç (Alan 1, 4 sınırı) |
| Önem | Orta |

**Sorun:** F-07 ve K-04 bulgularıyla da bağlantılı: fatura ekleme/silme ve manuel tedarikçi borç ödeme işlemleri İşlem Geçmişi'nde hiç görünmüyor. Bu işlemler geri alınamaz finansal kayıtlardır; denetim izi eksik.

---

#### G-05 · Orta · `verifySession` cache() — aynı istek içinde oturum iptali gecikmeli algılanır

| Alan | Değer |
|---|---|
| Dosya/satır | `lib/dal.ts` sat. 15–45 |
| Etiket | İç |
| Önem | Orta |

**Sorun:** `verifySession` React `cache()` ile sarmalanmıştır — aynı server render içinde birden fazla çağrıda DB sorgusu tekrarlanmaz. `tokenVersion` kontrolü session cookie'sindeki değeri DB değeriyle karşılaştırıyor; bu doğru. Ancak aynı istek içinde `cache()` geçersiz token'lı oturumu hâlâ "geçerli" sayar. Yönetici bir ustanın şifresini değiştirirken usta aynı anda istek atıyorsa, ustanın o istek içindeki diğer action çağrıları hâlâ cache'lenmiş eski session ile geçer.

---

#### G-06 · Düşük · `gecmis/page.tsx` — arama parametresi uzunluk sınırı yok, performans riski

| Alan | Değer |
|---|---|
| Dosya/satır | `app/panel/gecmis/page.tsx` sat. 69–71 |
| Etiket | İç |
| Önem | Düşük |

**Sorun:** `ara` parametresi `trim()` dışında sanitize edilmeden `{ contains: ara.trim(), mode: "insensitive" }` sorgusuna geçiliyor. Prisma parametreli sorgu kullandığından SQL injection riski yoktur. Ancak uzunluk sınırı yok; çok uzun arama metni veritabanı yükü oluşturabilir. `%` gibi karakterler Prisma'nın `contains` çevirisi ile anlamsız ama yavaş sorgular üretebilir.

---

#### G-07 · Düşük · `getOptionalSession` — geçersiz token cookie'yi temizlemiyor

| Alan | Değer |
|---|---|
| Dosya/satır | `lib/dal.ts` sat. 58–84 |
| Etiket | İç |
| Önem | Düşük |

**Sorun:** `getOptionalSession` token geçersiz olduğunda `deleteSession()` çağırmadan `null` döndürüyor. `verifySession`'da `deleteSession()` çağrılıyor. Geçersiz token cookie'si `getOptionalSession` kullanan sayfalarda temizlenmeden kalır; tekrar ziyarette gereksiz DB sorgusu yapılır.

---

#### G-08 · Düşük · Sayfa boyutları iki log sayfasında farklı sabit kodlanmış

| Alan | Değer |
|---|---|
| Dosya/satır | `guvenlik-loglari/page.tsx` sat. 34, `gecmis/page.tsx` sat. 65 |
| Etiket | İç |
| Önem | Düşük |

**Sorun:** Güvenlik Logları 40, İşlem Geçmişi 50 kayıt/sayfa gösteriyor. Tutarsız; merkezi bir sabit tanımı olmalı.

---

#### Özet

| # | Bulgu | Önem | Etiket |
|---|---|---|---|
| G-01 | Bilinmeyen email brute-force denemeleri loglanmıyor | Kritik | İç |
| G-02 | sifreDegistir başarısında ActivityLog kaydı yok | Orta | İç / Alan 4 sınırı |
| G-03 | Rate limit sabit pencere, kayan pencere değil | Orta | İç |
| G-04 | Finansal işlemler ActivityLog'a yazılmıyor | Orta | İç / Alan 1,4 sınırı |
| G-05 | verifySession cache() ile token iptali aynı istek içinde gecikmeli | Orta | İç |
| G-06 | Arama parametresi uzunluk sınırı yok | Düşük | İç |
| G-07 | getOptionalSession geçersiz token'ı temizlemiyor | Düşük | İç |
| G-08 | Sayfa boyutları iki log sayfasında farklı sabit kodlanmış | Düşük | İç |

**Kritik sorun sayısı: 1**

---

---

### ALAN 6 — Çapraz Kontrol

**Kapsam:** Alan 1–5'teki tüm sınır bulgularının birleştirilmesi; sistemler arası tutarsızlıklar, veri bütünlüğü sorunları, rol geçişlerinde beklenmedik davranışlar

**Durum:** Tamamlandı — 2026-08-28

---

Bu bölüm her alanın "Sınır" etiketli bulgularını tematik olarak gruplar ve sistemi boydan boya kesen yapısal sorunları ortaya koyar.

---

#### Ç-01 · KRİTİK · `paidAmount` / `collectedAmount` tutarsızlık zinciri — Finans ↔ Araç İşleri ↔ Cari Ekstre

**İlgili bulgular:** F-01, F-02, A-02, A-03, A-06, F-04

Bu sistem genelinin en geniş kapsamlı kritik sorunudur. Şu üç bağımsız hata bir arada var olmaktadır:

1. **F-01:** `collectedAmount` kısmi ödemede birikmez, üzerine yazılır.
2. **A-02:** `parcaEkle` fiyatlandırma aşamasında çalışır, stok düşer ama `paidAmount` güncellenmez.
3. **A-03:** Araç detay sayfasındaki `toplamFiyat` hesabı (`price + labor + parcaSatisi`) ile `fiyatlandirmaOnayla`'nın ürettiği `paidAmount` (`labor + parcaSatisi`) farklı model kullanır.

**Zincirleme etki:** Üç hata aynı anda gerçekleştiğinde (örn. fiyatlandırma aşamasında parça ekleme + kısmi ödeme yapma) `collectedAmount`, `paidAmount` ve gerçek tutar birbirinden bağımsız üç farklı sayıya dönüşür. Cari Ekstre'deki `netKar` bunların hatalı toplamından hesaplanır; yönetici doğru rakamı hiçbir sayfada göremez.

**Etkilenen sayfalar:** Araç detayı → Ödeme paneli → Tamamlanan Araçlar → Cari Ekstre → Ana Sayfa metrikleri (5 sayfa, uçtan uca).

---

#### Ç-02 · KRİTİK · Stok sayısı güvenilirlik sorunu — Stok ↔ Araç İşleri ↔ Finans

**İlgili bulgular:** S-01, S-02, A-02, A-06, S-06

Stok miktarı dört ayrı noktada yanlış değişebilir:

| Senaryo | Etki |
|---|---|
| S-01: `stokGuncelle` doğrudan yazar, race condition | Fiyatlandırma arasında eklenen parça sayılmaz |
| S-02: `existingStockId` ile alımda `name/partNo` üzerine yazılır | Stok satırı kimliği bozulur |
| A-02: Fiyatlandırma aşamasında `parcaEkle` stok düşürür | `paidAmount` güncellenmez → müşteri eksik öder |
| A-06: `parcaSil` her aşamada çalışır | Stok iade edilir ama `paidAmount` değişmez → müşteri fazla öder |

**Zincirleme etki:** Stok sayısı güvenilmez olduğunda Uyarı rozeti yanlış eşikte ateşlenir; Stok Değeri metriği hatalı; Cari Ekstre stok alım maliyeti hesabı bozulur.

---

#### Ç-03 · KRİTİK · Tedarikçi borç hesabı çöküşü — Kayıt ↔ Stok ↔ Finans

**İlgili bulgular:** K-01, S-06, K-07

Tedarikçi borç modeli üç ayrı kaynaktan (StockPurchase, stok dışı Part, SupplierPayment) anlık olarak hesaplanıyor ve denormalize `supplier` metin kopyası barındırıyor. Bu modelde:

- `stokSil` → `Part.stockItemId = null` → aynı parça `stokDisiBorc`'a girer + `StockPurchase`'ta zaten vardı → **çift borç**
- `tedarikciSil` → `Part.supplierId = SetNull` + `SupplierPayment` cascade silinir → ödeme geçmişi ve borç birlikte yok olur → **borç kaybı**
- `tedarikciGuncelle` → `StockItem.supplier` metin alanı güncellenmez → stok listesinde **eski tedarikçi adı** kalır

**Zincirleme etki:** Tedarikçiler sayfasındaki Net Borç rakamı stok veya tedarikçi silme sonrasında güvenilmez olur. Cari Ekstre'deki gider hesabı da bu borç rakamlarına dolaylı bağlıdır.

---

#### Ç-04 · KRİTİK · Usta rol yetkisi delikleri — Güvenlik ↔ Araç İşleri ↔ Stok

**İlgili bulgular:** A-01, A-02, A-05, A-06, F-03

Usta (MECHANIC) rolünün UI koruması ile action koruması birbirinden ayrışıyor:

| Action | UI koruması | Action koruması | Risk |
|---|---|---|---|
| `aracSil` | `!fiyatlandirildiMi` ile gizle | Yok | PricedAt sonrası silme |
| `parcaEkle` | `!asamaOdeme && !asamaTamamlandi` | Yok | Fiyatlandırmada stok düşürme |
| `parcaSil` | `!asamaFiyatlandirma` | Yok | Her aşamada stok iadesi |
| `aracVeYetkiKontrol` | — | `businessId` DB'de yok | IDOR |
| Stok bilgileri | `select` yok | — | buyPrice/supplierId sızıntısı |

**Zincirleme etki:** Usta UI dışına çıkarak fiyatlandırılmış araçlarda finansal kayıt bütünlüğünü bozabilir; farklı işletme araçlarını okuyabilir (IDOR); stok miktarlarını değiştirebilir.

---

#### Ç-05 · KRİTİK · Cari Ekstre dönem filtresi — Finans ↔ Tüm Alanlar

**İlgili bulgular:** F-02, F-06, A-08

Cari Ekstre (ciro sayfası) üç ayrı hesaplama hatasına sahip:

1. **F-02:** Fatura gideri tüm zamanlara göre hesaplanıyor; dönem filtresi uygulanmıyor.
2. **F-06:** Tamamlanan araçlarda `iscilik={0}` ve `brutKar={0}` sabit — araç kârı sıfır gösteriliyor.
3. **A-08:** `TamamlananAraclar` sorgusunda `buyPrice`/`discount` getirilmiyor — kâr hesabı için gerekli veriler eksik.

**Zincirleme etki:** Dönem seçimi değiştikçe Net Kâr rakamı hem gider hem gelir tarafından bağımsız hatalar içeriyor — yönetici hiçbir dönem için doğru kâr/zarar göremez.

---

#### Ç-06 · KRİTİK · ActivityLog kör noktaları — Güvenlik ↔ Finans ↔ Kayıt

**İlgili bulgular:** F-07, G-01, G-02, G-03, G-04

Sistemin denetim izi beş ayrı kritik noktada kör:

| İşlem | Log durumu |
|---|---|
| Fatura ekleme / silme | Yok |
| Tedarikçi borç ödeme | Var (K) ama fatura yok |
| Bilinmeyen email brute-force | Yok |
| Kullanıcı kendi şifresini değiştirme | Yok |
| Stok silme → Part SetNull etkisi | Yok |

**Zincirleme etki:** İşlem Geçmişi sayfası finansal açıdan kritik olayları göstermiyor; Güvenlik Logları sayfası saldırıların yarısını görmüyor. Olay sonrası adli inceleme (forensics) için yeterli iz yok.

---

#### Ç-07 · Orta · Denormalize `supplier` metin alanı — Kayıt ↔ Stok ↔ Finans

**İlgili bulgular:** K-07, S-03

`StockItem.supplier` ve `StockPurchase.supplier` alanları, `Supplier.name`'in denormalize kopyalarıdır. İki action bu kopyayı farklı şekilde güncelliyor:

- `stokEkle` mevcut satır güncellenirken `supplier`/`supplierId` yazmıyor (S-03)
- `tedarikciGuncelle` adı değiştirince metin kopyalarını güncellemiyor (K-07)
- `stokAlimiKaydet` ise `supplierId` güncelliyor (tutarlı)

**Zincirleme etki:** Stok listesi, Tedarikçi detayı ve Cari Ekstre'de aynı tedarikçi farklı isimlerle görünebilir.

---

#### Ç-08 · Orta · `araciBeklemeyeAl` geri alma eksiklikleri — Araç İşleri ↔ Finans ↔ Stok

**İlgili bulgular:** F-04, A-04

Araç geri alındığında (`araciBeklemeyeAl`) sıfırlanması gereken alanlar sıfırlanmıyor:
- `discount` ve `collectedAmount` eski değerlerde kalıyor (F-04)
- `aracBitir` idempotent değil; tekrar çağrılırsa `finishedAt` güncellenip `pricedAt` ile çakışabilir (A-04)

**Zincirleme etki:** Tekrar fiyatlandırmaya açılan araçta ödeme paneli eski iskonto/tahsilat değerleriyle açılır; tam ödeme kontrolü yanlış tetiklenebilir.

---

#### Özet — Çapraz Sınır Bulguları

| # | Bulgu | Önem | Alanlar |
|---|---|---|---|
| Ç-01 | paidAmount/collectedAmount tutarsızlık zinciri | Kritik | Alan 1 ↔ 3 ↔ Cari Ekstre |
| Ç-02 | Stok sayısı güvenilirlik sorunu | Kritik | Alan 2 ↔ 3 ↔ 1 |
| Ç-03 | Tedarikçi borç hesabı çöküşü | Kritik | Alan 4 ↔ 2 ↔ 1 |
| Ç-04 | Usta rol yetkisi delikleri | Kritik | Alan 5 ↔ 3 ↔ 2 |
| Ç-05 | Cari Ekstre dönem filtresi | Kritik | Alan 1 ↔ Tüm |
| Ç-06 | ActivityLog kör noktaları | Kritik | Alan 5 ↔ 1 ↔ 4 |
| Ç-07 | Denormalize supplier metin alanı | Orta | Alan 4 ↔ 2 ↔ 1 |
| Ç-08 | araciBeklemeyeAl geri alma eksiklikleri | Orta | Alan 3 ↔ 1 |

**Çapraz kritik sorun sayısı: 6**

---

### Genel Denetim Özeti

| Alan | Kritik | Orta | Düşük | Toplam |
|---|---|---|---|---|
| Alan 1 — Finans | 4 | 2 | 2 | 8 |
| Alan 2 — Stok | 2 | 3 | 2 | 7 |
| Alan 3 — Araç İşleri | 3 | 3 | 2 | 8 |
| Alan 4 — Kayıt | 1 | 3 | 3 | 7 |
| Alan 5 — Güvenlik | 1 | 4 | 3 | 8 |
| Alan 6 — Çapraz | 6 | 2 | 0 | 8 |
| **Genel Toplam** | **17** | **17** | **12** | **46** |

> **Not:** Çapraz bulgular (Ç-01..Ç-06) büyük ölçüde Alan 1–5'teki bulguların birleşimidir; tekil bulgu sayısına eklenmez. Düzeltme önceliği: Ç-01 (ödeme zinciri) → Ç-04 (yetki delikleri) → Ç-06 (log kör noktaları) → Ç-02 (stok) → Ç-03 (tedarikçi borç) → Ç-05 (Cari Ekstre).

---

---

*Bu dosya elle güncellenir. Her alan denetimi başlarken "Devam Ediyor", bitince "Tamamlandı" yapılır ve kritik sorun sayısı girilir.*