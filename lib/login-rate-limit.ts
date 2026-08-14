/**
 * Giriş brute-force koruması: IP + kullanıcı adı anahtarı.
 * Sayaç Postgres'te (LoginRateLimit) — restart / çok instance paylaşılır.
 */

import { prisma } from "@/lib/prisma";

const MAX_BASARISIZ = 5;
const PENCERE_MS = 15 * 60 * 1000;
const KILIT_MS = 15 * 60 * 1000;

/** Kullanıcı yokken bile bcrypt çalışsın diye sabit dummy hash (cost 10, "dummy"). */
export const DUMMY_PASSWORD_HASH =
  "$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy";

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

export async function girisKilitliMi(
  anahtar: string,
  simdi = Date.now()
): Promise<boolean> {
  try {
    const kayit = await prisma.loginRateLimit.findUnique({
      where: { anahtar },
    });
    if (!kayit?.kilitBitis) return false;
    if (simdi < kayit.kilitBitis.getTime()) {
      const kalanSn = Math.ceil((kayit.kilitBitis.getTime() - simdi) / 1000);
      logGirisGuvenlik("Kilitli giriş denemesi reddedildi", {
        anahtar,
        sayac: kayit.sayac,
        kalanSn,
      });
      return true;
    }
    await prisma.loginRateLimit.delete({ where: { anahtar } }).catch(() => {});
    logGirisGuvenlik("Kilit süresi doldu, sayaç sıfırlandı", { anahtar });
    return false;
  } catch (e) {
    logGirisGuvenlik("Kilit kontrolü DB hatası — fail-open değil, reddet", {
      anahtar,
      hata: e instanceof Error ? e.message : "bilinmiyor",
    });
    // DB down iken brute-force'a açık kalmamak için kilitli say
    return true;
  }
}

export async function basarisizGirisKaydet(
  anahtar: string,
  simdi = Date.now()
): Promise<void> {
  try {
    await prisma.$transaction(async (tx) => {
      const mevcut = await tx.loginRateLimit.findUnique({
        where: { anahtar },
      });

      if (
        !mevcut ||
        simdi - mevcut.pencereBaslangic.getTime() > PENCERE_MS
      ) {
        await tx.loginRateLimit.upsert({
          where: { anahtar },
          create: {
            anahtar,
            sayac: 1,
            pencereBaslangic: new Date(simdi),
            kilitBitis: null,
          },
          update: {
            sayac: 1,
            pencereBaslangic: new Date(simdi),
            kilitBitis: null,
          },
        });
        logGirisGuvenlik("Başarısız giriş (1/" + MAX_BASARISIZ + ")", {
          anahtar,
        });
        return;
      }

      const sayac = mevcut.sayac + 1;
      if (sayac >= MAX_BASARISIZ) {
        await tx.loginRateLimit.update({
          where: { anahtar },
          data: {
            sayac,
            kilitBitis: new Date(simdi + KILIT_MS),
          },
        });
        logGirisGuvenlik("HESAP/IP KİLİTLENDİ (brute-force koruması)", {
          anahtar,
          sayac,
          kilitDk: KILIT_MS / 60000,
        });
        return;
      }

      await tx.loginRateLimit.update({
        where: { anahtar },
        data: { sayac },
      });
      logGirisGuvenlik(`Başarısız giriş (${sayac}/${MAX_BASARISIZ})`, {
        anahtar,
      });
    });
  } catch (e) {
    logGirisGuvenlik("Başarısız giriş kaydı DB hatası", {
      anahtar,
      hata: e instanceof Error ? e.message : "bilinmiyor",
    });
  }
}

export async function girisDenemeleriniSifirla(anahtar: string): Promise<void> {
  try {
    const silinen = await prisma.loginRateLimit.deleteMany({
      where: { anahtar },
    });
    if (silinen.count > 0) {
      logGirisGuvenlik("Başarılı giriş — sayaç/kilit temizlendi", { anahtar });
    }
  } catch (e) {
    logGirisGuvenlik("Sayaç sıfırlama DB hatası", {
      anahtar,
      hata: e instanceof Error ? e.message : "bilinmiyor",
    });
  }
}

/** Geliştirme: tüm giriş kilitlerini temizler. */
export async function tumGirisKilitleriniTemizle(): Promise<number> {
  const sonuc = await prisma.loginRateLimit.deleteMany({});
  logGirisGuvenlik("Tüm giriş kilitleri temizlendi", { adet: sonuc.count });
  return sonuc.count;
}

/** Test / teşhis: mevcut sayaç durumu (şifre içermez). */
export async function girisDenemeDurumu(
  anahtar: string,
  simdi = Date.now()
) {
  const kayit = await prisma.loginRateLimit.findUnique({
    where: { anahtar },
  });
  if (!kayit) {
    return { sayac: 0, kilitli: false, kalanMs: 0 };
  }
  const kilitli = Boolean(
    kayit.kilitBitis && simdi < kayit.kilitBitis.getTime()
  );
  return {
    sayac: kayit.sayac,
    kilitli,
    kalanMs:
      kilitli && kayit.kilitBitis
        ? kayit.kilitBitis.getTime() - simdi
        : 0,
  };
}

export const GIRIS_RATE_LIMIT = {
  maxBasarisiz: MAX_BASARISIZ,
  pencereMs: PENCERE_MS,
  kilitMs: KILIT_MS,
} as const;
