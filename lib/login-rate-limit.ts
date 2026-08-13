/**
 * Giriş brute-force koruması: IP + kullanıcı adı anahtarı.
 * Bellek içi sayaç — tek process / localhost ve tek instance için yeterli.
 * Çok instance production'da Redis vb. ile değiştirilebilir.
 */

const MAX_BASARISIZ = 5;
const PENCERE_MS = 15 * 60 * 1000;
const KILIT_MS = 15 * 60 * 1000;

/** Kullanıcı yokken bile bcrypt çalışsın diye sabit dummy hash (cost 10, "dummy"). */
export const DUMMY_PASSWORD_HASH =
  "$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy";

type Kayit = {
  sayac: number;
  pencereBaslangic: number;
  kilitBitis?: number;
};

const denemeler = new Map<string, Kayit>();

export function girisRateLimitAnahtari(ip: string, kullaniciAdi: string) {
  return `${ip.trim() || "unknown"}:${kullaniciAdi.trim().toLowerCase()}`;
}

function logGirisGuvenlik(mesaj: string, detay?: Record<string, unknown>) {
  const zaman = new Date().toISOString();
  if (detay) {
    console.warn(`[giris-koruma ${zaman}] ${mesaj}`, detay);
  } else {
    console.warn(`[giris-koruma ${zaman}] ${mesaj}`);
  }
}

export function girisKilitliMi(anahtar: string, simdi = Date.now()): boolean {
  const kayit = denemeler.get(anahtar);
  if (!kayit?.kilitBitis) return false;
  if (simdi < kayit.kilitBitis) {
    const kalanSn = Math.ceil((kayit.kilitBitis - simdi) / 1000);
    logGirisGuvenlik("Kilitli giriş denemesi reddedildi", {
      anahtar,
      sayac: kayit.sayac,
      kalanSn,
    });
    return true;
  }
  denemeler.delete(anahtar);
  logGirisGuvenlik("Kilit süresi doldu, sayaç sıfırlandı", { anahtar });
  return false;
}

export function basarisizGirisKaydet(anahtar: string, simdi = Date.now()): void {
  const mevcut = denemeler.get(anahtar);

  if (!mevcut || simdi - mevcut.pencereBaslangic > PENCERE_MS) {
    denemeler.set(anahtar, { sayac: 1, pencereBaslangic: simdi });
    logGirisGuvenlik("Başarısız giriş (1/" + MAX_BASARISIZ + ")", { anahtar });
    return;
  }

  const sayac = mevcut.sayac + 1;
  if (sayac >= MAX_BASARISIZ) {
    denemeler.set(anahtar, {
      sayac,
      pencereBaslangic: mevcut.pencereBaslangic,
      kilitBitis: simdi + KILIT_MS,
    });
    logGirisGuvenlik("HESAP/IP KİLİTLENDİ (brute-force koruması)", {
      anahtar,
      sayac,
      kilitDk: KILIT_MS / 60000,
    });
    return;
  }

  denemeler.set(anahtar, {
    sayac,
    pencereBaslangic: mevcut.pencereBaslangic,
    kilitBitis: mevcut.kilitBitis,
  });
  logGirisGuvenlik(`Başarısız giriş (${sayac}/${MAX_BASARISIZ})`, { anahtar });
}

export function girisDenemeleriniSifirla(anahtar: string): void {
  if (denemeler.has(anahtar)) {
    logGirisGuvenlik("Başarılı giriş — sayaç/kilit temizlendi", { anahtar });
  }
  denemeler.delete(anahtar);
}

/** Geliştirme: tüm giriş kilitlerini temizler (örn. admin test sonrası). */
export function tumGirisKilitleriniTemizle(): number {
  const n = denemeler.size;
  denemeler.clear();
  logGirisGuvenlik("Tüm giriş kilitleri temizlendi", { adet: n });
  return n;
}

/** Test / teşhis: mevcut sayaç durumu (şifre içermez). */
export function girisDenemeDurumu(anahtar: string, simdi = Date.now()) {
  const kayit = denemeler.get(anahtar);
  if (!kayit) {
    return { sayac: 0, kilitli: false, kalanMs: 0 };
  }
  const kilitli = Boolean(kayit.kilitBitis && simdi < kayit.kilitBitis);
  return {
    sayac: kayit.sayac,
    kilitli,
    kalanMs: kilitli && kayit.kilitBitis ? kayit.kilitBitis - simdi : 0,
  };
}

export const GIRIS_RATE_LIMIT = {
  maxBasarisiz: MAX_BASARISIZ,
  pencereMs: PENCERE_MS,
  kilitMs: KILIT_MS,
} as const;
