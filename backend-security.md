# Backend güvenlik incelemesi

**Proje:** arabasistemi (Tamirci Dükkanı Yönetim Sistemi)  
**Tarih:** 13 Ağustos 2026  
**Kapsam:** Sunucu aksiyonları, oturum katmanı, Prisma sorguları, `/api/upload`  
**Yöntem:** Statik kod incelemesi. Saldırı adımı veya zararlı payload yok.

Özet: **12 gerçek açık** var. En ciddisi dosya yüklemede path traversal. İnternete açmadan önce upload, `photoUrl`, `parcaSil` ve giriş koruması düzeltilmeli.

SQL injection, command injection, LDAP, prototype pollution ve admin sayfa bypass’ı **bulunamadı**.

---

## Önem sırası

| # | Risk | Kategori | Bulgu | Konum |
|---|------|----------|-------|-------|
| 1 | Critical | Path Traversal / Unrestricted File Upload | Yüklenen dosya adı ile dizin dışına yazma | `app/api/upload/route.ts:31-36` |
| 2 | High | Stored XSS | `photoUrl` doğrulanmadan kaydedilip href/src olarak kullanılıyor | `app/actions/araclar.ts:230`, `arac-detay-form.tsx:145` |
| 3 | High | Broken Access Control / IDOR | `parcaSil` parça-araç bağını doğrulamıyor | `app/actions/araclar.ts:306-322` |
| 4 | High | Brute Force | Girişte rate limit ve hesap kilidi yok | `lib/actions/auth.ts:11-47`, `app/actions/auth.ts:21-57` |
| 5 | High | Hardcoded Credentials | Varsayılan yönetici hesabı ve stdout’a şifre basılması | `prisma/seed.ts:9-10, 38-40` |
| 6 | Medium | Session Security | Rol JWT’de; şifre değişince oturum düşmüyor | `lib/session.ts:16-61`, `lib/dal.ts:6-24` |
| 7 | Medium | Weak Password Policy | Usta şifresi 4 karakter; güncellemede alt sınır yok | `app/actions/ustalar.ts:15-26`, `lib/validations.ts:16` |
| 8 | Medium | Missing Security Headers | CSP, HSTS, X-Frame-Options, nosniff yok | `next.config.ts`, `app/layout.tsx` |
| 9 | Medium | Race Condition | Stok düşümü TOCTOU ile negatife inebilir | `app/actions/araclar.ts:263-273` |
| 10 | Medium | Insufficient Logging | Başarısız giriş ve yetki ihlalleri loglanmıyor | `lib/actions/auth.ts`, `lib/activity-log.ts` |
| 11 | Low | Excessive Data | Kullanıcı sorgusu password hash’ini de çekiyor | `app/panel/ustalar/page.tsx:16-20` |
| 12 | Low | User Enumeration | Kullanıcı yokken bcrypt çalışmıyor (zaman farkı) | `lib/actions/auth.ts:26-32` |

---

## 1. Path traversal / güvensiz dosya yükleme

* **Risk:** Critical
* **Kategori:** Path Traversal / Unrestricted File Upload
* **Konum:** `app/api/upload/route.ts` (`POST`, satır 22–36)
* **Problem:** MIME tipi tarayıcının gönderdiği `File.type` değerinden okunuyor; uzantı orijinal dosya adının son parçasından alınıyor. Bu parça `..` ve yol ayırıcı içerebilir. `writeFile(join(uploadDir, dosyaAdi))` yolu `public/uploads/parcalar` dışına çıkabilir. Dosyalar `public/` altında, `proxy.ts` matcher’ı `/api` ve statik görselleri hariç tutuyor; yüklenen dosya oturumsuz okunabilir.
* **Etki:** Oturum açmış bir usta uygulama dizinine dosya yazabilir (kaynak veya yapılandırma üzerine yazma, HTML dosyasıyla stored XSS). Okuma tarafında parça fotoğrafları herkese açık olur.
* **Neden:** Dosya adı güvenilmez girdi. İzin listesi MIME’ye, kayıt adı kullanıcı uzantısına bağlı.
* **Düzeltme:** Uzantıyı allowlist’ten seçin; adı `randomUUID` üretin; içeriği magic-byte ile doğrulayın; `public/` dışına kaydedin; indirmeyi oturumlu bir GET ile verin.
* **Güvenli kod örneği:**

