# OtoPanel — Proje Mimarisi

> **Stack:** Next.js 16.3 (App Router) · React 19 · TypeScript 5 · Prisma 7 · PostgreSQL · Tailwind CSS 4 · `jose` (JWT) · `bcryptjs` · Zod 4

---

## 1. Klasör Yapısı

```
arabasistemi/
├── app/
│   ├── actions/                  # Server Actions (tüm iş mantığı burada)
│   │   ├── auth.ts               # girisYap, cikisYap, sifreDegistir
│   │   ├── araclar.ts            # Araç CRUD + parça CRUD + ödeme + fiyatlandırma
│   │   ├── stok.ts               # Stok ekle/güncelle/sil, stok alımı kaydet
│   │   ├── ustalar.ts            # Usta ekle/güncelle/sil (ADMIN only)
│   │   ├── tedarikciler.ts       # Tedarikçi ekle/güncelle/sil (ADMIN only)
│   │   └── fatura.ts             # Gider faturası ekle/sil (ADMIN only)
│   ├── api/
│   │   ├── upload/route.ts       # POST /api/upload — parça fotoğrafı yükleme
│   │   └── uploads/parcalar/[dosyaAdi]/route.ts  # GET — fotoğraf servis etme
│   ├── giris/
│   │   ├── page.tsx              # Giriş sayfası (public)
│   │   └── giris-form.tsx        # Giriş formu (client)
│   ├── panel/
│   │   ├── layout.tsx            # Oturum doğrulama + düşük stok sayısı
│   │   ├── panel-shell.tsx       # Sidebar + topbar (client, tema yönetimi)
│   │   ├── page.tsx              # /panel — role göre yönlendirme hub'ı
│   │   ├── yonetici-ana-sayfa.tsx
│   │   ├── usta-ana-sayfa.tsx
│   │   ├── araclar/
│   │   │   ├── page.tsx          # Tüm araçlar — 3 sekmeli liste (ADMIN only)
│   │   │   ├── araclar-sekmeler.tsx
│   │   │   ├── yeni/
│   │   │   │   ├── page.tsx
│   │   │   │   └── arac-ekle-form.tsx
│   │   │   └── [id]/
│   │   │       ├── page.tsx                    # Araç detay — role göre farklı UI
│   │   │       ├── admin-arac-detay-istemci.tsx
│   │   │       ├── admin-fiyatlandirma-panel.tsx
│   │   │       ├── admin-odeme-panel.tsx
│   │   │       ├── arac-detay-form.tsx         # Parça listesi bileşeni
│   │   │       ├── parca-ekle-form.tsx
│   │   │       └── usta-arac-detay.tsx
│   │   ├── stok/
│   │   │   ├── page.tsx          # Stok listesi (ADMIN only)
│   │   │   ├── stok-form.tsx
│   │   │   └── [id]/
│   │   │       ├── page.tsx
│   │   │       └── stok-guncelle-form.tsx
│   │   ├── stok-alim/
│   │   │   ├── page.tsx          # Stok alım kaydı (ADMIN only)
│   │   │   └── stok-alim-form.tsx
│   │   ├── ustalar/
│   │   │   ├── page.tsx          # Usta listesi (ADMIN only)
│   │   │   ├── usta-ekle-formu.tsx
│   │   │   └── [id]/
│   │   │       ├── page.tsx
│   │   │       └── usta-guncelle-form.tsx
│   │   ├── tedarikciler/
│   │   │   ├── page.tsx          # Tedarikçi listesi (ADMIN only)
│   │   │   ├── tedarikci-ekle-form.tsx
│   │   │   └── [id]/
│   │   │       ├── page.tsx
│   │   │       └── tedarikci-duzenle-form.tsx
│   │   ├── tamamlanan-araclar/
│   │   │   ├── page.tsx          # Kapatılmış araçlar (ADMIN only)
│   │   │   └── tamamlanan-kart.tsx
│   │   ├── ciro/
│   │   │   ├── page.tsx          # Cari ekstre / ciro dashboard (ADMIN only)
│   │   │   └── ciro-dashboard.tsx
│   │   ├── faturalar/
│   │   │   ├── page.tsx          # Gider faturaları listesi (ADMIN only)
│   │   │   └── fatura-listesi.tsx
│   │   ├── gecmis/page.tsx       # İşlem geçmişi — ActivityLog (ADMIN only)
│   │   ├── guvenlik-loglari/page.tsx  # Güvenlik olayları (ADMIN only)
│   │   ├── uyarilar/page.tsx     # Düşük stok uyarıları (ADMIN only)
│   │   ├── sifre/
│   │   │   ├── page.tsx          # Şifre değiştir (her rol)
│   │   │   └── sifre-form.tsx
│   │   └── araclarim/page.tsx    # Ustanın kendi araçları
│   ├── generated/prisma/         # Prisma Client (otomatik üretilen)
│   ├── layout.tsx                # Root layout
│   └── page.tsx                  # / → /giris yönlendirmesi
├── lib/
│   ├── session.ts                # JWT şifreleme/çözme, cookie yönetimi
│   ├── dal.ts                    # verifySession, verifyAdmin, getOptionalSession
│   ├── login-rate-limit.ts       # Brute-force koruma (Postgres tabanlı)
│   ├── activity-log.ts           # logKaydet, guvenlikLogKaydet, log etiketleri
│   ├── arac-durum.ts             # VehicleStatus sabitleri ve Türkçe etiketleri
│   ├── parca-yukleme.ts          # Upload güvenlik yardımcıları (path traversal koruması)
│   ├── plaka-format.ts           # formatPlaka, normalizePlaka
│   ├── tarih.ts                  # Türkçe tarih/saat formatlayıcı
│   ├── validations.ts            # Zod şifre/giriş şemaları
│   ├── istemci-ip.ts             # IP tespiti (TRUST_PROXY destekli)
│   └── prisma.ts                 # Prisma Client singleton
├── prisma/
│   ├── schema.prisma
│   ├── seed.ts
│   └── migrations/
├── public/
├── storage/parcalar/             # Yüklenen parça fotoğrafları (disk)
├── rda-backend-security/         # Güvenlik analiz ve fix notları (markdown)
└── prisma.config.ts
```

