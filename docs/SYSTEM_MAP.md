# OtoPanel — Sistem Veri Akışı Haritası

> Bu belge, ARCHITECTURE.md'den türetilmiş olup sayfa koduna bakılmaksızın
> yalnızca şema ve mimari belgelerinden çıkarılmıştır.
> Kod denetimi sırasında bulunan sapmaları buraya not edin.

---

## Zincir 1 — Stok Alımı → Stok Listesi → Stok Dışı Parçalar → Uyarılar

### 1.1 Stok Alımı (`/panel/stok-alim`)

**Kaynak:** Yönetici giriş formu (`stok-alim-form.tsx`)

**Action:** `stokAlimiKaydet()` — `app/actions/stok.ts`

**Hesaplama mantığı:**
1. Formdan gelen `(name, partNo, supplierId, businessId)` dörtlüsüne göre `StockItem` tablosunda eşleşen satır aranır (`findFirst`).
   - Bulunursa → `quantity: { increment: n }`, `buyPrice` ve `sellPrice` güncellenir.
   - Bulunmazsa → yeni `StockItem` satırı oluşturulur.
2. Her iki durumda da ayrıca bir `StockPurchase` kaydı oluşturulur (tarihsel iz; mevcut `buyPrice`, `sellPrice`, `quantity` anlık olarak yazılır).
3. `ActivityLog`'a `STOK_ALIM_KAYDEDILDI` eylemi yazılır.

**Tüketici:** `StockItem.quantity` artmış olur → Stok Listesi ve Uyarı hesapları etkilenir.

---

### 1.2 Stok Listesi (`/panel/stok`)

**Kaynak:** `prisma.stockItem.findMany({ where: { businessId } })`

**Filtre:** Yalnızca oturumdaki `businessId`'ye ait kayıtlar (IDOR koruması).

**Yetki:** `verifyAdmin()` — MECHANIC erişemez.

**Gösterilen veriler:**
- Her stok satırı: `name`, `brand`, `partNo`, `quantity`, `buyPrice`, `sellPrice`, `supplier`.
- Sayfa özeti: toplam stok değeri (`Σ quantity × buyPrice`), toplam kalem adedi.

**Tüketici:**
- Stok Dışı Parçalar: `quantity = 0` olan satırlar.
- Uyarılar: `quantity <= 2` olan satırlar.
- Parça Ekleme Formu: usta veya yönetici araç parçası eklerken bu listeden dropdown arar.

---

### 1.3 Stok Dışı Parçalar

**Kaynak:** `StockItem` tablosu, `quantity = 0` filtresi.

**Hesaplama mantığı:** Parça silindiğinde stok iadesi yapılır (`parcaSil` → `stockItem.update({ quantity: { increment: part.quantity } })`). Parça eklendiğinde atomik düşüm yapılır (`updateMany` + `quantity: { gte: adet }` race-condition koruması). Eğer düşüm sonrası `quantity = 0` ise bu parça "stok dışı" duruma geçer.

**Tüketici:** Stok listesi sayfasında görünür; doğrudan ayrı bir sayfa yoktur, Uyarılar eşiğinin altında kalır.

---

### 1.4 Uyarılar (`/panel/uyarilar`)

**Kaynak:** `prisma.stockItem.findMany({ where: { businessId, quantity: { lte: 2 } } })`

**Eşik:** `quantity <= 2` (sabit, kod içi sabit — konfigüre edilemiyor).

**Yetki:** `verifyAdmin()`.

**Sidebar rozeti:** `app/panel/layout.tsx` her render'da bu sorguyu çalıştırır ve düşük stok sayısını `PanelShell`'e iletir; yönetici menüsünde "Uyarılar" yanında rozet olarak gösterilir.

**Tüketici:** Yalnızca görüntüleme; doğrudan aksiyon tetiklemez, yöneticiyi yönlendirir.

---

## Zincir 2 — Araç Ekle → Araçlar → Tamamlanan Araçlar → Cari Ekstre

