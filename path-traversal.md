# Path traversal / güvensiz dosya yükleme — düzeltildi

**Durum:** Kapatıldı  
**Önceki risk:** Critical  
**Kaynak rapor:** `backend-security.md` bulgu 1  
**Tarih:** 13 Ağustos 2026  
**Kapsam:** `POST /api/upload`, parça fotoğrafı saklama ve indirme

Bu belge, backend güvenlik raporundaki path traversal / unrestricted file upload açığının nasıl istismar edilebilir olduğunu (saldırı adımı vermeden), neden kapatıldığını ve yeni tasarımın hangi kontrolleri zorunlu kıldığını anlatır.

---

## 1. Açık neydi?

Eski `app/api/upload/route.ts` oturum açmış kullanıcının gönderdiği dosyayı şöyle kaydediyordu:

1. Tür kontrolü yalnızca tarayıcının gönderdiği `File.type` (MIME) değerine bakıyordu.
2. Kayıt uzantısı `dosya.name.split(".").pop()` ile **orijinal dosya adından** alınıyordu.
3. Hedef yol `join(process.cwd(), "public", "uploads", "parcalar", dosyaAdi)` idi.
4. Dönen adres `/uploads/parcalar/${dosyaAdi}` idi; dosya `public/` altında durduğu için **oturumsuz** okunabiliyordu.

Raporun kritik noktası 2. ve 3. maddenin birleşimiydi: uzantı kullanıcı kontrolündeydi. Bu parça yol ayırıcı ve `..` içerebildiği için `writeFile` hedefi `public/uploads/parcalar` dışına çıkabilirdi. Authenticated bir usta, uygulama dizinindeki dosyaların üzerine yazabilir veya HTML gibi tehlikeli bir uzantıyla dosya bırakabilirdi.

İkinci, raporda aynı bulguya bağlı olan sorun: `public/` altındaki dosyalar Next.js tarafından statik servis edilir. `proxy.ts` matcher’ı `/api` ve görsel uzantılarını hariç tuttuğu için yüklenen parça fotoğrafı internete açıldığında herkese açık olurdu.

---

## 2. Neden güvensizdi? (kök neden)

| Eski varsayım | Gerçek |
|---|---|
| `dosya.type` güvenilir | İstemci bu alanı serbestçe set eder |
| `dosya.name` yalnızca “foto.jpg” olur | Ad, yol parçası ve sahte uzantı taşıyabilir |
| `join(klasor, ad)` klasör içinde kalır | `ad` içinde `..` varsa Node `path.join` üst dizine çıkar |
| `public/` uygun depo | `public/` = kimlik doğrulamasız HTTP |

Güvenlik sınırı “oturum var mı?” idi. Oturum, dosya adı ve içerik üzerinde yetki vermez. Dosya adı **asla** dosya sistemi yolunun parçası olmamalıdır.

---

## 3. Ne değişti? (özet)

Açık kapatıldı. Yeni model:

- Orijinal dosya adı **hiç kullanılmıyor**.
- Uzantı istemci MIME’sinden değil, dosya **içeriğinin magic byte** imzasından seçiliyor.
- Kayıt adı sunucunun ürettiği `UUID + izinli uzantı`.
- Dosyalar `public/` değil, proje kökündeki `storage/parcalar` altında.
- İndirme `GET /api/uploads/parcalar/[dosyaAdi]` ile, **oturum zorunlu**.
- `[dosyaAdi]` parametresi regex allowlist + `path.resolve` ile klasör dışına çıkamaz.
- `parcaEkle` yalnızca bu API’nin ürettiği URL biçimini kabul ediyor.

---

## 4. Yeni mimari