---

## 2. Prisma Şeması — Modeller, Alanlar ve İlişkiler

### Enum'lar

```
UserRole:      ADMIN | MECHANIC
VehicleStatus: OPEN | WAITING_PARTS | IN_REPAIR | READY | CLOSED
```

### Business
İzolasyon birimi. Her kullanıcı, araç, stok ve log bir işletmeye aittir.

| Alan | Tip | Açıklama |
|---|---|---|
| id | String (cuid) | PK |
| name | String | İşletme adı |
| createdAt | DateTime | |

İlişkiler: `users[]`, `vehicles[]`, `stockItems[]`, `stockPurchases[]`, `suppliers[]`, `activityLogs[]`, `partUploads[]`, `invoices[]`

### User
| Alan | Tip | Açıklama |
|---|---|---|
| id | String (cuid) | PK |
| name | String | Görünen ad |
| email | String @unique | Giriş kullanıcı adı |
| password | String | bcrypt hash (cost 10) |
| role | UserRole | ADMIN veya MECHANIC |
| businessId | String | FK → Business |
| tokenVersion | Int | JWT geçersizleştirme sayacı |

İlişkiler: `business`, `vehicles[]` (oluşturulan araçlar)

### Vehicle
| Alan | Tip | Açıklama |
|---|---|---|
| id | String (cuid) | PK |
| plate | String | Plaka (büyük harf) |
| brand, model | String | |
| customerName | String | Müşteri adı |
| mileage | Int | Kilometre |
| status | VehicleStatus | Araç durumu |
| price | Decimal? | Parça fiyatı (serbest alan) |
| labor | Decimal? | İşçilik ücreti |
| finishedAt | DateTime? | Usta "Bitti" tuşuna bastığında |
| pricedAt | DateTime? | Yönetici fiyatlandırmayı onayladığında |
| paidAt | DateTime? | Tam ödeme tamamlandığında |
| paidAmount | Decimal? | Fiyatlandırma sonrası alınacak toplam |
| discount | Decimal? | İskonto tutarı |
| collectedAmount | Decimal? | Müşteriden şimdiye kadar alınan |
| createdById | String | FK → User (usta) |
| businessId | String | FK → Business |

İlişkiler: `createdBy`, `business`, `parts[]`

### Part
Her araçta kullanılan parça kaydı.

| Alan | Tip | Açıklama |
|---|---|---|
| id | String (cuid) | PK |
| name | String (max 100) | Parça adı |
| number | String? | Parça numarası |
| brand | String? | Marka |
| partType | String? | Parça türü |
| supplierId | String? | FK → Supplier |
| quantity | Int | Adet (default 1) |
| buyPrice | Decimal? | Alış fiyatı |
| sellPrice | Decimal? | Satış fiyatı |
| discount | Decimal? | Parça bazlı iskonto |
| photoUrl | String? | `/api/uploads/parcalar/...` |
| vehicleId | String | FK → Vehicle (Cascade delete) |
| stockItemId | String? | FK → StockItem (SetNull) — stoktan düşüldüyse dolu |

### StockItem
Benzersiz kısıtı: `@@unique([businessId, name, partNo, supplierId])` — aynı işletmede aynı ad+partNo+tedarikçi kombinasyonu tek satır.