### 2.1 Araç Ekle (`/panel/araclar/yeni`)

**Kaynak:** `arac-ekle-form.tsx`

**Action:** `aracEkle()` — `app/actions/araclar.ts`

**Hesaplama mantığı:**
- ADMIN: formda usta seçici bulunur; seçilen ustanın `id`'si `createdById` olarak yazılır.
- MECHANIC: `createdById = session.userId` (sunucu tarafında zorlanır; formdan gelen değer yok sayılır).
- Fiyat/işçilik alanları MECHANIC için yok sayılır.
- `status = OPEN`, `finishedAt = null`, `pricedAt = null`, `paidAt = null` ile başlar.
- `ActivityLog`'a `ARAC_EKLENDI` yazılır.

**Tüketici:** `Vehicle` kaydı oluşur → Araçlar listesinde "Beklemede" sekmesine düşer.

---

### 2.2 Araçlar (`/panel/araclar`) — 3 Sekme

**Kaynak:** `prisma.vehicle.findMany({ where: { businessId } })` — tüm araçlar çekilir, sekme mantığı client tarafında uygulanır.

**Yetki:** `verifyAdmin()` — yalnızca yönetici.

**Sekme ayrım mantığı (tarih alanlarına göre):**

| Sekme | Koşul |
|---|---|
| Beklemede | `finishedAt = null` |
| Fiyatlandırma | `finishedAt != null` ve `pricedAt = null` |
| Ödeme | `pricedAt != null` ve `paidAt = null` |

**Not:** `VehicleStatus` enum'u bilgi amaçlıdır; kritik iş mantığı `finishedAt / pricedAt / paidAt` tarih alanlarına göre çalışır.

**Araç yaşam döngüsü içi hesaplamalar:**

| Aşama | Action | Hesaplama |
|---|---|---|
| Usta "Bitti" | `aracBitir()` | `finishedAt = now()`, `status = READY` |
| Fiyatlandırma onayı | `fiyatlandirmaOnayla()` | `paidAmount = labor + Σ(part.sellPrice × quantity − part.discount)`, `pricedAt = now()` |
| Ödeme | `odemeKaydet()` | `collectedAmount += yeni_odeme`; eğer `collectedAmount >= (paidAmount − discount)` → `paidAt = now()`, `status = CLOSED` |

**Geri alma aksiyonları:**
- `araciBeklemeyeAl()`: `pricedAt`, `paidAmount`, `labor` → null; sekme "Beklemede"ye döner.
- `araciOdemeyeGeriAl()`: `paidAt`, `collectedAmount` → null; sekme "Ödeme"ye döner.

---

### 2.3 Tamamlanan Araçlar (`/panel/tamamlanan-araclar`)

**Kaynak:** `prisma.vehicle.findMany({ where: { businessId, paidAt: { not: null } } })`

**Yetki:** `verifyAdmin()`.

**Gösterilen veriler:** Plaka, müşteri adı, marka/model, `paidAt` tarihi, `paidAmount`, `discount`, `collectedAmount`.

**Hesaplama:** Net tutar = `paidAmount − discount`; bu değer Cari Ekstre'ye gelir aktarımının kaynağıdır.

**Tüketici:** Cari Ekstre / ciro dashboard.

---

### 2.4 Cari Ekstre / Ciro Dashboard (`/panel/ciro`)

**Yetki:** `verifyAdmin()`.

**Kaynak — Gelir tarafı:**
- `prisma.vehicle.findMany({ where: { businessId, paidAt: { not: null } } })`
- Her araç için: `collectedAmount` (fiilen tahsil edilen).

**Kaynak — Gider tarafı:**
- `prisma.invoice.findMany({ where: { businessId } })` + `InvoiceItem[]`
- Gider faturaları `faturaEkle()` / `faturaSil()` ile yönetilir (ADMIN only).

**Hesaplama mantığı:**
```
Toplam Gelir  = Σ vehicle.collectedAmount  (paidAt != null olanlar)
Toplam Gider  = Σ invoice.items[].tutar
Net Ciro      = Toplam Gelir − Toplam Gider
```

