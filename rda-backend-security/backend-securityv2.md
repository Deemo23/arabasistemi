# Backend güvenlik incelemesi v2 (bağımsız yeniden denetim)

**Proje:** arabasistemi (Tamirci Dükkanı Yönetim Sistemi)  
**Tarih:** 14 Ağustos 2026  
**Önceki rapor:** `backend-security.md` (13 Ağustos 2026)  
**Kapsam:** Sunucu aksiyonları (`app/actions/*`, `lib/actions/*`), oturum/DAL, Prisma sorguları, `/api/upload` + `/api/uploads`, `next.config.ts`, panel sayfa sorguları  
**Yöntem:** Statik kod incelemesi. Önceki düzeltmelerin “kapatıldı” varsayılmadı; mevcut kod esas alındı. Saldırı adımı / zararlı payload yok.

**Özet:** Önceki 12 bulgudan **10’u kapatıldı**, **1’i kısmen** (brute-force / rate limit), **1’i hâlâ açık** (seed varsayılan yönetici). Ayrıca **yeni / genişleyen** bulgular var: özellikle **frontend’de gizlenen ama sunucuda açık kalan fiyat güncelleme**, **çağrılabilir ölü server action’lar**, **çok instance / spoofable IP rate limit**, **işletmeler arası upload okuma bağının yokluğu**.

SQL/NoSQL/LDAP/command injection, SSRF, unsafe deserialization ve admin sayfa bypass’ı (sayfa + `verifyAdmin`) bu turda da **kanıtlanamadı**.

---

## 1. Önceki Açıkların Durumu

### 1. Path traversal / güvensiz dosya yükleme

* **Durum:** Kapatıldı  
* **Gerekçe:** `lib/parca-yukleme.ts` UUID + uzantı allowlist, magic-byte tür, `storage/parcalar` + `resolve` prefix kontrolü. `POST /api/upload` oturum zorunlu; istemci dosya adına güvenilmiyor. Okuma `GET /api/uploads/parcalar/[dosyaAdi]` oturumlu.  
* **Kalan risk:** İşletme bazlı dosya sahipliği yok (bkz. yeni bulgu B). Path traversal sınıfı kapanmış; yetkilendirme sınıfında zayıf halka kalabilir.

### 2. Stored XSS (`photoUrl`)