```ts
const IZINLI = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
} as const;

const uzanti = IZINLI[dosya.type as keyof typeof IZINLI];
if (!uzanti) {
  return NextResponse.json({ hata: "Desteklenmeyen tür." }, { status: 400 });
}

const dosyaAdi = `${crypto.randomUUID()}.${uzanti}`;
const hedef = join(process.cwd(), "storage", "parcalar", dosyaAdi);
if (!hedef.startsWith(join(process.cwd(), "storage", "parcalar"))) {
  return NextResponse.json({ hata: "Geçersiz dosya." }, { status: 400 });
}
```

Doğrulama: izinli türlerle yükleme; dosya adında yol karakteri olan isteklerin reddedildiğini ve dosyanın yalnızca `storage/parcalar` altına yazıldığını kontrol edin.

---

## 2. Stored XSS (`photoUrl`)

* **Risk:** High
* **Kategori:** XSS (backend’in güvensiz saklaması)
* **Konum:** `app/actions/araclar.ts` `parcaEkle` (~230); `app/panel/araclar/[id]/arac-detay-form.tsx` (~145)
* **Problem:** `photoUrl` formdan olduğu gibi kaydediliyor. Liste `href` ve `img src` olarak basıyor. `javascript:` veya beklenmeyen şema tıklanınca tarayıcıda script çalışabilir. Cookie `httpOnly` olsa da XSS, mağdurun oturumuyla server action çağırabilir.
* **Etki:** Parça kaydı olan her kullanıcıda (yönetici dahil) oturum hijack’ine yakın yetki kötüye kullanımı.
* **Neden:** URL allowlist yok; UI ham değeri link yapıyor.
* **Düzeltme:** Yalnızca kendi yükleme yolunuzu kabul edin; `http(s):` dış URL ve `javascript:` reddedin.
* **Güvenli kod örneği:**

```ts
function gecerliFotoUrl(url: string) {
  return /^\/uploads\/parcalar\/[a-z0-9-]+\.(jpe?g|png|webp)$/i.test(url);
}

const photoUrlHam = String(formData.get("photoUrl") ?? "").trim();
const photoUrl = photoUrlHam && gecerliFotoUrl(photoUrlHam) ? photoUrlHam : undefined;
```

Doğrulama: göreli izinli yol kaydedilmeli; şemalı veya dış URL kaydedilmemeli.

---

## 3. `parcaSil` IDOR

* **Risk:** High
* **Kategori:** Broken Access Control / IDOR
* **Konum:** `app/actions/araclar.ts` `parcaSil` (306–322)
* **Problem:** Araç yetkisi `aracId` ile kontrol ediliyor; `parcaId` için `parca.vehicleId === aracId` yok. Yetkili olduğu bir araç üzerinden başka aracın parçasını silebilir; `stockItemId` varsa stok da artar.
* **Etki:** Başka iş emrinin parçaları silinir, stok sayımı bozulur.
* **Neden:** İkinci kimlik (`parcaId`) nesne bağından bağımsız.
* **Düzeltme:** Silmeden önce parçanın o araca ait olduğunu doğrulayın.
* **Güvenli kod örneği:**

```ts
export async function parcaSil(aracId: string, parcaId: string) {
  await aracVeYetkiKontrol(aracId);
  const parca = await prisma.part.findFirst({
    where: { id: parcaId, vehicleId: aracId },
  });
  if (!parca) return;
  // mevcut transaction aynı
}
```

Doğrulama: kendi aracınızdaki parça silinmeli; başka `aracId` + yabancı `parcaId` no-op olmalı.

---

## 4. Girişte brute-force koruması yok

* **Risk:** High (internet planı için)
* **Kategori:** API / Authentication
* **Konum:** `lib/actions/auth.ts` `girisYap` (canlı form: `app/giris/page.tsx`); aynı mantık `app/actions/auth.ts`
* **Problem:** Deneme sayısı, yavaşlatma, hesap kilidi, CAPTCHA yok. Hata metni aynı (iyi); hız sınırı yok.
* **Etki:** Zayıf usta şifreleri (4 karakter) çevrimiçi denenebilir.
* **Neden:** Kimlik doğrulama uç noktası korumasız.
* **Düzeltme:** IP + kullanıcı adına göre rate limit; N hatadan sonra geçici kilit; mümkünse dummy `bcrypt.compare` (bulgu 12).
* **Güvenli kod örneği:**

```ts
const anahtar = `${ip}:${kullaniciAdi.toLowerCase()}`;
if (await kilitliMi(anahtar)) {
  return { hata: "Kullanıcı adı veya şifre hatalı." };
}
// bcrypt sonrası
if (!sifreDogruMu) {
  await basarisizDenemeKaydet(anahtar);
  return { hata: "Kullanıcı adı veya şifre hatalı." };
}
await denemeleriSifirla(anahtar);
```

