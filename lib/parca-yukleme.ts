import { resolve, sep } from "path";

export const PARCA_YUKLEME_UST_LIMITI = 5 * 1024 * 1024;

const DOSYA_ADI_SEMA =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp|gif)$/;

const FOTO_URL_SEMA =
  /^\/api\/uploads\/parcalar\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp|gif)$/;

/** Prisma cuid benzeri işletme id — yol traversal engeli */
const ISLETME_ID_SEMA = /^[a-z0-9]{20,36}$/i;

const MIME_HARITASI = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
} as const;

export type ParcaResimUzantisi = keyof typeof MIME_HARITASI;

export function parcaYuklemeKlasoru() {
  return resolve(process.cwd(), "storage", "parcalar");
}

export function gecerliIsletmeId(businessId: string) {
  return ISLETME_ID_SEMA.test(businessId);
}

export function gecerliParcaDosyaAdi(dosyaAdi: string) {
  return DOSYA_ADI_SEMA.test(dosyaAdi);
}

export function gecerliParcaFotoUrl(url: string) {
  if (url.length > 120) return false;
  if (/[\s\\?#%\0]/.test(url)) return false;
  if (!FOTO_URL_SEMA.test(url)) return false;
  try {
    if (decodeURIComponent(url) !== url) return false;
  } catch {
    return false;
  }
  return true;
}

/** Render ve kayıt için: allowlist dışı adresi yok sayar. */
export function guvenliParcaFotoUrl(
  url: string | null | undefined
): string | undefined {
  if (!url) return undefined;
  const temiz = url.trim();
  return gecerliParcaFotoUrl(temiz) ? temiz : undefined;
}

export function parcaFotoUrl(dosyaAdi: string) {
  return `/api/uploads/parcalar/${dosyaAdi}`;
}

export function fotoUrlDosyaAdi(url: string) {
  const guvenli = guvenliParcaFotoUrl(url);
  if (!guvenli) return null;
  return guvenli.slice("/api/uploads/parcalar/".length);
}

/** İşletme alt klasörü: storage/parcalar/<businessId> */
export function parcaIsletmeKlasoru(businessId: string) {
  if (!gecerliIsletmeId(businessId)) return null;
  const kok = parcaYuklemeKlasoru();
  const hedef = resolve(kok, businessId);
  if (hedef !== kok && !hedef.startsWith(kok + sep)) return null;
  return hedef;
}

/** Yeni yüklemeler: işletme kapsamlı yol */
export function parcaDosyaYolu(dosyaAdi: string, businessId: string) {
  if (!gecerliParcaDosyaAdi(dosyaAdi)) return null;
  const klasor = parcaIsletmeKlasoru(businessId);
  if (!klasor) return null;
  const hedef = resolve(klasor, dosyaAdi);
  if (hedef !== klasor && !hedef.startsWith(klasor + sep)) return null;
  return hedef;
}

/** Eski düz depolama (migration öncesi dosyalar) */
export function parcaDosyaYoluDuz(dosyaAdi: string) {
  if (!gecerliParcaDosyaAdi(dosyaAdi)) return null;
  const klasor = parcaYuklemeKlasoru();
  const hedef = resolve(klasor, dosyaAdi);
  if (hedef !== klasor && !hedef.startsWith(klasor + sep)) return null;
  return hedef;
}

export function parcaIcerikTuru(dosyaAdi: string) {
  const uzanti = dosyaAdi.split(".").pop();
  if (!uzanti || !(uzanti in MIME_HARITASI)) return null;
  return MIME_HARITASI[uzanti as ParcaResimUzantisi];
}

export function resimTurunuIceriktenBul(buf: Buffer): ParcaResimUzantisi | null {
  if (buf.length < 12) return null;

  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return "jpg";
  }

  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return "png";
  }

  if (
    buf.toString("ascii", 0, 4) === "RIFF" &&
    buf.toString("ascii", 8, 12) === "WEBP"
  ) {
    return "webp";
  }

  const gifBaslik = buf.toString("ascii", 0, 6);
  if (gifBaslik === "GIF87a" || gifBaslik === "GIF89a") {
    return "gif";
  }

  return null;
}
