const tarihSaat = new Intl.DateTimeFormat("tr-TR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

export function tarihSaatYaz(deger: Date | string | null | undefined) {
  if (!deger) return "—";
  return tarihSaat.format(typeof deger === "string" ? new Date(deger) : deger);
}