**Dönem filtresi:** Dashboard'da tarih aralığı filtresi uygulanabilir (ciro-dashboard.tsx).

**Ana Sayfa metrikleri ile ilişki:** `yonetici-ana-sayfa.tsx` özet istatistikleri aynı `Vehicle` ve `Invoice` tablolarından türetir (bkz. Zincir 4).

---

## Zincir 3 — Ödeme Kayıtları → Cari Ekstre / Ana Sayfa Metrikleri

### 3.1 Ödeme Kaydı

**Action:** `odemeKaydet()` — `app/actions/araclar.ts`

**Yazılan alanlar:**
- `Vehicle.discount` (toplam iskonto)
- `Vehicle.collectedAmount` (kümülatif tahsilat)
- `Vehicle.paidAt` (tam ödemede set edilir)
- `Vehicle.status → CLOSED` (tam ödemede)

**Kısmi ödeme mantığı:** `collectedAmount < (paidAmount − discount)` ise `paidAt` set edilmez; araç "Ödeme" sekmesinde kalır, ek ödeme alınabilir.

**ActivityLog:** `ARAC_ODEME_ALINDI` kaydedilir.

### 3.2 Cari Ekstre'ye Yansıma

- Yalnızca `paidAt != null` olan araçlar gelir olarak sayılır.
- `collectedAmount`: fiilen tahsil edilen tutar (kısmi ödemelerin toplamı).
- `paidAmount − discount`: beklenen net tutar; `collectedAmount` bu değere ulaşınca araç kapanır.

### 3.3 Ana Sayfa Metrikleri (`yonetici-ana-sayfa.tsx`)

**Kaynak:** Aynı `Vehicle` ve `Invoice` tabloları.