| Alan | Tip | Açıklama |
|---|---|---|
| id | String (cuid) | PK |
| name | String | Ürün adı |
| brand | String? | |
| partNo | String? | Parça numarası |
| buyPrice | Decimal | Alış fiyatı |
| sellPrice | Decimal | Satış fiyatı |
| quantity | Int | Mevcut stok adedi |
| supplier | String? | Tedarikçi adı (düz metin) |
| supplierId | String? | FK → Supplier |
| note | String? | |
| businessId | String | FK → Business |

İlişkiler: `business`, `supplierRel?`, `parts[]`, `purchases[]`

### StockPurchase
Her stok alımının tarihsel kaydı.

| Alan | Tip | Açıklama |
|---|---|---|
| stockItemId | String? | FK → StockItem |
| supplierId | String? | FK → Supplier |
| name, brand | String | Alım anındaki ürün bilgisi |
| buyPrice, sellPrice | Decimal | Alım anındaki fiyatlar |
| quantity | Int | Alınan adet |
| invoiceNo | String? | Fatura/fiş numarası |
| purchasedAt | DateTime | Alım tarihi |
| businessId | String | FK → Business |

### Supplier
Tedarikçi firması. Hem StockItem hem Part hem StockPurchase ile ilişkili.

| Alan | Tip |
|---|---|
| id | String (cuid) |
| name | String |
| phone, email, address, note | String? |
| businessId | String |

### ActivityLog
Her işlem için denetim izi.

| Alan | Tip | Açıklama |
|---|---|---|
| action | String | Sabit eylem kodu (örn. `ARAC_EKLENDI`) |
| entity | String | `Vehicle`, `Part`, `StockItem`, `Security` vb. |
| entityId, entityName | String? | İlgili kayıt |
| detail | String? | Serbest metin açıklama |
| businessId | String | FK → Business |
| userId, userName | String? | Kim yaptı |

### PartUpload
Yüklenen fotoğrafların businessId kapsamı için tutulur (GET güvenliği).

| Alan | Tip |
|---|---|
| fileName | String @unique |
| businessId | String |
| uploadedBy | String? |

### Invoice / InvoiceItem
Gider faturası başlığı ve kalemleri. Ciro dashboardında gelir-gider karşılaştırması için kullanılır.

### LoginRateLimit
Brute-force sayacı. Postgres'te tutulur — restart veya çoklu instance'da paylaşılır.

| Alan | Tip |
|---|---|
| anahtar | String @unique | `ip:email` |
| sayac | Int | Başarısız deneme sayısı |
| pencereBaslangic | DateTime | Sayaç penceresi başlangıcı |
| kilitBitis | DateTime? | Null ise kilitli değil |

---

## 3. Kullanıcı Rolleri ve Erişim Kontrolü

### ADMIN (Yönetici)

Sidebar menüsü:
- Genel: Ana Sayfa
- Araç İşleri: Araçlar, Araç Ekle, Tamamlanan Araçlar
- Stok: Stok Listesi, Stok Alımı, Uyarılar
- Finans: Cari Ekstre, Faturalar
- Kayıt: Ustalar, Tedarikçiler
- Güvenlik: İşlem Geçmişi, Güvenlik Logları, Şifre Değiştir

Yetki sınırları:
- Tüm işletmeye ait araçları görür (createdById filtresi yok)
- Araç durumunu değiştirebilir, fiyatlandırma yapabilir, ödeme kaydedebilir
- Parça satış fiyatı ve iskontoyu güncelleyebilir
- Usta ekleyebilir/güncelleyebilir/silebilir
- Stok ekleyebilir/güncelleyebilir/silebilir
- Tedarikçi yönetebilir
- Gider faturası ekleyebilir/silebilir
- CLOSED durumuna geçiş için ödeme tamamlanmış olmalı

### MECHANIC (Usta)

Sidebar menüsü:
- Araç İşleri: Araçlarım, Araç Ekle
- Hesap: Şifre Değiştir

