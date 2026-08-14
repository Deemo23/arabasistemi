# Action katmanında gereksiz full User fetch (Açık kanıtı)

**Tarih:** 2026-08-15  
**Risk:** Low  
**Kategori:** Excessive Data (savunma derinliği)  
**Kaynak:** `backend-securityv2.md` bulgu G  
**Konum:** `app/actions/ustalar.ts` (`ustaEkle` / `ustaGuncelle`); `lib/actions/mechanics.ts` (`ustaEkle` / `ustaSil`)

---

## Özet

Varlık / e-posta çakışması kontrollerinde `prisma.user.findFirst` / `findUnique` **`select` olmadan** çalışıyor. Prisma tüm skaler alanları ( `password` hash dahil) belleğe çekiyor. Sonuç client’a dönmüyor; teorik log/hata dump ve gereksiz hassas veri yüzeyi.

---

## Statik kanıt (2026-08-15)

```
./app/actions/ustalar.ts
  without_select=
    findUnique:55   # ustaEkle e-posta varlık
    findFirst:151   # ustaGuncelle existence
    findFirst:159   # e-posta çakışması
  with_select=
    findFirst:90    # ustaSil (name, email) — OK

./lib/actions/mechanics.ts
  without_select=
    findUnique:29   # ustaEkle e-posta varlık
    create:39       # dönüşte full row
    findFirst:56    # ustaSil existence
  with_select=(none)

FULL_USER_SCALARS_IF_NO_SELECT=id,name,email,password,role,businessId,tokenVersion,createdAt
includes_password_hash_field=true
existence_only_needs=id
client_receives_hash=false
defense_in_depth_risk=true
FULL_USER_FETCH_PROOF=YES
```

Örnek (canlı action):

```ts
const usta = await prisma.user.findFirst({
  where: { id: ustaId, businessId: yonetici.businessId, role: "MECHANIC" },
  // select yok → password dahil tüm skalerler
});
```

---

## Etki

- Client’a hash gitmiyor; doğrudan sızıntı yok.  
- Process belleğinde / hata dump’ında hash bulunabilir (savunma derinliği).  
- Varlık kontrolü için yalnızca `id` yeterli.

---

## Beklenen düzeltme

Şifre doğrulama / değiştirme dışı tüm varlık sorgularında `select: { id: true }` (veya gerçekten kullanılan alanlar). `create` dönüşünde de yalnızca ihtiyaç alanı.

---

## Durum

**Açık** — `FULL_USER_FETCH_PROOF=YES`.
