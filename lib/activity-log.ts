import { prisma } from "@/lib/prisma";

export type LogAction =
  | "ARAC_EKLENDI"
  | "ARAC_GUNCELLENDI"
  | "ARAC_SILINDI"
  | "ARAC_DURUM_DEGISTI"
  | "ARAC_BITTI"
  | "ARAC_FIYATLANDIRILDI"
  | "ARAC_ODEME_ALINDI"
  | "PARCA_EKLENDI"
  | "PARCA_SILINDI"
  | "PARCA_FIYAT_GUNCELLENDI"
  | "STOK_EKLENDI"
  | "STOK_GUNCELLENDI"
  | "STOK_SILINDI"
  | "STOK_ALIM_KAYDEDILDI"
  | "TEDARIKCI_EKLENDI"
  | "TEDARIKCI_GUNCELLENDI"
  | "TEDARIKCI_SILINDI"
  | "TEDARIKCI_BORC_ODENDI"
  | "USTA_EKLENDI"
  | "USTA_GUNCELLENDI"
  | "USTA_SILINDI"
  | "FATURA_EKLENDI"
  | "FATURA_SILINDI"
  | "GIRIS_BASARISIZ"
  | "GIRIS_KILITLI"
  | "YETKI_REDDI"
  | "UPLOAD_REDDI"
  | "SIFRE_DEGISTIRILDI";

export type GuvenlikAksiyon =
  | "GIRIS_BASARISIZ"
  | "GIRIS_KILITLI"
  | "YETKI_REDDI"
  | "UPLOAD_REDDI"
  | "SIFRE_DEGISTIRILDI";

/** Güvenlik / denetim olayları — İşlem Geçmişi’nden ayrı listelenir. */
export const GUVENLIK_AKSIYONLARI: readonly GuvenlikAksiyon[] = [
  "GIRIS_BASARISIZ",
  "GIRIS_KILITLI",
  "YETKI_REDDI",
  "UPLOAD_REDDI",
  "SIFRE_DEGISTIRILDI",
] as const;

export function guvenlikAksiyonuMu(action: string): action is GuvenlikAksiyon {
  return (GUVENLIK_AKSIYONLARI as readonly string[]).includes(action);
}

export async function logKaydet({
  businessId,
  userId,
  userName,
  action,
  entity,
  entityId,
  entityName,
  detail,
}: {
  businessId: string;
  userId?: string;
  userName?: string;
  action: LogAction;
  entity: string;
  entityId?: string;
  entityName?: string;
  detail?: string;
}) {
  try {
    await prisma.activityLog.create({
      data: {
        businessId,
        userId: userId ?? null,
        userName: userName ?? null,
        action,
        entity,
        entityId: entityId ?? null,
        entityName: entityName ?? null,
        detail: detail ?? null,
      },
    });
  } catch {
    // Log hatası ana işlemi engellemez
  }
}

/**
 * Güvenlik olayı yazar. Şifre / token / ham cookie asla detail’e konmamalı.
 * detail yalnızca IP, neden, hedef id gibi zararsız metin olmalı.
 */
export async function guvenlikLogKaydet({
  businessId,
  userId,
  userName,
  action,
  entityId,
  entityName,
  detail,
}: {
  businessId: string;
  userId?: string;
  userName?: string;
  action: GuvenlikAksiyon;
  entityId?: string;
  entityName?: string;
  detail?: string;
}) {
  await logKaydet({
    businessId,
    userId,
    userName,
    action,
    entity: "Security",
    entityId,
    entityName,
    detail,
  });
}

export const LOG_ETIKET: Record<LogAction, string> = {
  ARAC_EKLENDI: "Araç eklendi",
  ARAC_GUNCELLENDI: "Araç güncellendi",
  ARAC_SILINDI: "Araç silindi",
  ARAC_DURUM_DEGISTI: "Araç durumu değişti",
  ARAC_BITTI: "Araç bitirildi",
  ARAC_FIYATLANDIRILDI: "Araç fiyatlandırıldı",
  ARAC_ODEME_ALINDI: "Araç ödemesi alındı",
  PARCA_EKLENDI: "Parça eklendi",
  PARCA_SILINDI: "Parça silindi",
  PARCA_FIYAT_GUNCELLENDI: "Parça fiyatı güncellendi",
  STOK_EKLENDI: "Stok eklendi",
  STOK_GUNCELLENDI: "Stok güncellendi",
  STOK_SILINDI: "Stok silindi",
  STOK_ALIM_KAYDEDILDI: "Stok alımı kaydedildi",
  TEDARIKCI_EKLENDI: "Tedarikçi eklendi",
  TEDARIKCI_GUNCELLENDI: "Tedarikçi güncellendi",
  TEDARIKCI_SILINDI: "Tedarikçi silindi",
  TEDARIKCI_BORC_ODENDI: "Tedarikçi borç ödemesi",
  USTA_EKLENDI: "Usta eklendi",
  USTA_GUNCELLENDI: "Usta güncellendi",
  USTA_SILINDI: "Usta silindi",
  FATURA_EKLENDI: "Fatura eklendi",
  FATURA_SILINDI: "Fatura silindi",
  GIRIS_BASARISIZ: "Başarısız giriş denemesi",
  GIRIS_KILITLI: "Kilitliyken giriş denemesi",
  YETKI_REDDI: "Yetkisiz erişim denemesi",
  UPLOAD_REDDI: "Dosya yükleme reddedildi",
  SIFRE_DEGISTIRILDI: "Şifre değiştirildi",
};

/** Panelde gösterilecek kısa açıklama (salt okunur güvenlik listesi). */
export const GUVENLIK_ACIKLAMA: Record<GuvenlikAksiyon, string> = {
  GIRIS_BASARISIZ:
    "Yanlış kullanıcı adı veya şifre ile giriş denenmiş. Şifre kayda yazılmaz.",
  GIRIS_KILITLI:
    "Çok fazla hatalı denemeden sonra hesap/IP kilitliyken tekrar giriş denenmiş.",
  YETKI_REDDI:
    "Oturum açık bir kullanıcı, yetkisi olmadığı bir araca veya kayda erişmeye çalışmış.",
  UPLOAD_REDDI:
    "Parça fotoğrafı yüklemesi güvenlik veya dosya kuralları nedeniyle reddedilmiş.",
  SIFRE_DEGISTIRILDI:
    "Kullanıcı kendi şifresini başarıyla değiştirdi.",
};