Yetki sınırları:
- Yalnızca kendi (`createdById = session.userId`) araçlarını görür ve düzenleyebilir
- Araç eklerken fiyat/işçilik alanları yok sayılır (sunucu tarafında)
- Araç düzenleme: sadece plaka, marka, model, müşteri adı, kilometre
- Araç durumunu doğrudan değiştiremez; yalnızca "Bitti" butonu ile `READY` yapabilir
- Stok listesini okuyabilir (parça eklerken stok dropdown'u görür), stok yazma işlemi yapamaz
- Tedarikçi sayfalarına erişemez
- Finans, ustalar, loglar sayfalarına erişemez

Erişim reddi mekanizması: `verifyAdmin()` fonksiyonu MECHANIC gelirse `/panel`'e redirect eder. Araç detay sayfasında `createdById` filtresiyle MECHANIC yalnızca kendi aracını görebilir; başka araç ID'si girerse `notFound()` döner.

---

## 4. Araç Yaşam Döngüsü — Sayfa Akışı

Araç durumu, veritabanındaki tarih alanları (`finishedAt`, `pricedAt`, `paidAt`) ile belirlenir. `VehicleStatus` enum'u bilgi amaçlıdır; kritik iş mantığı tarih alanlarına göre çalışır.

```
[Araç Ekle] ──────────────────────────────────────────────────────────────┐
     │                                                                     │
     ▼                                                                     │
[BEKLEMEDE]                                                                │
 finishedAt = null                                                        │
 Usta araç üzerinde çalışır, parça ekler                                  │
 Yönetici panelinde "Beklemede" sekmesinde görünür                        │
     │                                                                     │
     │ Usta "Bitti" tuşuna basar → aracBitir()                            │
     │ finishedAt set edilir, status = READY                               │
     ▼                                                                     │
[FİYATLANDIRMA]                                                           │
 finishedAt != null, pricedAt = null                                      │
 Yönetici panelinde "Fiyatlandırma" sekmesinde görünür                    │
 Yönetici parça satış fiyatlarını düzenleyebilir                          │
 Yönetici işçilik girer → fiyatlandirmaOnayla()                           │
 paidAmount = işçilik + Σ(parça sellPrice × adet − iskonto)               │
 pricedAt set edilir                                                       │
     │                                                                     │
     │ Geri al: araciBeklemeyeAl() → pricedAt, paidAmount, labor sıfırla  │
     ▼                                                                     │
[ÖDEME]                                                                   │
 pricedAt != null, paidAt = null                                          │
 Yönetici panelinde "Ödeme" sekmesinde görünür                            │
 Yönetici iskonto + ödenen tutarı girer → odemeKaydet()                   │
 Kısmi ödeme desteklenir (collectedAmount < netTutar → paidAt set edilmez)│
 Tam ödeme: collectedAmount >= (paidAmount − discount) → status = CLOSED  │
 paidAt set edilir                                                         │
     │                                                                     │
     │ Geri al: araciOdemeyeGeriAl() → paidAt, collectedAmount sıfırla    │
     ▼                                                                     │
[TAMAMLANDI]                                                              │
 paidAt != null                                                           │
 Araç "Tamamlanan Araçlar" listesinde görünür                             │
 Usta listesinden gizlenir (gün sonu sonrası)                             │
```

Araç durum etiketleri (`lib/arac-durum.ts`):

| Enum | Türkçe Etiket |
|---|---|
| OPEN | Kayıt alındı |
| WAITING_PARTS | Parça bekliyor |
| IN_REPAIR | Tamirde |
| READY | Hazır |
| CLOSED | Teslim edildi |

---

## 5. Server Actions

Tüm Server Actions `"use server"` direktifi ile işaretlidir. Her action `verifySession()` veya `verifyAdmin()` ile oturum doğrular.

### `app/actions/auth.ts`

| Action | Açıklama |
|---|---|
| `girisYap(state, formData)` | Email + şifre doğrulama, rate-limit kontrolü, JWT oluşturma, `/panel`'e redirect |
| `cikisYap()` | Cookie silme, `/giris`'e redirect |
| `sifreDegistir(state, formData)` | Eski şifre doğrulama, yeni hash, tokenVersion artırma, session yenileme |

### `app/actions/araclar.ts`

| Action | Açıklama |
|---|---|
| `aracEkle` | Araç oluştur; ADMIN seçilen ustaya atar, MECHANIC kendine atar |
| `aracGuncelle` | MECHANIC: sadece temel alanlar; ADMIN: tüm alanlar + durum + usta |
| `aracDurumAyarla` | ADMIN only; CLOSED için ödeme kontrolü |
| `aracBitir` | Usta "Bitti" tuşu; `finishedAt` set, status = READY |
| `aracDurumDegistir` | Sıradaki duruma geç; CLOSED için ödeme ve ADMIN kontrolü |
| `fiyatlandirmaOnayla` | ADMIN; işçilik gir, paidAmount hesapla, pricedAt set |
| `odemeKaydet` | ADMIN; kısmi/tam ödeme; tam ödemede CLOSED + paidAt set |
| `parcaEkle` | Stoktan veya elle parça ekle; stoktan düşme transaksiyonlu |
| `parcaFiyatGuncelle` | ADMIN; stoktan gelen parçanın sellPrice değiştirilemez |
| `parcaSil` | Parça sil; stockItemId varsa stok iadesi yapılır |
| `aracSil` | Araç ve tüm parçalarını sil |
| `araciBeklemeyeAl` | Fiyatlandırma → Beklemede geri al |
| `araciOdemeyeGeriAl` | Ödeme → Fiyatlandırma geri al |
| `araciFiyatlandirmayaAl` | Ödeme aşamasında fiyatlandırmayı sıfırla |

### `app/actions/stok.ts`

| Action | Açıklama |
|---|---|
| `stokEkle` | Unique kombinasyona göre mevcut satırı günceller veya yeni oluşturur |
| `stokAlimiKaydet` | Stok artırır + `StockPurchase` kaydı oluşturur |
| `stokGuncelle` | Stok satırı güncelle |
| `stokSil` | Stok satırı sil |

### `app/actions/ustalar.ts`

| Action | Açıklama |
|---|---|
| `ustaEkle` | ADMIN; yeni MECHANIC kullanıcısı oluştur |
| `ustaGuncelle` | ADMIN; ad/email/şifre güncelle; şifre değişirse tokenVersion artar |
| `ustaSil` | ADMIN; bağlı araç varsa hata fırlatır |

### `app/actions/tedarikciler.ts`

| Action | Açıklama |
|---|---|
| `tedarikciEkle` | ADMIN |
| `tedarikciGuncelle` | ADMIN |
| `tedarikciSil` | ADMIN; `/panel/tedarikciler`'e redirect |

### `app/actions/fatura.ts`

| Action | Açıklama |
|---|---|
| `faturaEkle` | ADMIN; JSON kalemleri çözümle, Invoice + InvoiceItem oluştur |
| `faturaSil` | ADMIN; businessId scope kontrolü |

### `lib/actions/auth.ts` (eski/alternatif)
Aynı giriş mantığını içerir; `GirisSemasi` kullanır. `app/actions/auth.ts`'den farklı olarak kullanıcı adını `toLowerCase()` ile normalize eder.

---

## 6. `lib/` Yardımcı Dosyalar

### `lib/session.ts`
JWT tabanlı oturum yönetimi. `import "server-only"` ile client'a sızması engellenir.

- Algoritma: HS256, `jose` kütüphanesi
- Cookie adı: `oturum`
- Süre: 7 gün
- Cookie özellikleri: `httpOnly: true`, `secure: true (prod)`, `sameSite: lax`
- Payload: `{ userId, name, role, businessId, tokenVersion }`

| Fonksiyon | Açıklama |
|---|---|
| `createSession(payload)` | JWT oluştur + cookie yaz |
| `getSession()` | Cookie oku, JWT doğrula, payload döndür (DB sorgusu yok) |
| `deleteSession()` | Cookie sil |
| `decryptSessionToken(token)` | Ham token string'i çöz |

### `lib/dal.ts`
Data Access Layer. `import "server-only"`, React `cache()` ile sarmalanmış.

| Fonksiyon | Açıklama |
|---|---|
| `verifySession()` | Cookie'yi çöz + DB'den kullanıcıyı doğrula + `tokenVersion` eşleşmesi kontrol et; başarısızsa `/giris`'e redirect |
| `verifyAdmin()` | `verifySession()` çağırır; rol ADMIN değilse `/panel`'e redirect |
| `getOptionalSession()` | Redirect yapmaz; null döndürür; upload API'sinde kullanılır |

`tokenVersion` mekanizması: Şifre değiştirildiğinde veya admin usta şifresini değiştirdiğinde `tokenVersion` artar. Bir sonraki istekte DB'deki `tokenVersion` cookie'deki `tokenVersion`'la eşleşmezse oturum geçersiz sayılır ve kullanıcı çıkış yaptırılır. Bu sayede eski JWT'ler geçersiz kılınır.

### `lib/login-rate-limit.ts`
Postgres tabanlı brute-force koruması (process yeniden başlasa veya birden fazla instance olsa bile çalışır).

- Pencere: 15 dakika içinde **5 başarısız deneme** → **15 dakika kilit**
- Anahtar: `ip:email` (büyük/küçük harf normalize edilir)
- DB hatasında **fail-closed** (kilitli sayılır — güvenli taraf)
- Kullanıcı bulunamasa bile `DUMMY_PASSWORD_HASH` ile `bcrypt.compare` yapılır (zamanlama hizası — kullanıcı varlığı sızdırılmaz)

| Fonksiyon | Açıklama |
|---|---|
| `girisRateLimitAnahtari(ip, email)` | Bileşik anahtar oluştur |
| `girisKilitliMi(anahtar)` | Kilitli mi? Süresi dolduysa kaydı sil |
| `basarisizGirisKaydet(anahtar)` | Sayaç artır; limit aşılırsa kilitle |
| `girisDenemeleriniSifirla(anahtar)` | Başarılı girişte temizle |

### `lib/activity-log.ts`
İki tip log tutar: normal işlem logları ve güvenlik olayları.

**Normal log aksiyonları:** `ARAC_EKLENDI`, `ARAC_GUNCELLENDI`, `ARAC_SILINDI`, `ARAC_BITTI`, `ARAC_FIYATLANDIRILDI`, `ARAC_ODEME_ALINDI`, `PARCA_EKLENDI`, `PARCA_SILINDI`, `PARCA_FIYAT_GUNCELLENDI`, `STOK_EKLENDI`, `STOK_GUNCELLENDI`, `STOK_SILINDI`, `STOK_ALIM_KAYDEDILDI`, `TEDARIKCI_EKLENDI/GUNCELLENDI/SILINDI`, `USTA_EKLENDI/GUNCELLENDI/SILINDI`

**Güvenlik aksiyonları** (ayrı sekme): `GIRIS_BASARISIZ`, `GIRIS_KILITLI`, `YETKI_REDDI`, `UPLOAD_REDDI`

Log hatası ana işlemi engellemez (try/catch ile sessizce yutulur).

### `lib/arac-durum.ts`
`VehicleStatus` sabitleri ve Türkçe etiket haritası. `aracDurumEtiketi(durum)` helper fonksiyonu.

### `lib/parca-yukleme.ts`
Parça fotoğrafı yükleme güvenlik yardımcıları.

- Dosya adı: UUID formatı zorunlu (`/^[uuid].(jpg|png|webp|gif)$/`)
- URL allowlist: yalnızca `/api/uploads/parcalar/[uuid].[ext]` kabul edilir
- Path traversal koruması: `resolve()` + `startsWith(kok + sep)` kontrolü
- Magic byte doğrulama: dosya uzantısı değil, **dosya içeriği** kontrol edilir (JPEG, PNG, WebP, GIF başlıkları)
- Üst limit: 5 MB
- İşletme kapsamı: `storage/parcalar/<businessId>/` klasörüne yazılır

### `lib/plaka-format.ts`
`formatPlaka`: harf/rakam dışını çıkarır, büyük harfe çevirir.
`normalizePlaka`: trim + büyük harf.

### `lib/tarih.ts`
`tarihSaatYaz(deger)`: Türkçe `dd.MM.yyyy HH:mm` formatında.

### `lib/validations.ts`
Zod şifre politikası: min 8 karakter, en az bir harf, en az bir rakam. Opsiyonel şifre (güncelleme için boş bırakılabilir).

### `lib/istemci-ip.ts`
IP tespiti. `TRUST_PROXY=1` ortam değişkeni olmadan `X-Forwarded-For` / `X-Real-IP` yok sayılır. Geçersiz IP formatları reddedilir.

### `lib/prisma.ts`
Prisma Client singleton (development'ta hot reload'da birden fazla instance oluşmasını engeller).

---

## 7. Kimlik Doğrulama Akışı

```
Kullanıcı giriş formu doldurur
         │
         ▼
girisYap() Server Action çalışır
         │
         ├─► Zod doğrulama (email, şifre boş mu?)
         │
         ├─► istemciIp() → IP tespiti
         │
         ├─► girisKilitliMi(ip:email)
         │    └─ Kilitliyse → güvenlik logu + HATA döndür
         │
         ├─► prisma.user.findUnique({ where: { email } })
         │
         ├─► bcrypt.compare(şifre, hash || DUMMY_HASH)
         │    └─ Başarısızsa → basarisizGirisKaydet() + güvenlik logu + HATA
         │
         ├─► girisDenemeleriniSifirla(anahtar)
         │
         ├─► createSession({ userId, name, role, businessId, tokenVersion })
         │    └─ SignJWT(HS256) → "oturum" cookie (httpOnly, 7 gün)
         │
         └─► redirect("/panel")

Her korunan istek:
         │
         ▼
verifySession() [React cache ile memoize]
         │
         ├─► getSession() → cookie oku → JWT doğrula → payload çöz
         │
         ├─► prisma.user.findUnique({ where: { id: session.userId } })
         │
         ├─► user.tokenVersion === session.tokenVersion?
         │    └─ Hayır → deleteSession() + redirect("/giris")
         │
         └─► { userId, name, role, businessId, tokenVersion } döndür

Çıkış:
         │
         ▼
cikisYap() → deleteSession() → redirect("/giris")
```

Oturum geçersizleştirme senaryoları:
- Kullanıcı şifresini değiştirir → `tokenVersion++` → tüm eski oturumlar geçersiz
- Admin usta şifresini değiştirir → ustanın oturumu geçersiz
- Kullanıcı silinirse → `findUnique` null döner → oturum geçersiz

---

## 8. Stok Yönetimi Akışı

### Unique Constraint
```
@@unique([businessId, name, partNo, supplierId])
```
Aynı işletmede; aynı ad + parça numarası + tedarikçi kombinasyonu tek bir `StockItem` satırı oluşturur.

### Stok Ekleme / Alım
Yeni stok veya stok alımında önce bu kombinasyona sahip satır var mı kontrol edilir:
- Varsa → `quantity: { increment: n }` ile güncellenir (fiyat da güncellenir)
- Yoksa → yeni satır oluşturulur

`StockPurchase` kaydı her zaman ayrıca oluşturulur (tarihsel iz).

### Stok Düşme Mantığı — Parça Ekleme
Araça parça eklenirken `stoktanDus: true` seçilirse:

```
1. stockItemId seçilmişse:
   a. partNo varsa → partNo eşleşen, quantity >= adet olan en yüksek stoklu satırı bul
   b. partNo yoksa → doğrudan seçilen stockItemId satırı
   
2. Elle yazılan parçada stoktanDus + numara varsa:
   a. partNo eşleşen stok satırını bul

3. Atomik düşüm (Prisma transaction içinde):
   await tx.stockItem.updateMany({
     where: { id, businessId, quantity: { gte: adet } },  // Race condition koruması
     data: { quantity: { decrement: adet } }
   })
   
   count !== 1 ise StokYokError fırlatılır
   
4. tx.part.create() — part kaydı oluşturulur, stockItemId set edilir
```

### Stok İadesi — Parça Silme
```
parcaSil() çağrıldığında:
  prisma.$transaction([
    part.delete({ where: { id } }),
    ...(part.stockItemId
      ? [stockItem.update({ quantity: { increment: part.quantity } })]
      : [])
  ])
```

### Uyarı Eşiği
`quantity <= 2` olan stok kalemleri "Uyarılar" sayfasında listelenir. Panel layout'ta yönetici için bu sayı sidebar'da rozet olarak gösterilir.

---

## 9. Önemli Bileşen Dosyaları

### Layout ve Shell

| Dosya | Rol |
|---|---|
| `app/panel/layout.tsx` | Server Component; `verifySession()` çağırır, düşük stok sayısını çeker, `PanelShell`'i besler |
| `app/panel/panel-shell.tsx` | Client Component; sidebar + topbar; role göre menü öğelerini filtreler; `usePathname()` ile aktif link tespiti; tema yönetimi |

### Ana Sayfa Hub

| Dosya | Rol |
|---|---|
| `app/panel/page.tsx` | `verifySession()` ile rolü okur; ADMIN → `YoneticiAnaSayfa`, MECHANIC → `UstaAnaSayfa` |
| `app/panel/yonetici-ana-sayfa.tsx` | Yönetici dashboard'u (özet istatistikler) |
| `app/panel/usta-ana-sayfa.tsx` | Ustanın kendi araçları listesi (arama destekli) |

### Araç Sayfaları

| Dosya | Rol |
|---|---|
| `app/panel/araclar/page.tsx` | ADMIN only; `verifyAdmin()`; 3 sekme: Beklemede/Fiyatlandırma/Ödeme |
| `app/panel/araclar/araclar-sekmeler.tsx` | Client; sekme geçişi, araç arama |
| `app/panel/araclar/[id]/page.tsx` | Role göre farklı UI döner; MECHANIC → `UstaAracDetay`, ADMIN → aşamaya göre panel kombinasyonu |
| `app/panel/araclar/[id]/admin-arac-detay-istemci.tsx` | Client; araç bilgi kartı + düzenleme formu |
| `app/panel/araclar/[id]/admin-fiyatlandirma-panel.tsx` | Fiyatlandırma aşaması UI; parça maliyeti/satış özeti, işçilik girişi |
| `app/panel/araclar/[id]/admin-odeme-panel.tsx` | Ödeme aşaması UI; iskonto + ödeme formu, kısmi ödeme durumu |
| `app/panel/araclar/[id]/arac-detay-form.tsx` | `ParcaListesi` bileşeni; parça silme, fiyat düzenleme |
| `app/panel/araclar/[id]/parca-ekle-form.tsx` | Stok arama dropdown'u + elle girişi kombineli parça ekleme formu |
| `app/panel/araclar/[id]/usta-arac-detay.tsx` | Ustanın araç görünümü; sadece temel bilgiler + parça listesi + "Bitti" butonu |
| `app/panel/araclar/yeni/arac-ekle-form.tsx` | Araç ekleme formu; ADMIN'de usta seçici var, MECHANIC'de yok |

### Stok Sayfaları

| Dosya | Rol |
|---|---|
| `app/panel/stok/page.tsx` | Stok listesi, toplam değer/adet özeti; `verifyAdmin()` |
| `app/panel/stok/stok-form.tsx` | Stok ekleme formu |
| `app/panel/stok/[id]/stok-guncelle-form.tsx` | Stok güncelleme formu |
| `app/panel/stok-alim/page.tsx` | Stok alımı sayfası; son 30 alımı listeler |
| `app/panel/stok-alim/stok-alim-form.tsx` | Client; mevcut stok arama dropdown'u + yeni ürün girişi |

### API Route'lar

| Dosya | Rol |
|---|---|
| `app/api/upload/route.ts` | POST; oturum doğrulama, 5 MB limit, magic byte kontrol, UUID dosya adı, `storage/parcalar/<businessId>/` yazma, `PartUpload` kaydı |
| `app/api/uploads/parcalar/[dosyaAdi]/route.ts` | GET; `PartUpload` tablosundan businessId doğrulama, dosya servis etme (path traversal koruması) |

### Diğer Sayfalar

| Dosya | Rol |
|---|---|
| `app/panel/tamamlanan-araclar/page.tsx` | CLOSED araçların listesi; tarih/tutar özeti |
| `app/panel/ciro/ciro-dashboard.tsx` | Gelir (araç ödemeleri) − Gider (faturalar) = Net ciro tablosu |
| `app/panel/faturalar/page.tsx` | Gider faturaları listesi ve ekleme formu |
| `app/panel/gecmis/page.tsx` | ActivityLog görüntüleyici (güvenlik olayları hariç) |
| `app/panel/guvenlik-loglari/page.tsx` | Yalnızca güvenlik aksiyonları: `GIRIS_BASARISIZ`, `GIRIS_KILITLI`, `YETKI_REDDI`, `UPLOAD_REDDI` |
| `app/panel/uyarilar/page.tsx` | `quantity <= 2` stok uyarıları |
| `app/panel/sifre/sifre-form.tsx` | Şifre değiştirme formu (tüm roller) |
| `app/panel/ustalar/page.tsx` | Usta listesi; ekleme formu inline |
| `app/panel/tedarikciler/page.tsx` | Tedarikçi listesi ve ekleme formu |

---

## 10. Güvenlik Özeti

| Konu | Uygulama |
|---|---|
| Kimlik doğrulama | JWT (HS256, `jose`), `SESSION_SECRET` env değişkeni |
| Oturum iptali | `tokenVersion` — şifre değişiminde tüm eski token'lar geçersiz |
| Brute-force koruması | Postgres tabanlı sayaç; 5 hatalı → 15 dk kilit; DB hatasında fail-closed |
| Zamanlama saldırısı | Kullanıcı bulunamasa bile dummy hash ile `bcrypt.compare` |
| IDOR koruması | Tüm DB sorgularında `businessId` filtresi; usta için `createdById` filtresi |
| Yetki kontrolü | `verifyAdmin()` server-side; MECHANIC formdan fiyat/durum gönderse bile sunucu yok sayar |
| Dosya yükleme | Magic byte doğrulama, UUID dosya adı, path traversal koruması, 5 MB limit, business-scope klasör |
| URL allowlist | `FOTO_URL_SEMA` regex — yalnızca iç upload path'leri kabul edilir |
| Güvenlik loglama | Başarısız giriş, kilit, yetki reddi, upload reddi → `ActivityLog` (entity: "Security") |
| IP tespiti | `TRUST_PROXY` opt-in; proxy olmadan `X-Forwarded-For` yok sayılır |
| Şifre politikası | Min 8 karakter, en az 1 harf + 1 rakam (Zod şeması) |
| Atomik stok düşümü | `updateMany` + `quantity: { gte: adet }` koşulu — race condition koruması |

---

## 11. Prisma Migration Kuralları

### Komut referansı

| Durum | Komut |
|---|---|
| Şemaya yeni alan/tablo ekleme (veri var) | `npm run db:migrate -- --name aciklama` |
| Sadece Prisma client'ı yenile | `npm run db:generate` |
| Local hızlı prototip (veri önemsiz) | `npm run db:push` |
| Production deploy | `npm run db:deploy` |
| Migration durumunu kontrol et | `npm run db:status` |
| Zaten DB'de olan değişikliği kaydet | `prisma migrate resolve --applied <id>` |

### Kural seti

1. **`db push` production'da yasak** — migration geçmişini kirletir, geri alınamaz.
2. **`db push --accept-data-loss` için kullanıcı onayı şart** — bu komut çalıştırılmadan önce sonuçlar kullanıcıya açıklanır.
3. **Şema değişikliği sonrası `db:generate` zorunlu** — Prisma client eski şemayı önbelleğe alır.
4. **`migrate dev` öncesi `migrate status` kontrolü** — drift varsa önce `migrate resolve` ile temizlenir.
5. **Nullable compound unique'te `upsert` kullanılmaz** — `findFirst + create/update` pattern'i uygulanır (Prisma 7 kısıtı).
6. **Migration SQL'i elle düzenlenmez** — düzeltme gerekiyorsa yeni migration açılır.
7. **`migrate resolve --applied` için kullanıcı onayı şart** — paylaşılan şema durumunu değiştirir.

### Neden hibrit `db push` + `migrate dev` kullanımı tehlikelidir

`db push` migration tablosuna (`_prisma_migrations`) kayıt yazmaz. Sonraki `migrate dev` çalışınca Prisma şema ile DB'nin ayrıştığını ("drift") tespit eder ve hata verir veya beklenmedik SQL üretir. Bu projedeki geçmiş drift bu nedenle oluşmuştur; `migrate resolve --applied` ile tüm migration'lar kayıt altına alınarak çözülmüştür.