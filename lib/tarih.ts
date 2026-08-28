const tarihSaat = new Intl.DateTimeFormat("tr-TR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

const tarihSadece = new Intl.DateTimeFormat("tr-TR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

export function tarihSaatYaz(deger: Date | string | null | undefined) {
  if (!deger) return "—";
  return tarihSaat.format(typeof deger === "string" ? new Date(deger) : deger);
}

/** Yalnızca tarih: GG.AA.YYYY */
export function tarihYaz(deger: Date | string | null | undefined) {
  if (!deger) return "—";
  return tarihSadece.format(typeof deger === "string" ? new Date(deger) : deger);
}
