# Backend güvenlik incelemesi v3 (bağımsız yeniden denetim)

**Proje:** arabasistemi (Tamirci Dükkanı Yönetim Sistemi)  
**Tarih:** 15 Ağustos 2026  
**Önceki rapor:** `backend-securityv2.md` (14 Ağustos 2026)  
**Kapsam:** `app/actions/*`, `lib/actions/*`, `lib/dal.ts`, `lib/session.ts`, `lib/login-rate-limit.ts`, `lib/istemci-ip.ts`, `proxy.ts`, `/api/upload`, `/api/uploads/parcalar/[dosyaAdi]`, `lib/parca-yukleme.ts`, `prisma/seed.ts`, `next.config.ts`, ilgili panel sorguları  
**Yöntem:** Statik kod incelemesi. Önceki “kapatıldı” iddiaları doğrulandı; eski açıklar yeniden “yeni bulgu” diye listelenmedi. Saldırı adımı / zararlı payload yok.

**Özet:** v2’deki **A–E ve G** mevcut kodda **kapatılmış**. **F** (seed) ve **H** (upload kota) **hâlâ açık** (bilinen kalan). Bu turda **yeni** bulgular: özellikle **fiyatlandırma sonrası usta mutasyonu**, **`aracSil` stok iadesiz cascade**, **çift callable auth/usta action yüzeyi**. Critical sınıfında yeni kanıtlanabilir açık bulunamadı.

SQL/NoSQL/LDAP/command injection, SSRF, unsafe deserialization ve admin sayfa bypass bu turda da **kanıtlanamadı**.

---

## 1. Önceki (v2) bulguların mevcut durumu

| ID | Konu | Durum | Kanıt (kısa) |
|----|------|--------|--------------|
| A | `parcaFiyatGuncelle` UI-only yetki | **Kapatıldı** | `session.role !== "ADMIN"` + `Number.isFinite` / `< 0` |
| B | Upload işletme kapsamı | **Kapatıldı** | `PartUpload` + `storage/parcalar/<businessId>/`; GET `fileName`+`businessId` (legacy: `Part`+`vehicle.businessId`) |
| C | Rate limit bellek + XFF | **Kısmen** | Sayaç Postgres `LoginRateLimit`; IP `TRUST_PROXY` kapalıysa spoof yok. Proxy yanlışsa spoof riski kalır |
| D | Ölü `lib/actions/vehicles` | **Kapatıldı** | Dosya yok |
| E | `aracDurumAyarla` akış bypass | **Kapatıldı** | ADMIN + `CLOSED` → `aracOdemeTamamMi`; `aracDurumDegistir` / `aracGuncelle` aynı kapı |
| F | Seed `admin`/`admin123` | **Açık (kalan)** | `prisma/seed.ts` — production guard yok |
| G | Action full User fetch | **Kapatıldı** | Existence/`create` → `select: { id: true }` |
| H | Upload kota / DoS | **Açık (kalan)** | 5 MB/dosya; kullanıcı/işletme kota ve upload rate limit yok |

v1’den kapanmış sınıflar (path traversal, stored XSS `photoUrl`, `parcaSil` IDOR, JWT `tokenVersion`, zayıf şifre şeması, security headers, stok TOCTOU yazma, güvenlik logları, panel password select, login timing dummy hash) bu turda **yeniden açık bulunmadı**.

---

## 2. Yeni güvenlik bulguları

*(Aşağıdakiler v2’de “yeni / açık” diye raporlanmamış veya düzeltme sonrası ortaya çıkan / gözden kaçmış sınıflardır. F ve H “yeni sınıf” değil; §1’de kalan olarak işaretlendi, §2’de tekrar Medium/High olarak şişirilmedi.)*

### [Medium] Fiyatlandırma / ödeme sonrası usta mutasyonu (lifecycle kilidi yok)