```
Tarayıcı (oturumlu)
    │  POST /api/upload  (multipart, alan adı: file)
    ▼
app/api/upload/route.ts
    │  getSession() → 401
    │  boyut ≤ 5 MB
    │  magic-byte → jpg | png | webp | gif, aksi 400
    │  ad = randomUUID() + "." + uzanti
    │  parcaDosyaYolu() klasör kaçışını reddeder
    ▼
storage/parcalar/<uuid>.<uzanti>     (git’e girmez)
    │
    │  yanıt: { url: "/api/uploads/parcalar/<uuid>.<uzanti>" }
    ▼
parcaEkle  →  gecerliParcaFotoUrl()  →  Part.photoUrl
    │
    │  GET /api/uploads/parcalar/<dosyaAdi>
    ▼
app/api/uploads/parcalar/[dosyaAdi]/route.ts
    │  getSession() → 401
    │  dosyaAdi regex + resolve(klasor) kontrolü → 404
    │  nosniff + private cache
    ▼
Görüntü (yalnızca giriş yapmış kullanıcı)
```

---

## 5. Değişen dosyalar

| Dosya | Rol |
|---|---|
| `lib/parca-yukleme.ts` | **Yeni.** Allowlist, magic-byte, güvenli yol, URL şeması. Tek kaynak. |
| `app/api/upload/route.ts` | POST yeniden yazıldı. İstemci adı/MIME yok. |
| `app/api/uploads/parcalar/[dosyaAdi]/route.ts` | **Yeni.** Oturumlu GET. |
| `app/actions/araclar.ts` `parcaEkle` | `photoUrl` allowlist; geçersiz adres kaydedilmiyor. |
| `.gitignore` | `/storage` eklendi. |

UI (`parca-ekle-form.tsx`) aynı `fetch("/api/upload")` çağrısını kullanıyor; dönen `url` yeni biçimdedir, form değişikliği gerekmedi.

---

## 6. Uygulanan kontroller (rapordaki düzeltme maddeleri)

Rapor şunu istiyordu: *“Uzantıyı allowlist’ten seçin; adı randomUUID üretin; içeriği magic-byte ile doğrulayın; public/ dışına kaydedin; indirmeyi oturumlu bir GET ile verin.”*

| İstenen | Uygulama |
|---|---|
| Allowlist uzantı | Yalnızca `jpg`, `png`, `webp`, `gif` |
| UUID ad | `crypto.randomUUID()`; kullanıcı adı yok |
| Magic-byte | JPEG `FF D8 FF`, PNG imza, RIFF/WEBP, GIF87a/GIF89a |
| `public/` dışı | `storage/parcalar` |
| Oturumlu GET | `GET /api/uploads/parcalar/[dosyaAdi]` + `getSession()` |
| Yol kaçışı | Regex `UUID.uzanti` + `resolve` + `klasor + sep` öneki |
| Saklanan URL | `^/api/uploads/parcalar/<uuid>.(jpg\|png\|webp\|gif)$` |

Ek sıkılaştırmalar (raporda önerilenin üstü):

- `formData.get("file")` artık `instanceof File` ile doğrulanıyor (`as File` yok).
- GET yanıtında `X-Content-Type-Options: nosniff` ve `Content-Disposition: inline`.
- `Cache-Control: private` — paylaşılan CDN önbelleğine düşmesin.
- Geçersiz `photoUrl` sessizce yok sayılmıyor; `parcaEkle` hata döndürüyor. Böylece gizli alana dış URL veya `javascript:` şeması yazılamaz (stored XSS yüzeyi de daralır).

---

## 7. Güvenli yol nasıl garanti ediliyor?

`parcaDosyaYolu` iki katmanlı:

