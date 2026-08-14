# Giriş zamanlama farkı — Açık kanıtı

**Tarih:** 2026-08-14  
**Risk:** Low  
**Kategori:** User Enumeration  
**Kaynak:** `backend-security.md` bulgu #12  
**Konum:** `lib/actions/auth.ts` (canlı giriş)

---

## Özet

Hata metni her zaman aynı (“Kullanıcı adı veya şifre hatalı.”). Eski / güvensiz mantıkta kullanıcı **yoksa** şifre karşılaştırma (bcrypt) hiç çalışmıyor; kullanıcı **varsa** çalışıyor. Bu süre farkı ağ üzerinden ölçülerek “bu kullanıcı adı sistemde var mı?” sızdırılabilir. Brute-force hedef listesini daraltır.

---

## Güvensiz pattern (bulgudaki sorun)

```ts
const kullanici = await prisma.user.findUnique(...);
if (!kullanici) return { hata: HATA_GIRIS }; // bcrypt YOK
const sifreDogruMu = await bcrypt.compare(sifre, kullanici.password);
```

---

## Dinamik zamanlama kanıtı (2026-08-14)

Aynı yanlış şifre ile N=8, medyan (ms):

### Güvensiz pattern (compare atlanır)

```
user_exists_median=76.6
user_missing_median=0.9
ratio_exists_over_missing=85.26
LOGIN_TIME_VULN_PATTERN_PROOF=YES
```

Kullanıcı varken ~85× daha yavaş → varlık ayırt edilebilir.

### Dummy hash ile hizalı pattern

```
user_exists_median=72.5
user_missing_median=72.6
ratio_exists_over_missing=1.00
```

Her iki yolda da bcrypt → süreler hizalı.

---

## Canlı kod durumu (test anı)

```
dummy_hash_kullanimi=true
erken_return_compare_yok=false
LIVE_ALREADY_HAS_DUMMY=YES
LIVE_CORE_TIMING_ALIGNED=YES
RESIDUAL_LOG_TIMING_BRANCH=YES
```

Brute-force çalışmasında eklenen `DUMMY_PASSWORD_HASH` sayesinde **çekirdek bcrypt farkı** canlıda kapatılmış. Ancak başarısız girişte yalnızca **bilinen hesap** için `await guvenlikLogKaydet(...)` var; bilinmeyen kullanıcıda bu DB yazımı yok → **kalıntı zamanlama dalı** hâlâ ayırt edici olabilir.

---

## Etki

- Kullanıcı adı envanteri çıkarılabilir.
- Sonraki şifre denemeleri bilinen hesaplara odaklanır.
- Mesaj metni aynı olsa da süre sızdırır.

---

## Beklenen tam düzeltme

1. Kullanıcı yoksa da sabit dummy hash ile `bcrypt.compare` (çekirdek — canlıda var).  
2. Başarısız giriş yanıtını geciktirmemek: güvenlik logunu yanıtı bloklamadan yaz (kalıntı dalı kapat).

---

## Durum

**Kısmen açık** — pattern kanıtı `LOGIN_TIME_VULN_PATTERN_PROOF=YES`; canlıda çekirdek dummy var, kalıntı log zamanlaması kapatılacak.