**Kategori:** Business Logic / Broken Access Control  
**Dosya/Fonksiyon:** `app/actions/araclar.ts` → `parcaEkle`, `parcaSil`, `aracGuncelle`, `aracBitir` (+ `aracVeYetkiKontrol`)  
**Problem:** Yetki kontrolü yalnızca işletme + (usta için) `createdById`. `finishedAt` / `pricedAt` / `paidAt` / `CLOSED` sonrası mutasyonu engelleyen sunucu kuralı yok.  
**Neden güvenlik açığı:** Yönetici fiyatı (`paidAmount`) sabitledikten sonra usta parça ekleyip/silebilir; stok ve fatura/ciro tutarsız kalır. `aracBitir` ödenmiş/kapalı araçta bile `status: "READY"` + yeni `finishedAt` yazar (`paidAt` temizlenmez). UI “Bitir”i gizleyebilir; **Parça Ekle** ve server action yolu hâlâ açık.  
**Etki:** Envanter kayması, fiyatlandırılmış tutarın gerçeği yansıtmaması, iş akışı / rapor bozulması.  
**Güvenli çözüm:** `pricedAt` veya `paidAt` veya `CLOSED` iken usta için `parcaEkle`/`parcaSil`/`aracGuncelle` reddi; `aracBitir` için `paidAt`/`CLOSED` (ve tercihen zaten `finishedAt`) guard. Yönetici override ayrı ve loglu olsun.  
**Güvenli doğrulama yöntemi:** Fiyatlandırılmış araçta usta oturumuyla `parcaEkle` / `parcaSil` çağrısının hata döndüğünü; `CLOSED` araçta `aracBitir`’in reddedildiğini unit/integration ile doğrula (zararlı payload gerekmez).

---

### [Medium] `aracSil` — cascade parça silme, stok iadesi yok

**Kategori:** Business Logic / Integrity  
**Dosya/Fonksiyon:** `app/actions/araclar.ts` → `aracSil`; şema: `Part` `onDelete: Cascade`  
**Problem:** `parcaSil` stoktan düşülmüş parçada `quantity: { increment }` yapıyor; `aracSil` yalnızca `vehicle.delete` — parçalar cascade ile silinir, stok artmaz.  
**Neden güvenlik açığı:** Araç yetkisi olan usta (veya admin) stok düşümlü araç silerek envanteri kalıcı “yakabilir”. Bu yetki UI’da bilinçli olabilir; sunucuda dengeleme yok.  
**Etki:** Stok sayımı bozulur; mali/operasyonel kayıp. Multi-tenant IDOR değil; aynı işletme içinde bütünlük ihlali.  
**Güvenli çözüm:** Silmeden önce stok bağlı parçaları iade eden transaction; veya silmeyi yalnız ADMIN + uyarı; tercihen soft-delete.  
**Güvenli doğrulama yöntemi:** Stoktan düşülmüş parçalı araç silinince ilgili `StockItem.quantity`’nin arttığını assert et.

---

### [Medium] Çift callable server action yüzeyi (auth + usta)

**Kategori:** Attack surface / İnconsistent controls  
**Dosya/Fonksiyon:**  
- Giriş: `lib/actions/auth.ts` `girisYap` (canlı `app/giris/page.tsx`) **ve** `app/actions/auth.ts` `girisYap` (`giris-form.tsx` / export; sayfa onu kullanmıyor)  
- Usta: `lib/actions/mechanics.ts` (canlı ekle/sil) **ve** `app/actions/ustalar.ts` `ustaEkle`/`ustaSil` (orphaned form/buton + export)  
**Problem:** `"use server"` export’lar UI’da kullanılmasa da client’tan çağrılabilir (v2 D ile aynı sınıf, farklı dosyalar). Canlı giriş e-postayı `toLowerCase` eder; paralel `app/actions/auth` etmez. Canlı usta oluşturma `UstaOlusturSemasi` (lowercase + charset); `ustalar.ustaEkle` daha gevşek.  
**Neden güvenlik açığı:** Düzeltmeler tek yüzeye uygulanırsa diğeri eski/zayıf kuralda kalır; bakım ve bypass yüzeyi artar. Rate-limit anahtarı her iki yolda da lowercase — çift deneme ile limit 2x olmaz; asıl risk **kural drift**.  
**Etki:** Zayıf/paralel hesap oluşturma veya giriş yolu; ileride tek yüzeye yapılan güvenlik yaması unutulabilir.  
**Güvenli çözüm:** Kullanılmayan `girisYap` / `ustaEkle` / `ustaSil` export’larını silin veya tek modüle yönlendirin; orphan UI dosyalarını kaldırın.  
**Güvenli doğrulama yöntemi:** Repo’da tek `girisYap` / tek `ustaEkle` export’u kaldığını grep ile doğrula; unused form import grafını kontrol et.

---

### [Low] `aracDurumDegistir` — `finishedAt` olmadan READY’e ilerleme