1. **Sözdizimi:** Dosya adı yalnızca küçük hex UUID ve tek, allowlist uzantı olabilir. `..`, `/`, `\` veya ikinci nokta bu regex’ten geçmez.
2. **Dosya sistemi:** `resolve(klasor, dosyaAdi)` sonucu `storage/parcalar` ile aynı veya onun altı değilse `null`.

GET handler kullanıcıdan gelen `[dosyaAdi]` için aynı fonksiyonu kullanır. Regex tek başına yetmeyebilecek kenar durumlara (normalize edilmiş `..`) karşı `resolve` ikinci kilit.

Yükleme tarafında ad zaten sunucu üretimi olduğu için traversal pratikte oluşmaz; GET parametresi dış girdi olduğu için asıl kilit oradadır.

---

## 8. Eski kod vs yeni kod (davranış)

| | Eski | Yeni |
|---|---|---|
| Uzantı kaynağı | `dosya.name` | İçerik imzası |
| MIME kaynağı | İstemci | İçerik imzası |
| Dosya adı | `Date.now() + random + kullanıcı uzantısı` | `UUID.uzanti` |
| Depo | `public/uploads/parcalar` | `storage/parcalar` |
| Okuma | Statik, oturumsuz | API, oturumlu |
| `photoUrl` | Formdan ham string | Allowlist URL |

---

## 9. Güvenli doğrulama (sömürü tarifi yok)

Aşağıdakiler **savunmanın çalıştığını** kontrol etmek içindir. Gerçek sisteme yönelik saldırı adımı değildir.

1. Panele gir, parça formundan JPEG/PNG yükle. Ağ sekmesinde `POST /api/upload` 200 ve `url` değeri `/api/uploads/parcalar/<uuid>.jpg` olmalı.
2. Diskte dosya `storage/parcalar/` altında, `public/uploads/` altında **olmamalı**.
3. Çıkış yapıp aynı görsel URL’sini tarayıcıda aç: **401** beklenir.
4. Parça kaydederken gizli `photoUrl` alanına allowlist dışı bir değer koyan bir birim testi veya elle müdahale: `parcaEkle` “Fotoğraf adresi geçersiz” dönmeli, kayıt yazılmamalı.
5. `GET /api/uploads/parcalar/` altına UUID formatı dışı bir ad: **404**, dosya sistemi erişimi yok.

Magic-byte: uzantısı `.png` olup içeriği JPEG olmayan bir dosya yüklenirse reddedilmeli; kayıt uzantısı içerikle uyumlu olmalı.

---

## 10. Bilinçli sınırlar / kalan risk

Bu düzeltme **bulgu 1’i** kapatır. Aşağıdakiler bu işin dışında kaldı veya kısmen daraldı:

- **Stored XSS (`backend-security.md` bulgu 2):** `photoUrl` artık allowlist. `javascript:` ve dış URL kaydı bu yoldan kapanır. Eski veritabanında `/uploads/parcalar/...` varsa onlar hâlâ `href` olarak basılır; bu ortamda production arşivi yok. İleride eski kayıtlar için veri temizliği düşünülebilir.
- **Brute-force, IDOR, varsayılan şifre, JWT iptali** vb. diğer bulgular duruyor.
- Magic-byte, poli-glot dosyaları (hem geçerli JPEG hem gömülü başka içerik) tamamen elemez; tam içerik ayrıştırması bu kapsamda yok. Allowlist + nosniff + oturumlu indirme riski düşürür.
- `storage/` sunucu diskine yazılır. Çok sayıda 5 MB yükleme disk doldurabilir (ayrı DoS konusu, bu raporda yok).
- İndirme yetkisi “herhangi bir giriş yapmış kullanıcı”dır; iş yeri / araç bazlı ACL yok. Mevcut ürün tek işletme varsayar.

---

## 11. Sonuç

**Path traversal / güvensiz dosya yükleme açığı düzeltildi.**

Kullanıcı dosya adı artık yazma yoluna girmiyor. İçerik türü istemciden değil imzadan geliyor. Dosyalar web kökünün dışında. Okuma oturuma bağlı. Saklanan fotoğraf adresi sunucunun ürettiği tek biçimle sınırlı.

Kalan backend açıkları `backend-security.md` içinde duruyor; bu belge yalnızca bulgu 1’in kapanış kaydıdır.
