# Stored XSS (`photoUrl`) — düzeltildi

**Durum:** Kapatıldı  
**Önceki risk:** High  
**Kaynak rapor:** `backend-security.md` bulgu 2  
**Tarih:** 13 Ağustos 2026  
**Kapsam:** Parça fotoğrafı kaydı (`parcaEkle`) ve fotoğrafın `href` / `img src` olarak basılması

Bu belge, backend güvenlik raporundaki stored XSS açığının ne olduğunu, path-traversal düzeltmesinden sonra neyin eksik kaldığını ve kapanışta hangi katmanların eklendiğini anlatır. Saldırı adımı veya zararlı payload yoktur.

---

## 1. Açık neydi?

Parça eklerken formdaki `photoUrl` alanı sunucuya gidiyor, veritabanına yazılıyor, sonra araç detayında hem bağlantı hem görsel kaynağı oluyordu:

```tsx
<a href={parca.photoUrl} target="_blank">
  <img src={parca.photoUrl} alt={parca.name} />
</a>
```

Raporun sorunu şuydu: bu değer **allowlist’siz** kaydedilip **ham** basılıyordu. `javascript:` veya beklenmeyen bir şema `href` içine girerse tıklanınca tarayıcı script çalıştırabilir. Oturum çerezi `httpOnly` olsa da XSS, mağdurun tarayıcısından server action çağırabilir (yönetici dahil).

`img src` için `javascript:` çoğu tarayıcıda çalışmaz; asıl risk **`<a href>`** idi.

---

## 2. Path-traversal düzeltmesi bunu tamamen kapatmış mıydı?

Kısmen. Upload işi `storage/` + oturumlu GET’e alınırken `parcaEkle` zaten şu kontrolü kazandı:

- Boş değilse `photoUrl` yalnızca `/api/uploads/parcalar/<uuid>.(jpg|png|webp|gif)` olabilir.
- Aksi halde “Fotoğraf adresi geçersiz.”

Bu, **yeni kayıt** için stored XSS’in yazma yolunu keser. Eksik kalanlar:

| Katman | Path-traversal sonrası | Bu düzeltme öncesi risk |
|---|---|---|
| Kayıt (`parcaEkle`) | Allowlist vardı | Yeni zararlı URL yazılamazdı |
| Regex sıkılığı | Yalnızca biçim | `%`, `#`, `?`, boşluk kaçışları ayrıca elenmiyordu |
| Liste UI | `href={parca.photoUrl}` ham | Eski DB kaydı veya başka yazma yolu olsa bile tıklanınca çalışırdı |
| Önizleme formu | `setFotoUrl(data.url)` ve `src={fotoUrl}` | API yanıtı / durum bozulursa önizleme ham kalırdı |

Stored XSS hem **saklama** hem **gösterim** açığıdır. Yalnızca yazmayı kilitlemek, ekranda ham `href` bırakınca savunma tek katmanlı kalır.

---

## 3. Ne değişti?

Üç yerde aynı kural: adres ya izinli göreli yükleme yolu ya yok.

### 3.1 Merkezi doğrulama — `lib/parca-yukleme.ts`

`gecerliParcaFotoUrl` sıkılaştırıldı:

- Tam eşleşme: `/api/uploads/parcalar/<uuid>.jpg|png|webp|gif`
- En fazla 120 karakter
- Boşluk, `\`, `?`, `#`, `%`, null byte yok
- `decodeURIComponent` sonucu orijinalle aynı (yüzde kodlama yok)

Yeni `guvenliParcaFotoUrl(url)`: trim eder, geçersizse `undefined` döner. Kayıt, liste ve önizleme bunu kullanır. Geçersiz adres **hiçbir yerde** `href`/`src` olmaz.

### 3.2 Kayıt — `app/actions/araclar.ts` `parcaEkle`

```ts
const photoUrlHam = String(formData.get("photoUrl") ?? "").trim();
const photoUrl = guvenliParcaFotoUrl(photoUrlHam);
if (photoUrlHam && !photoUrl) {
  return { hata: "Fotoğraf adresi geçersiz." };
}
```

Dış `http(s):`, `javascript:`, `data:`, eski `/uploads/parcalar/...` yolu ve sorgu/hash ekleri kayda girmez.

### 3.3 Liste — `arac-detay-form.tsx`

`ParcaFoto` yalnızca `guvenliParcaFotoUrl` sonucunu `href` ve `src` yapar. Veritabanında eski veya zararlı bir string olsa bile DOM’a link basılmaz.

### 3.4 Önizleme — `parca-ekle-form.tsx`