**Kategori:** Business Logic  
**Dosya/Fonksiyon:** `app/actions/araclar.ts` → `aracDurumDegistir`  
**Problem:** UI importu yok; action export. Usta `OPEN→…→READY` adımlarını `finishedAt` set etmeden atabilir. Admin kuyrukları çoğu yerde `finishedAt`’e bakar → durum ile iş kuyruğu ayrışır. `CLOSED` adımı ADMIN+ödeme (E düzeltmesi geçerli).  
**Neden güvenlik açığı:** Durum alanı manipüle edilebilir; fiyatlandırma tetikleyicileri atlanabilir veya yanıltıcı status oluşur.  
**Etki:** Operasyonel karışıklık; doğrudan yetki yükseltme yok.  
**Güvenli çözüm:** Action’ı kaldırın veya `READY` geçişini `aracBitir` ile birleştirip `finishedAt` zorunlu kılın.  
**Güvenli doğrulama yöntemi:** Export/import grafı + READY sonrası `finishedAt` null assert.

---

### [Low] `photoUrl` bağlama — `PartUpload` sahipliği yok

**Kategori:** Broken Access Control (residual) / Defense in depth  
**Dosya/Fonksiyon:** `app/actions/araclar.ts` → `parcaEkle` (`guvenliParcaFotoUrl`)  
**Problem:** Format allowlist var; URL’nin kendi işletmesinin `PartUpload` kaydı olduğu doğrulanmıyor.  
**Neden güvenlik açığı:** Yeni scoped dosyalarda GET zaten `businessId` ister → çapraz işletme **okuma** pratikte engelli. Kalan risk: orphan URL bağlama, eski düz dosya yolu senaryoları, tutarsız metadata.  
**Etki:** Düşük (B kapanmışken).  
**Güvenli çözüm:** `photoUrl` kabulünde `PartUpload` (`fileName` + `session.businessId`) zorunlu.  
**Güvenli doğrulama yöntemi:** Başka işletme `fileName` ile `parcaEkle` reddi; kendi `PartUpload` ile kabul.

---

### [Low] Global kullanıcı adı tekilliği — yönetici enumeration

**Kategori:** Data Security / Account enumeration (admin-gated)  
**Dosya/Fonksiyon:** `app/actions/ustalar.ts` / `lib/actions/mechanics.ts` → `ustaEkle`; şema `User.email @unique`  
**Problem:** “Bu kullanıcı adı zaten kullanılıyor” global unique’e dayanır; başka işletmedeki ad da çakışır.  
**Neden güvenlik açığı:** Authenticated ADMIN, deneme-yanılma ile sistem genelinde kullanıcı adı varlığını öğrenebilir.  
**Etki:** Düşük (zaten yönetici). Privacy / multi-tenant bilgi sızıntısı.  
**Güvenli çözüm:** Unique’i `(businessId, email)` yapın veya jenerik hata + ayrı internal log.  
**Güvenli doğrulama yöntemi:** Şema unique indeksi ve hata mesajı politikası review.

---

### [Low] Edge `proxy` — JWT varlığı, `tokenVersion` yok

**Kategori:** Authentication (defense in depth)  
**Dosya/Fonksiyon:** `proxy.ts`  
**Problem:** Cookie JWT decrypt yeterli; DB/`tokenVersion` yok. Matcher `/api` hariç.  
**Neden güvenlik açığı:** Şifre değişimi sonrası eski cookie ile kısa süre panel HTML’e yaklaşılabilir; action/DAL zaten reddeder. Bilinen trade-off.  
**Etki:** Düşük.  
**Güvenli çözüm:** Kritik path’lerde zaten DAL kullanılıyor; isteğe bağlı edge’de version claim + kısa TTL.  
**Güvenli doğrulama yöntemi:** `tokenVersion` artırımı sonrası server action’ın session sildiğini doğrula (mevcut davranış).

---

## 3. False positive / reddedilen iddialar

| İddia | Değerlendirme |
|-------|----------------|
| A/B/D/E/G hâlâ açık | **False positive.** Mevcut kodda kapatılmış (§1). |
| Path traversal / XSS `photoUrl` / `parcaSil` IDOR geri geldi | **False positive.** Allowlist + bağ kontrolleri duruyor. |
| Çapraz işletme araç IDOR (`aracVeYetkiKontrol`) | **Kanıtlanamadı.** `businessId` + usta `createdById`. |
| Stok/tedarikçi action’larında admin bypass | **Kanıtlanamadı.** `verifyAdmin` + `businessId`. |
| Usta `aracGuncelle` ile fiyat/status mass assignment | **False positive.** `UstaAracGuncelleSchema` strip. |
| `lib/actions/vehicles` hâlâ callable | **False positive.** Dosya silinmiş. |
| SQL injection | **Bulunamadı** (Prisma). |

---

## 4. Sonuç

