# `aracDurumAyarla` — durum makinesi / rol yok (düzeltildi)

**Durum:** Kapatıldı  
**Önceki risk:** Medium  
**Kaynak rapor:** `backend-securityv2.md` bulgu E  
**Kanıt (açık):** `aracRol-acik.md`  
**Tarih:** 15 Ağustos 2026  
**Konum:** `app/actions/araclar.ts` → `aracDurumAyarla`, `aracDurumDegistir`, `aracGuncelle`; ölü UI `durum-akisi.tsx` silindi

Bu belge düzeltmeyi ve doğrulamayı anlatır. Saldırı adımı yoktur.

---

## 1. Açık neydi? (kısa)

`aracDurumAyarla` yalnızca `aracVeYetkiKontrol` yapıyordu — **ADMIN yok**, herhangi bir izinli status (doğrudan `CLOSED` dahil) set edilebiliyordu; ödeme şartı yoktu. `durum-akisi.tsx` sayfada kullanılmıyordu ama action export’tu.

`ARAC_DURUM_AYARLA_PROOF=YES`.

---

## 2. Düzeltme

Ortak yardımcı (`odemeKaydet` ile aynı mantık):

```ts
function aracOdemeTamamMi(arac: {
  paidAt: Date | null;
  paidAmount: unknown;
  discount: unknown;
  collectedAmount: unknown;
}) {
  if (arac.paidAt) return true;
  const alınacak = Number(arac.paidAmount ?? 0);
  if (!(alınacak > 0)) return false;
  const iskonto = Number(arac.discount ?? 0);
  const odenen = Number(arac.collectedAmount ?? 0);
  return odenen >= Math.max(0, alınacak - iskonto);
}
```

`aracDurumAyarla`:

```ts
export async function aracDurumAyarla(aracId: string, status: string) {
  const { session, arac } = await aracVeYetkiKontrol(aracId);

  if (session.role !== "ADMIN") {
    throw new Error("Yalnızca yönetici araç durumunu ayarlayabilir.");
  }
  // izinli status listesi…
  if (status === "CLOSED" && !aracOdemeTamamMi(arac)) {
    throw new Error("Ödeme tamamlanmadan araç teslim edildi yapılamaz.");
  }
  // update…
}
```

Aynı sınıfta:

| Action | Ek kontrol |
|--------|------------|
| `aracDurumDegistir` | `CLOSED` adımı → ADMIN + `aracOdemeTamamMi` |
| `aracGuncelle` | form ile `status === "CLOSED"` → ödeme tamam |
| `durum-akisi.tsx` | silindi (ölü UI / attack surface) |

| Kontrol | Önce | Sonra |
|---------|------|--------|
| Araç yetkisi | var | var |
| `aracDurumAyarla` yalnızca ADMIN | yok | var |
| `CLOSED` için ödeme tamam | yok | var (`paidAt` veya net ≤ tahsilat) |
| Sıralı adımda `CLOSED` | herkes | ADMIN + ödeme |
| Ölü durum UI | var | yok |

---

## 3. Neden yeterli?

- Durum atlama artık yöneticiye kilitli; usta doğrudan `CLOSED` dayatamaz.  
- Teslim, fiyatlandırma/ödeme akışıyla uyumlu (`odemeKaydet` tam tahsilatta zaten `CLOSED` set eder).  
- Form güncelleme ve “sonraki adım” yolları aynı `CLOSED` kapısını paylaşır.  
- Kullanılmayan client yüzeyi kaldırıldı.

---

## 4. Düzeltme sonrası doğrulama (2026-08-15)

```
STATIC_AFTER
  admin_check=true
  payment_helper=true
  closed_gate_ayarla=true
  closed_gate_degistir=true
  guncelle_closed_gate=true
  durum_akisi_deleted=true

LOGIC_AFTER
  mechanic_CLOSED_blocked=true
  admin_CLOSED_without_payment_blocked=true
  admin_CLOSED_with_payment_allowed=true
  admin_READY_allowed=true

ARAC_DURUM_AYARLA_FIXED=YES
```

---

## 5. Durum

**Kapatıldı** — `ARAC_DURUM_AYARLA_FIXED=YES`.