Yükleme yanıtındaki `url` allowlist’ten geçmeden state’e yazılmaz. Gizli `photoUrl` alanı ve `<img src>` yalnızca doğrulanmış adresi taşır.

---

## 4. Mimari (yazma + okuma)

```
Form hidden photoUrl
        │
        ▼
parcaEkle → guvenliParcaFotoUrl
        │ geçersiz → hata, INSERT yok
        ▼
Part.photoUrl  (yalnızca /api/uploads/parcalar/<uuid>.<uzanti>)
        │
        ▼
ParcaFoto → aynı fonksiyon
        │ geçersiz → hiç render yok
        ▼
<a href={foto}><img src={foto}></a>
        │
        ▼
GET /api/uploads/parcalar/...  (oturum + UUID dosya adı)
```

İki kapı aynı allowlist’i paylaşır. Biri atlanırsa diğeri tutar.

---

## 5. Değişen dosyalar

| Dosya | Değişiklik |
|---|---|
| `lib/parca-yukleme.ts` | Sıkı `gecerliParcaFotoUrl`; yeni `guvenliParcaFotoUrl` |
| `app/actions/araclar.ts` | Kayıt `guvenliParcaFotoUrl` ile |
| `app/panel/araclar/[id]/arac-detay-form.tsx` | `ParcaFoto`; ham `href`/`src` yok |
| `app/panel/araclar/[id]/parca-ekle-form.tsx` | Önizleme ve hidden input allowlist |

---

## 6. Raporun istediği düzeltme vs uygulama

Rapor: *“Yalnızca kendi yükleme yolunuzu kabul edin; http(s) dış URL ve javascript: reddedin.”*

Örnek regex ` /uploads/parcalar/ ` idi. Dosyalar artık `storage/` + `/api/uploads/parcalar/<uuid>` olduğu için allowlist **güncel yola** çekildi. Eski public yolu da reddedilir (o yol oturumsuz statik dosya olurdu).

| İstenen | Uygulama |
|---|---|
| Kendi yükleme yolu | `/api/uploads/parcalar/<uuid>.(jpg\|png\|webp\|gif)` |
| `javascript:` yok | Regex `^/` ile başlar; şema kabul edilmez |
| Dış `http(s)` yok | Göreli yol zorunlu |
| UI ham basmasın | `ParcaFoto` + önizleme allowlist |

---

## 7. Doğrulama (sömürü tarifi yok)

Yardımcı fonksiyonla 10 birim kontrolü çalıştırıldı, **10/10 geçti**:

| Girdi sınıfı | Beklenen | Sonuç |
|---|---|---|
| İzinli UUID yolu | kabul | geçti |
| Boş | red | geçti |
| Dış `https://` | red | geçti |
| Eski `/uploads/parcalar/...` | red | geçti |
| `javascript:` şeması | red | geçti |
| `data:` şeması | red | geçti |
| `?` sorgu ekli | red | geçti |
| `#` fragment | red | geçti |
| Yüzde kodlu nokta | red | geçti |
| Baştaki boşluk (trim) | kabul | geçti |

Elle panelden: gerçek fotoğraf yükle → parça ekle → listede küçük resim ve tıklanınca `/api/uploads/parcalar/...` açılmalı. Geliştirici araçlarında gizli `photoUrl`’ü dış bir adrese çekip kaydetmek “Fotoğraf adresi geçersiz” vermeli.

---

## 8. Bilinçli sınırlar

- Bu kapanış **bulgu 2** içindir. `parcaSil` IDOR, brute-force, varsayılan şifre vb. `backend-security.md` içinde duruyor.
- Eski `Part.photoUrl` değerleri veritabanında kalabilir; ekranda link olmaz. Görsel görünmez (kayıt silinmez). Gerekirse ayrı bir veri temizliği.
- React metin olarak `href` set eder; allowlist dışı string DOM’a attribute olarak gitmez çünkü bileşen `null` döner. Bu, `dangerouslySetInnerHTML` olmadığı sürece ekstra bir XSS kanalı açmaz.
- CSP (`backend-security.md` bulgu 8) hâlâ yok; bu düzeltme CSP’nin yerini tutmaz, `photoUrl` kanalını kapatır.

---

## 9. Sonuç

**Stored XSS (`photoUrl`) açığı düzeltildi.**

Zararlı veya dış adres kayda giremez. Liste ve önizleme yalnızca sunucunun ürettiği göreli yükleme yolunu `href`/`src` yapar. Path-traversal işindeki yazma kilidi, gösterim kilidi ve sıkılaştırılmış allowlist ile tamamlandı.