### 4.1 Yeni / kalan açıklar (Critical → Low)

| Risk | Bulgu | Tür |
|------|--------|-----|
| High | Seed varsayılan yönetici (`admin`/`admin123`) | **Kalan (F)** |
| Medium | Fiyat/ödeme sonrası usta mutasyonu (lifecycle) | **Yeni** |
| Medium | `aracSil` stok iadesiz cascade | **Yeni** |
| Medium | Çift auth / usta server action yüzeyi | **Yeni** |
| Medium | Upload kota / rate limit yok | **Kalan (H)** |
| Low–Med | Rate limit: `TRUST_PROXY` yanlış yapılandırması | **Kalan kısmi (C)** |
| Low | `aracDurumDegistir` / `finishedAt` desync | **Yeni** |
| Low | `photoUrl` bağında `PartUpload` yok | **Yeni residual** |
| Low | Global username enumeration (admin) | **Yeni** |
| Low | `proxy` JWT vs `tokenVersion` | **Bilinen residual** |

**Critical:** Bu turda yeni Critical **yok**.

### 4.2 En tehlikeli 5

1. **Seed varsayılan yönetici (F)** — production seed senaryosunda bilinen hesap.  
2. **Lifecycle kilidi yok** — fiyat sonrası usta parça/stok manipülasyonu.  
3. **`aracSil` stok yakma** — envanter bütünlüğü.  
4. **Çift server action yüzeyi** — düzeltme drift / zayıf paralel kurallar.  
5. **Upload DoS (H)** — oturumlu disk doldurma.

### 4.3 Önceki düzeltmeler başarılı mı?

**Evet, büyük ölçüde.** v2’nin acil authorization/business bulguları **A, B, D, E, G** kodda kapanmış; path/XSS/IDOR/session/stok yazma/rate-limit DB taşıması da korunuyor.  
**Eksik kalan:** F (seed), H (kota), C’nin operasyonel proxy disiplini.  
**Düzeltme yan etkisi / kör nokta:** Lifecycle ve `aracSil` stok iadesi önceki turda kapsam dışı kalmış; çift action yüzeyi (auth/usta) vehicles silinse de **aynı anti-pattern** başka dosyalarda sürüyor.

### 4.4 Kontrol edilen alanlar (yeni Critical bulunamadı)

Broken access control (araç/stok/tedarikçi/usta), business logic (ödeme/fiyat/durum), input/injection (Prisma + upload magic-byte), authentication (login, JWT+DB, rate limit), API (upload GET/POST), data exposure (password select panel/action), file/network (path, MIME, işletme klasörü).

### 4.5 Doğrulanması gerekenler

| Madde | Neden belirsiz |
|-------|----------------|
| Usta `aracSil` ürün kararı mı, bug mı? | UI bilerek sunuyorsa risk “yetki tasarımı”; değilse privilege bug |
| `parcaEkle` stok seçili + `stoktanDus` kapalı | Katalog kopyası mı, stok bypass mı — ürün kuralı |
| Admin `fiyatlandirmaOnayla` / `odemeKaydet` stage precondition | Ödeme sonrası yeniden fiyat / %100 iskonto+0 TL kapatma — admin footgun vs abuse |
| `TRUST_PROXY=true` prod edge | Doğru hop seçilmezse C yeniden zayıflar |
| Legacy düz `storage/parcalar/<uuid>` dosyaları | Eski kurulumda hâlâ düz dosya varsa GET legacy dalı + Part bağının pratik riski |

---

## 5. Öncelikli sonraki adımlar

1. Production seed guard / zorunlu ilk şifre değişimi (F).  
2. `pricedAt`/`paidAt`/`CLOSED` sonrası usta mutasyon kilidi.  
3. `aracSil` transaction içinde stok iadesi (veya admin-only silme).  
4. Paralel `app/actions/auth.girisYap` ve kullanılmayan `ustalar` ekle/sil yüzeyini kaldır.  
5. Upload kota + basit rate limit (H).  
6. Opsiyonel: `photoUrl` → `PartUpload` sahiplik; `aracDurumDegistir` kaldır veya `finishedAt` bağla.

---

### Kapsam notu

Bu rapor **statik incelemedir**. Dinamik yarış, gerçek proxy spoof ve disk kotası canlıda ayrıca doğrulanmalıdır. Authorization ve business-logic tarafında **yeni Medium** bulgular var; “sistem tamamen temiz” iddiası **yapılamaz**. Injection ve klasik IDOR çapraz-işletme için güçlü kanıt bu turda **yok**.
