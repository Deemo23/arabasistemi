export const ARAC_DURUMLARI = [
  "OPEN",
  "WAITING_PARTS",
  "IN_REPAIR",
  "READY",
  "CLOSED",
] as const;

export type AracDurum = (typeof ARAC_DURUMLARI)[number];

export const ARAC_DURUM_ETIKET: Record<AracDurum, string> = {
  OPEN: "Kayıt alındı",
  WAITING_PARTS: "Parça bekliyor",
  IN_REPAIR: "Tamirde",
  READY: "Hazır",
  CLOSED: "Teslim edildi",
};

export function aracDurumEtiketi(durum: string) {
  return ARAC_DURUM_ETIKET[durum as AracDurum] ?? durum;
}
