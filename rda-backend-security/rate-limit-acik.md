# Rate limit: bellek + spoofable X-Forwarded-For (Açık kanıtı)

**Tarih:** 2026-08-15  
**Risk:** Medium (internet / çok instance)  
**Kategori:** Authentication / Rate limiting  
**Kaynak:** `backend-securityv2.md` bulgu C  
**Konum:** `lib/login-rate-limit.ts`; IP: `lib/actions/auth.ts` `istemciIp`

---

## Özet

Brute-force kilidi **process belleğindeki `Map`**’te. Sunucu restart veya ikinci instance kilidi sıfırlar / paylaşmaz. IP, güvenilir proxy kontrolü olmadan `x-forwarded-for` **ilk** değerinden alınıyor — istemci sahte IP göndererek yeni anahtar açıp kilidi baypas edebilir.

---

## Statik kanıt (2026-08-15)

```
in_memory_Map=true
xff_takes_first_hop=true
trust_proxy_env_gate=false
db_or_redis_backed=false
```

---

## Dinamik kanıt

```
locked_after_5_fails=true
spoof_ip_fresh_counter=0
spoof_ip_bypasses_lock=true
lock_before_memory_clear=true
lock_after_memory_clear=false
memory_clear_drops_lock=true
RATE_LIMIT_WEAK_PROOF=YES
```

| Senaryo | Sonuç |
|---------|--------|
| 5 hatalı deneme → kilit | Evet |
| Aynı kullanıcı, sahte farklı IP (XFF) | Sayaç 0, kilit yok → **baypas** |
| Bellek clear (restart simülasyonu) | Kilit **düşer** |

---

## Etki

- Production’da birden fazla process/instance → limit zayıf.
- Proxy yanlış yapılandırılırsa veya doğrudan erişimde XFF spoof → kilidi aşma.
- Tek dükkan / tek process’te risk daha düşük; internete açılınca büyür.

---

## Beklenen düzeltme

1. Sayaçı Postgres’te tut (mevcut stack; Redis şart değil).  
2. `TRUST_PROXY` yokken istemci `X-Forwarded-For` / `X-Real-Ip` **yoksay**.  
3. `TRUST_PROXY=true` iken yalnızca reverse proxy’nin yazdığı `X-Real-Ip` (veya güvenilir zincir) kullan.

---

## Durum

**Açık** — `RATE_LIMIT_WEAK_PROOF=YES`.