Aynı hata metnini koruyun. Doğrulama: eşik sonrası ek denemenin reddedildiğini ölçün (gerçek şifre kırmaya çalışmadan).

---

## 5. Varsayılan yönetici hesabı

* **Risk:** High (production / internet)
* **Kategori:** Hardcoded Credentials
* **Konum:** `prisma/seed.ts` (9–10, 38–40)
* **Problem:** Bilinen kullanıcı adı ve zayıf şifre. Seed şifreyi stdout’a yazıyor.
* **Etki:** İnternete açılınca ilk denenecek hesap bu olur.
* **Neden:** Geliştirme kolaylığı production sırrı gibi duruyor.
* **Düzeltme:** Seed’de rastgele şifre üretin veya ortam değişkeninden alın; ilk girişte zorunlu değiştirin; production’da seed çalıştırmayın; stdout’a sır basmayın.

```ts
const sifre = process.env.INITIAL_ADMIN_PASSWORD;
if (!sifre || sifre.length < 12) {
  throw new Error("INITIAL_ADMIN_PASSWORD tanımlı ve yeterince uzun olmalı.");
}
```

---

## 6. Oturum: rol JWT’de, şifre değişince düşmüyor

* **Risk:** Medium
* **Kategori:** JWT / Session
* **Konum:** `lib/session.ts`; `lib/dal.ts` `verifySession` / `verifyAdmin`; `app/actions/auth.ts` `sifreDegistir`
* **Problem:** Cookie’de `role` ve `userId` 7 gün. `verifyAdmin` DB’ye bakmıyor. Şifre değişince `tokenVersion` yok; çalıntı cookie geçerli kalır. Kullanıcı silinse bile token süre bitene kadar kabul edilebilir.
* **Etki:** Çalıntı oturum veya düşürülmüş yetki 7 gün sürer.
* **Neden:** Stateless JWT, sunucu tarafı iptal yok.
* **Düzeltme:** `User.tokenVersion`; her istekte kullanıcıyı DB’den okuyun; şifre değişiminde version artırın.

```ts
export const verifySession = cache(async () => {
  const session = await getSession();
  if (!session?.userId) redirect("/giris");
  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      name: true,
      role: true,
      businessId: true,
      tokenVersion: true,
    },
  });
  if (!user || user.tokenVersion !== session.tokenVersion) {
    await deleteSession();
    redirect("/giris");
  }
  return user;
});
```

---

## 7. Zayıf şifre politikası

* **Risk:** Medium
* **Kategori:** Authentication
* **Konum:** `lib/validations.ts` `UstaOlusturSemasi` (min 4); `app/actions/ustalar.ts` (min 4; güncellemede `password` optional, alt sınır yok); `sifreDegistir` min 6
* **Problem:** 4 karakterlik usta şifresi brute-force’u pratik kılar. Güncellemede kısa şifre kabul edilir.
* **Etki:** Usta hesaplarının ele geçirilmesi (parça, müşteri, stok düşümü).
* **Düzeltme:** Tek politika: en az 10 karakter, yaygın şifre listesi yok, güncellemede de aynı kural.

```ts
const SifreSemasi = z
  .string()
  .min(10, "Şifre en az 10 karakter olmalı.")
  .regex(/[A-Za-z]/, "Harf içermeli.")
  .regex(/[0-9]/, "Rakam içermeli.");
```

---

## 8. Güvenlik header’ları yok

* **Risk:** Medium
* **Kategori:** Configuration
* **Konum:** `next.config.ts` (boş); `app/layout.tsx`
* **Problem:** CSP, HSTS, `X-Content-Type-Options`, `frame-ancestors` yok. Clickjacking ve XSS’in etkisi artar.
* **Etki:** Panel iframe’e gömülebilir; yanlış MIME ile script yorumu kolaylaşır.
* **Düzeltme:** `next.config.ts` `headers()`.

```ts
headers: async () => [
  {
    source: "/:path*",
    headers: [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "same-origin" },
      { key: "X-Frame-Options", value: "DENY" },
      {
        key: "Content-Security-Policy",
        value: "frame-ancestors 'none'; default-src 'self'",
      },
    ],
  },
],
```

HSTS’i yalnızca HTTPS production’da ekleyin.

---

## 9. Stok düşümünde yarış durumu

* **Risk:** Medium
* **Kategori:** Business logic / integrity
* **Konum:** `app/actions/araclar.ts` `parcaEkle` (263–273)
* **Problem:** Adet bellekten kontrol edilip sonra `decrement` yapılıyor. İki eşzamanlı istek stoku negatife çekebilir.
* **Etki:** Stok ve maliyet bozulur.
* **Neden:** Kontrol ile yazma atomik değil.
* **Düzeltme:** `updateMany` ile `quantity: { gt: 0 }`; `count === 0` ise reddedin.