* **Durum:** Kapatıldı  
* **Gerekçe:** Kayıt `guvenliParcaFotoUrl`; render `ParcaFoto` / `SonParcaFoto` aynı allowlist (`/api/uploads/parcalar/<uuid>.(jpg|png|webp|gif)`). `javascript:` / dış URL reddedilir.  
* **Kalan risk:** CSP’de `script-src 'unsafe-inline' 'unsafe-eval'` (Next uyumu) — XSS yüzeyi daraltıldı ama CSP katmanı zayıf (önceki #8 ile ilişkili, ayrı).

### 3. `parcaSil` IDOR

* **Durum:** Kapatıldı  
* **Gerekçe:** `findFirst({ id: parcaId, vehicleId: aracId })` (`app/actions/araclar.ts` ~749–752). Yanlış `parcaId` no-op.  
* **Kalan risk:** Stok `increment` `where: { id: parca.stockItemId }` — `businessId` yok; parça zaten araç+işletme zincirinden geldiği için pratik risk düşük.

### 4. Girişte brute-force koruması yok

* **Durum:** Kısmen Kapatıldı  
* **Gerekçe:** `lib/login-rate-limit.ts`: IP+kullanıcı, 5 deneme / 15 dk pencere, 15 dk kilit; canlı `lib/actions/auth.ts` bağlı.  
* **Kalan risk:** Sayaç **bellek içi** (çok instance / restart’ta zayıf). IP `x-forwarded-for` ilk hop — proxy güveni yoksa spoof ile limit aşılabilir. Bkz. yeni bulgu C.

### 5. Hardcoded credentials (seed)

* **Durum:** Hâlâ Açık  
* **Gerekçe:** `prisma/seed.ts` hâlâ `admin` / `admin123` oluşturup stdout’a basıyor (yönetici yoksa).  
* **Kalan risk:** Production’da seed çalışırsa bilinen hesap. Ürün kararı; en azından production guard veya zorunlu şifre değişimi yok.

### 6. Session / JWT (rol JWT’de; şifre değişince oturum)

* **Durum:** Kapatıldı  
* **Gerekçe:** `tokenVersion` şemada; `verifySession` / `getOptionalSession` DB ile doğruluyor; `sifreDegistir` ve usta şifre güncellemesi version artırıyor. Rol de DB’den geliyor (JWT tek başına yetmez).  
* **Kalan risk:** Proxy yalnızca JWT varlığına bakıyor; `tokenVersion` API/DAL’da. Eski JWT cookie ile `/api`’ye gitmeden önce DAL/API null/401 — kabul edilebilir.

### 7. Weak password policy

* **Durum:** Kapatıldı  
* **Gerekçe:** Ortak `SifreSemasi` (min 8 + harf + rakam); usta ekle/güncelle (`lib/actions/mechanics`, `app/actions/ustalar`) ve `sifreDegistir` kullanıyor.  
* **Kalan risk:** Seed admin `admin123` politikayı karşılar ama zayıf/bilinen; #5 ile örtüşür.

### 8. Missing security headers

* **Durum:** Kapatıldı (temel set)  
* **Gerekçe:** `next.config.ts`: nosniff, Referrer-Policy, X-Frame-Options DENY, CSP (`frame-ancestors 'none'` + Next uyumlu script/style), HSTS yalnızca production, `poweredByHeader: false`.  
* **Kalan risk:** CSP `unsafe-inline` / `unsafe-eval`; Permissions-Policy / COOP yok — bilinçli yumuşatma, Critical değil.

### 9. Stok düşümü race (TOCTOU)

* **Durum:** Kapatıldı  
* **Gerekçe:** `stokSatirindanDus` → `updateMany` + `quantity: { gte: adet }` + transaction içinde `part.create`. İkinci eşzamanlı istek `count !== 1`.  
* **Kalan risk:** `findFirst` satır seçimi transaction dışı; yazma atomik. Parça-no çok satırda yarışta ikinci istek hata alabilir (UX), negatif stok oluşmaz.

### 10. Güvenlik olayları loglanmıyor

* **Durum:** Kapatıldı  
* **Gerekçe:** `GIRIS_BASARISIZ` / `GIRIS_KILITLI` / `YETKI_REDDI` / `UPLOAD_REDDI`; `guvenlikLogKaydet`; `/panel/guvenlik-loglari` admin salt okunur.  
* **Kalan risk:** Bilinmeyen kullanıcı adı için giriş logu yok (işletme bağlanamaz). Başarılı giriş loglanmıyor (bilinçli kapsam dışı olabilir).

### 11. Password hash sorguda geliyor

* **Durum:** Kapatıldı  
* **Gerekçe:** `ustalar/page.tsx` ve `ustalar/[id]/page.tsx` `select` ile `password` hariç. Diğer panel User sorguları da select’li.  
* **Kalan risk:** Login / `sifreDegistir` / bazı action existence check’leri sunucuda full row çeker; client’a dönmez. Savunma derinliği için action’larda da select tercih edilebilir (yeni Low not).

### 12. Giriş zamanlama farkı

* **Durum:** Kapatıldı  
* **Gerekçe:** `bcrypt.compare(..., kullanici?.password ?? DUMMY_PASSWORD_HASH)`; başarısız giriş güvenlik logu `void` (yanıtı bloklamaz).  
* **Kalan risk:** Mikro farklar (DB/OS) her zaman olabilir; bcrypt atlama sınıfı kapanmış.

---

## 2. Yeni Güvenlik Bulguları

### A. Parça satış fiyatı — yetki yalnızca UI’da

* **Risk:** Medium  
* **Kategori:** Broken Access Control / Privilege (frontend-only gate)  
* **Dosya/fonksiyon:** `app/actions/araclar.ts` `parcaFiyatGuncelle` (~713–743); UI: `arac-detay-form.tsx` `fiyatGoster`  
* **Teknik açıklama:** Sunucu yalnızca `aracVeYetkiKontrol` yapıyor; `session.role === "ADMIN"` yok. `sellPrice` için sunucu tarafında `Number.isFinite` / alt sınır yok (UI `isNaN` / `< 0` kontrolü). Ustaya `ParcaListesi fiyatGoster={false}` ile form gizleniyor; server action hâlâ çağrılabilir.  
* **Güvenlik etkisi:** Kendi aracına yetkili usta, stoktan gelmeyen parçanın satış fiyatını (ve dolayısıyla ciro/fiyatlandırma verisini) yönetici onayı olmadan değiştirebilir.  
* **Neden:** Fiyatlandırma iş kuralı UI’da; `fiyatlandirmaOnayla` / `odemeKaydet` admin-only iken bu yol unutulmuş.  
* **Düzeltme:**

```ts
if (session.role !== "ADMIN") {
  return { hata: "Yalnızca yönetici parça fiyatı güncelleyebilir." };
}
if (!Number.isFinite(sellPrice) || sellPrice < 0) {
  return { hata: "Geçerli bir tutar girin." };
}
```

---

### B. Yüklenen fotoğraf — işletme kapsamı yok (kimlik bilgisi sızıntısı potansiyeli)

* **Risk:** Medium (çok işletmeli kurulumda); tek işletmede Low  
* **Kategori:** Broken Access Control / IDOR (kaynak düzeyinde)  
* **Dosya:** `app/api/uploads/parcalar/[dosyaAdi]/route.ts`  
* **Teknik açıklama:** GET oturum ister; dosya adı UUID allowlist. `businessId` / “bu dosya benim işletmeme mi ait?” kontrolü yok. UUID tahmin edilemez; yine de URL bir şekilde sızarsa (log, ekran görüntüsü, başka işletme kullanıcısı) herhangi bir giriş yapmış kullanıcı dosyayı okuyabilir.  
* **Etki:** Çapraz işletme görsel erişimi (multi-tenant).  
* **Neden:** Upload düzeltmesi path/MIME’e odaklandı; yetkilendirme sınıfı tamamlanmadı.  
* **Düzeltme:** Dosyayı `businessId` altında saklayın veya DB’de `(dosyaAdi, businessId)` kaydı tutup GET’te eşleştirin.

---

### C. Rate limit: bellek + spoofable `x-forwarded-for`

* **Risk:** Medium (internet / çok instance production)  
* **Kategori:** Authentication / Rate limiting  
* **Dosya:** `lib/login-rate-limit.ts`; IP okuma `lib/actions/auth.ts` `istemciIp`  
* **Teknik açıklama:** Sayaç process-local `Map`. IP, güvenilir proxy doğrulaması olmadan `x-forwarded-for` ilk değerinden.  
* **Etki:** Horizontal scale’de limit paylaşılmaz; saldırgan IP spoof ile kilidi baypas edebilir (edge doğru yapılandırılmazsa).  
* **Neden:** #4 tek process için kapatıldı; aynı sınıfın dağıtık/proxy boyutu kapsanmadı.  
* **Düzeltme:** Redis (veya eşdeğeri); production’da yalnızca güvenilir proxy’nin eklediği IP’yi kullanın.

---

### D. Çağrılabilir ölü / paralel server action yüzeyi

* **Risk:** Medium  
* **Kategori:** Attack surface / Business logic inconsistency  
* **Dosya:** `lib/actions/vehicles.ts` (`aracEkle`, `aracDurumDegistir`)  
* **Teknik açıklama:** UI import yok; `"use server"` export hâlâ client’tan çağrılabilir. `aracEkle` usta için `fiyat`/`iscilik` yazar (canlı `app/actions/araclar.ts` ustada fiyatı null’a çeker). `aracDurumDegistir` `businessId` süzgeci olmadan `createdById` ile OPEN↔CLOSED toggle.  
* **Etki:** Canlı UI kurallarını aşan fiyat yazma / durum değiştirme.  
* **Neden:** Çift implementasyon; düzeltmeler yalnızca canlı action dosyasına uygulandı.  
* **Düzeltme:** Kullanılmayan action’ları silin veya canlı ile aynı kurallara bağlayın (`businessId`, fiyat strip, durum makinesi).

---

### E. `aracDurumAyarla` — durum makinesi / rol yok

* **Risk:** Medium  
* **Kategori:** Business logic / Privilege  
* **Dosya:** `app/actions/araclar.ts` `aracDurumAyarla` (~281–297); `durum-akisi.tsx` (sayfa importu yok, action callable)  
* **Teknik açıklama:** Araç yetkisi var; admin kontrolü yok; herhangi bir izinli status string’i (ör. doğrudan `CLOSED`) set edilebilir. Fiyatlandırma/ödeme akışı (`pricedAt` / `paidAt`) atlanabilir.  
* **Etki:** İş akışı ve raporlama bozulur; usta kendi aracında “kapalı” vb. dayatabilir.  
* **Düzeltme:** Admin-only veya sıralı geçiş kuralları; `CLOSED` için ödeme tamamlanmış şartı.

---

### F. Seed varsayılan yönetici (önceki #5 — teyit)

* **Risk:** High (production seed senaryosu)  
* **Kategori:** Hardcoded Credentials  
* **Dosya:** `prisma/seed.ts`  
* **Açıklama:** Önceki bulgu hâlâ geçerli; v2’de yeni sınıf değil, kapanmamış eski madde.

---

### G. (Low) Action katmanında gereksiz full User fetch

* **Risk:** Low  
* **Kategori:** Excessive Data (savunma derinliği)  
* **Dosya:** örn. `app/actions/ustalar.ts` `ustaGuncelle` existence `findFirst` select’siz; `lib/actions/mechanics.ts` `ustaSil`  
* **Etki:** Client’a gitmiyor; log/hata dump riski teorik.  
* **Düzeltme:** `select: { id: true }` (şifre değişimi hariç).

---

### H. (Low) Upload DoS / kota yok

* **Risk:** Low–Medium  
* **Kategori:** DoS / Resource exhaustion  
* **Dosya:** `app/api/upload/route.ts`  
* **Etki:** Oturumlu kullanıcı 5 MB üst üste yükleyerek diski doldurabilir; rate limit yok.  
* **Düzeltme:** Kullanıcı/işletme başına kota + basit rate limit.

---

## 3. False Positive Kontrolü

| İddia | Değerlendirme |
|-------|----------------|
| Path traversal hâlâ açık | **False positive.** UUID + path prefix + magic-byte mevcut. |
| Stored XSS `photoUrl` hâlâ açık | **False positive.** Kayıt ve render allowlist. |
| `parcaSil` IDOR hâlâ açık | **False positive.** `vehicleId` bağ kontrolü var. |
| Brute-force tamamen çözüldü | **Kısmi.** Tek process’te evet; spoof/multi-instance hayır → C. |
| `parcaFiyatGuncelle` “ürün gereği usta da fiyat girer” | **Belirsiz / ürün kararı.** UI bilerek gizliyor; admin-only fiyatlandırma ile çelişki → güvenlik olarak raporlandı. Ürün “usta fiyat girebilir” derse risk düşer, yine de sunucu validasyonu gerekir. |
| Upload UUID IDOR | **Gerçek ama koşullu.** UUID bilinmeden zor; multi-tenant’ta URL sızıntısı senaryosu gerçekçi. |
| `lib/actions/vehicles` “kullanılmıyor = risk yok” | **False sense of security.** Server action export = saldırı yüzeyi. |
| SQL injection | **False positive / bulunamadı.** Prisma. |
| CSRF | **Önceki gibi düşük risk.** Server Actions + SameSite=lax; ayrı CSRF token yok (Next modeli). |
| Admin sayfa bypass | **Bulunamadı.** `verifyAdmin` sayfa + aksiyon. |

---

## 4. Sonuç

| Risk | Bulgu | Durum | Öncelik |
|------|--------|--------|---------|
| Critical | Path traversal / upload | Kapatıldı | — |
| High | Stored XSS `photoUrl` | Kapatıldı | — |
| High | `parcaSil` IDOR | Kapatıldı | — |
| High | Brute-force giriş | Kısmen (C ile devam) | P1 production |
| High | Seed `admin`/`admin123` | Hâlâ açık | P1 prod seed |
| Medium | JWT/session `tokenVersion` | Kapatıldı | — |
| Medium | Zayıf şifre politikası | Kapatıldı | — |
| Medium | Security headers (temel) | Kapatıldı | — |
| Medium | Stok TOCTOU | Kapatıldı | — |
| Medium | Güvenlik logları | Kapatıldı | — |
| Medium | **A** Parça fiyatı UI-only yetki | **Yeni / açık** | P1 |
| Medium | **B** Upload işletme kapsamı | **Yeni / açık** | P2 |
| Medium | **C** Rate limit bellek + XFF | **Yeni / kalan** | P1 prod |
| Medium | **D** Ölü `lib/actions/vehicles` | **Yeni / açık** | P1 |
| Medium | **E** `aracDurumAyarla` akış bypass | **Yeni / açık** | P2 |
| Low | Password hash panel sorgusu | Kapatıldı | — |
| Low | Login timing enumeration | Kapatıldı | — |
| Low | **G** Action full User fetch | **Yeni / açık** | P3 |
| Low–Med | **H** Upload kota/DoS | **Yeni / açık** | P3 |

### Öncelikli sonraki adımlar

1. `parcaFiyatGuncelle` (ve benzeri) için sunucu tarafı rol + sayı validasyonu.  
2. Kullanılmayan `lib/actions/vehicles.ts` (ve tutarsız çift action’ları) kaldır veya hizala.  
3. Production: seed guard; rate limit Redis + güvenilir proxy IP.  
4. Upload’a `businessId` bağla.  
5. `aracDurumAyarla` için rol veya sıralı durum kuralları.

### Kapsam notu

Bu rapor **statik incelemedir**. Dinamik yarış / timing / rate-limit spoof canlı ortamda ayrıca doğrulanmalıdır. “Başka Critical yok” demek için: injection sınıfları ve admin sayfa bypass kodda görülmedi; fakat **authorization ve business-logic** tarafında yeni Medium bulgular mevcut — “sistem tamamen temiz” iddiası **yapılamaz**.