**Gösterilen metrikler (tahmini — kod incelenmeden):**
- Aktif araç sayısı (`paidAt = null`)
- Tamamlanan araç sayısı (`paidAt != null`)
- Toplam tahsilat / Net ciro
- Düşük stok uyarı sayısı (layout'tan prop olarak gelir)

---

## Zincir 4 — Tedarikçi Kaydı → Kullanıldığı Tüm Yerler

### 4.1 Tedarikçi Oluşturma (`/panel/tedarikciler`)

**Action:** `tedarikciEkle()` — `app/actions/tedarikciler.ts`

**Yetki:** `verifyAdmin()`.

**Yazılan model:** `Supplier { id, name, phone, email, address, note, businessId }`

### 4.2 Kullanım Noktaları

| Kullanım | Model | Alan | Açıklama |
|---|---|---|---|
| Stok kalemi | `StockItem` | `supplierId` (FK) + `supplier` (düz metin) | Unique constraint'in parçası; aynı tedarikçiden gelen aynı ürün tek satır olur |
| Stok alımı | `StockPurchase` | `supplierId` (FK) | Hangi tedarikçiden alındığının tarihsel izi |
| Araç parçası | `Part` | `supplierId` (FK) | Parça eklenirken tedarikçi seçilebilir |
| Stok alım formu | UI | Dropdown | Mevcut tedarikçiler listelenir |
| Parça ekleme formu | UI | Dropdown | Araça parça eklenirken tedarikçi seçilebilir |

### 4.3 Silme Kısıtı

`tedarikciSil()` sonrası ilişkili `StockItem.supplierId` ve `Part.supplierId` alanlarının davranışı şemada `SetNull` mu `Restrict` mi olduğu kod incelemesiyle doğrulanmalıdır. (Denetim notu)

---

## Zincir 5 — Rol Bazlı Erişim Filtreleri

### 5.1 Kimlik Doğrulama Katmanı

| Fonksiyon | Nerede | Davranış |
|---|---|---|
| `verifySession()` | `lib/dal.ts` | Cookie → JWT → DB `tokenVersion` kontrolü; başarısızsa `/giris`'e redirect |
| `verifyAdmin()` | `lib/dal.ts` | `verifySession()` + rol ADMIN değilse `/panel`'e redirect |
| `getOptionalSession()` | `lib/dal.ts` | Redirect yapmaz; null döner (upload API kullanır) |

### 5.2 Sayfa / Action Düzeyinde Filtreler

| Kaynak | Filtre | ADMIN | MECHANIC |
|---|---|---|---|
| `/panel/araclar` | `verifyAdmin()` | Tüm araçlar | Erişim yok |
| `/panel/araclarim` | `verifySession()` + `createdById = userId` | — | Yalnızca kendi araçları |
| Araç detay `[id]` | `createdById` filtresi | Tüm araçlar | Sadece kendi aracı; başkasının ID'si → `notFound()` |
| Stok yazma (ekle/güncelle/sil) | `verifyAdmin()` | Evet | Hayır |
| Stok okuma (dropdown) | `verifySession()` | Evet | Evet (parça eklerken) |
| Usta yönetimi | `verifyAdmin()` | Evet | Hayır |
| Tedarikçi yönetimi | `verifyAdmin()` | Evet | Hayır |
| Gider faturaları | `verifyAdmin()` | Evet | Hayır |
| Cari Ekstre | `verifyAdmin()` | Evet | Hayır |
| Tamamlanan Araçlar | `verifyAdmin()` | Evet | Hayır |
| İşlem Geçmişi / Güvenlik Logları | `verifyAdmin()` | Evet | Hayır |
| Şifre Değiştir | `verifySession()` | Evet | Evet |
| Araç durumu değiştirme | Server action içi rol kontrolü | Tüm durum geçişleri | Yalnızca "Bitti" (`READY`) |
| Fiyat/işçilik alanları | Server action içi rol kontrolü | Evet | Sunucu yok sayar |
| `businessId` kapsamı | Tüm DB sorgularında | Kendi işletmesi | Kendi işletmesi |

### 5.3 Özel Güvenlik Mekanizmaları

- **IDOR koruması:** Her DB sorgusunda `where: { businessId: session.businessId }` koşulu bulunur; farklı işletmenin verisi dönemez.
- **tokenVersion:** Şifre değişiminde DB'deki `tokenVersion` artar; eski JWT'ler sonraki istekte geçersiz sayılır.
- **Formdan gelen veri yok sayma:** MECHANIC araç eklerken fiyat/işçilik/durum alanları sunucu tarafında silinir; form manipülasyonu etkisiz.
- **Brute-force kilidi:** `ip:email` anahtarıyla 5 başarısız giriş → 15 dk kilit; DB tabanlı (restart'ta sıfırlanmaz).

---

## Zincir 6 — ActivityLog Akışı

**Kaynak:** Her kritik action içinde `logKaydet()` veya `guvenlikLogKaydet()` çağrısı (`lib/activity-log.ts`).

**Yazılan model:** `ActivityLog { action, entity, entityId, entityName, detail, businessId, userId, userName, createdAt }`

| Log tipi | entity değeri | Örnek action'lar | Görüntülendiği yer |
|---|---|---|---|
| Normal işlem | `Vehicle`, `Part`, `StockItem`, `Supplier`, `User` | `ARAC_EKLENDI`, `STOK_ALIM_KAYDEDILDI`, `PARCA_SILINDI` | `/panel/gecmis` |
| Güvenlik | `Security` | `GIRIS_BASARISIZ`, `GIRIS_KILITLI`, `YETKI_REDDI`, `UPLOAD_REDDI` | `/panel/guvenlik-loglari` |

**Hata yönetimi:** `logKaydet()` başarısız olursa ana işlem engellenmez (try/catch ile sessizce yutulur). Bu, log kaybı riskini doğurur — denetim notu.

---

*Son güncelleme: ARCHITECTURE.md ve şema dokümanından türetildi — sayfa kodu incelenmedi.*
*Kod denetimi sonrası bulunan sapmalar bu dosyaya not olarak eklenmeli ve AUDIT_PROGRESS.md güncellenmelidir.*
