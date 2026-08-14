# Giriş zamanlama farkı — düzeltildi

**Durum:** Kapatıldı  
**Önceki risk:** Low  
**Kaynak rapor:** `backend-security.md` bulgu #12  
**Kanıt (açık):** `login-time-acigi.md`  
**Tarih:** 14 Ağustos 2026  
**Konum:** `lib/actions/auth.ts` (canlı); `app/actions/auth.ts` (ikinci kopya)

Bu belge, giriş süre farkıyla kullanıcı adı sızıntısının nasıl kapatıldığını ve ölçümleri anlatır. Saldırı adımı / şifre deneme listesi yoktur.

---

## 1. Açık neydi? (kısa)

Kullanıcı yokken bcrypt atlanıyor, varken çalışıyordu. Medyan süre oranı ~**85×** (`LOGIN_TIME_VULN_PATTERN_PROOF=YES`). Aynı hata mesajına rağmen süre ile “kullanıcı var/yok” anlaşılabiliyordu.

Canlı kodda brute-force çalışmasından kalan `DUMMY_PASSWORD_HASH` çekirdek farkı zaten kapatmıştı; başarısız girişte yalnızca bilinen hesap için `await guvenlikLogKaydet` kalıntı zamanlama dalı bırakıyordu.

---

## 2. Düzeltme

### 2.1 Çekirdek — dummy hash ile her zaman compare

```ts
const sifreDogruMu = await bcrypt.compare(
  sifre,
  kullanici?.password ?? DUMMY_PASSWORD_HASH
);
```

Kullanıcı yokken de cost-10 dummy hash üzerinde compare → bcrypt süreleri hizalı.

Ölçüm (düzeltme pattern):

```
user_exists_median ≈ 72.5 ms
user_missing_median ≈ 72.6 ms
ratio ≈ 1.00
```

### 2.2 Kalıntı — güvenlik logu yanıtı bloklamasın

Başarısız / kilitli girişte log **await edilmez** (`void ...`); istemci yanıtı bcrypt + bellek rate-limit sonrası döner. Log arka planda yazılmaya devam eder; şifre/token yine yazılmaz.

```ts
if (kullanici) {
  void guvenlikLogKaydet({ /* GIRIS_BASARISIZ, IP, neden */ });
}
return { hata: HATA_GIRIS };
```

Aynı mantık `GIRIS_KILITLI` için `void basarisizGirisGuvenlikLogu(...)`.

Her iki auth dosyası güncellendi.

---

## 3. Neden yeterli?

| Katman | Önce (güvensiz pattern) | Sonra |
|--------|-------------------------|--------|
| bcrypt | sadece kullanıcı varken | her zaman (dummy) |
| Süre oranı | ~85× | ~1.0 |
| Güvenlik logu | await → kullanıcı varken ekstra gecikme | void → yanıtı bloklamaz |
| Hata metni | aynı | aynı |

Mükemmel sabit süre imkânsıza yakın (DB `findUnique`, OS gürültüsü); hedef, pratik ayırt edilebilir bcrypt atlama farkını kapatmak.

---

## 4. Düzeltme sonrası doğrulama (2026-08-14)

```
STATIC_AFTER
  dummy=true
  security_log_voided=true

TIMING_AFTER_ms
  user_exists_median=77.0
  user_missing_median=76.2
  ratio=1.01

LOGIN_TIME_FIXED=YES
```

| Kontrol | Güvensiz pattern | Düzeltme sonrası |
|---------|------------------|------------------|
| ratio (var/yok) | 85.26 | 1.01 |
| Dummy compare | yok | var |
| Fail log await | — | yok (`void`) |

---

## 5. Regresyon notları

- Yanlış şifre / bilinmeyen kullanıcı → aynı hata metni.
- Rate-limit / kilit davranışı aynı.
- Güvenlik Logları paneli kayıt almaya devam eder (asenkron yazım).
- Dummy hash cost 10; seed bcrypt cost 10 ile uyumlu.

---

## 6. Sonuç

| Alan | Değer |
|------|--------|
| Bulgu | Giriş zamanlama farkı (user enumeration) |
| Önceki kanıt | ratio ≈ 85 (`LOGIN_TIME_VULN_PATTERN_PROOF=YES`) |
| Düzeltme | Dummy bcrypt + fail log `void` |
| Retest | ratio ≈ 1.01 → `LOGIN_TIME_FIXED=YES` |
| Durum | **Düzeltildi** |

`backend-security.md` bulgu #12 bu düzeltmeyle kapatılmış kabul edilir.