```ts
const dusum = await prisma.stockItem.updateMany({
  where: {
    id: stok.id,
    businessId: session.businessId,
    quantity: { gt: 0 },
  },
  data: { quantity: { decrement: 1 } },
});
if (dusum.count !== 1) return { hata: "Bu parça stokta kalmamış." };
```

---

## 10. Güvenlik olayları loglanmıyor

* **Risk:** Medium
* **Kategori:** Logging
* **Konum:** `lib/actions/auth.ts`; `lib/activity-log.ts` (araç/parça/giriş yok)
* **Problem:** Başarısız giriş, yetki reddi, şüpheli upload logda yok. `throw new Error("Bu araca erişim yetkiniz yok.")` tespit için yetersiz.
* **Etki:** Saldırı fark edilmez.
* **Düzeltme:** Başarısız giriş, IDOR reddi, upload reddini `action` olarak yazın; şifre/token loglamayın.

---

## 11. Password hash sorguda geliyor (şimdilik client’a gitmiyor)

* **Risk:** Low
* **Kategori:** Excessive Data
* **Konum:** `app/panel/ustalar/page.tsx` `findMany`; `ustalar/[id]/page.tsx` `findFirst`
* **Problem:** Prisma varsayılanı `password` kolonunu da çeker. Şu an tam nesne client’a prop olarak gitmiyor; yarın `ustalar={ustalar}` derseniz hash tarayıcıya sızar.
* **Etki:** Şu an pratik sızıntı yok; savunma derinliği zayıf.
* **Düzeltme:** `select` ile `password` hariç tutun.

```ts
select: {
  id: true,
  name: true,
  email: true,
  createdAt: true,
  _count: { select: { vehicles: true } },
},
```

---

## 12. Giriş zamanlama farkı

* **Risk:** Low
* **Kategori:** User Enumeration
* **Konum:** `lib/actions/auth.ts` 26–32
* **Problem:** Hata metni aynı; kullanıcı yokken `bcrypt.compare` çalışmıyor. Ağ üzerinden kullanıcı varlığı sızabilir.
* **Etki:** Brute-force hedef listesini daraltır.
* **Düzeltme:** Kullanıcı yoksa da sabit bir dummy hash ile `compare` çalıştırın; yanıt süresini hizalayın.

---

## False positive / açık olmayanlar

| Konu | Sonuç |
|------|--------|
| SQL / NoSQL injection | Ham SQL yok; Prisma parametrize |
| Command / LDAP / deserialization / prototype pollution | Kullanılmıyor |
| Admin sayfa bypass | `verifyAdmin` sayfa + aksiyonda var |
| CSRF | Server action Origin + `SameSite=lax`; ayrı CORS yok |
| Mass assignment | Zod ile alan listesi; asıl sapma `photoUrl` (bulgu 2) |
| Şifre düz metin | bcryptjs, cost 10 |

**Belirsiz (ürün kararı, açık sayılmadı):** usta araç detayında alış fiyatı ve kâr görüyor. İstenmiyorsa `buyPrice`’ı ADMIN’e kısıtlayın.

`app/actions/auth.ts` ile `lib/actions/auth.ts` çift implementasyon bakım riski; canlı giriş `lib/actions/auth.ts`.

---

## Göreli olarak doğru olanlar

- bcryptjs cost 10
- Oturum cookie `httpOnly`
- JWT algoritması HS256 ile sabit
- Çoğu yazma işleminde `businessId` süzgeci var
- Araç detayında usta yalnızca kendi `createdById` kaydını görüyor

---

## En önemli 10 düzeltme

1. Upload: allowlist uzantı, UUID ad, magic-byte, `public/` dışı depo, oturumlu indirme.
2. `photoUrl` allowlist; `href`’e ham girdi yok.
3. `parcaSil`: `vehicleId` eşleşmesi.
4. Giriş rate limit + kilit.
5. Seed şifresini rastgele/zorunlu değiştir; stdout’a yazma.
6. `tokenVersion` ile oturum iptali.
7. `verifySession` her istekte DB’den rol + varlık.
8. Tek ve daha güçlü şifre politikası.
9. CSP, HSTS (prod), nosniff, `frame-ancestors 'none'`.
10. Atomik stok düşümü + başarısız giriş logu.

---

*İnceleme statik kod okumasıdır. Dinamik pentest, bağımlılık CVE taraması ve production ortam değişkenleri bu rapora dahil değildir.*
