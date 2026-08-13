import { prisma } from "@/lib/prisma";

export type LogAction =
  | "ARAC_EKLENDI"
  | "ARAC_GUNCELLENDI"
  | "ARAC_SILINDI"
  | "ARAC_DURUM_DEGISTI"
  | "PARCA_EKLENDI"
  | "PARCA_SILINDI"
  | "STOK_EKLENDI"
  | "STOK_GUNCELLENDI"
  | "STOK_SILINDI"
  | "STOK_ALIM_KAYDEDILDI"
  | "TEDARIKCI_EKLENDI"
  | "TEDARIKCI_GUNCELLENDI"
  | "TEDARIKCI_SILINDI"
  | "USTA_EKLENDI"
  | "USTA_GUNCELLENDI"
  | "USTA_SILINDI";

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

export const LOG_ETIKET: Record<LogAction, string> = {
  ARAC_EKLENDI: "Araç eklendi",
  ARAC_GUNCELLENDI: "Araç güncellendi",
  ARAC_SILINDI: "Araç silindi",
  ARAC_DURUM_DEGISTI: "Araç durumu değişti",
  PARCA_EKLENDI: "Parça eklendi",
  PARCA_SILINDI: "Parça silindi",
  STOK_EKLENDI: "Stok eklendi",
  STOK_GUNCELLENDI: "Stok güncellendi",
  STOK_SILINDI: "Stok silindi",
  STOK_ALIM_KAYDEDILDI: "Stok alımı kaydedildi",
  TEDARIKCI_EKLENDI: "Tedarikçi eklendi",
  TEDARIKCI_GUNCELLENDI: "Tedarikçi güncellendi",
  TEDARIKCI_SILINDI: "Tedarikçi silindi",
  USTA_EKLENDI: "Usta eklendi",
  USTA_GUNCELLENDI: "Usta güncellendi",
  USTA_SILINDI: "Usta silindi",
};