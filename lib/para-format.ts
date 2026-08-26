/**
 * OtoPanel — Para Formatı Yardımcıları
 *
 * KURAL: Tüm parasal değerler bu dosyadan geçmeli.
 * Bileşen içinde `new Intl.NumberFormat(...)` YAZMA.
 *
 * Standart format: ₺1.500 (binlik nokta, ondalık YOK)
 * Ondalıklı format: ₺1.500,75 (yalnızca gerektiğinde)
 */

/** Standart: ₺1.500 — ondalık gösterme */
export const formatPara = new Intl.NumberFormat("tr-TR", {
  style: "currency",
  currency: "TRY",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
}).format;

/** Ondalıklı: ₺1.500,75 — gerçek ondalık fark önemli olduğunda */
export const formatParaOndalik = new Intl.NumberFormat("tr-TR", {
  style: "currency",
  currency: "TRY",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
}).format;

/** Ham sayı, binlik ayraçlı: 1.500 (₺ işareti olmadan) */
export const formatSayi = new Intl.NumberFormat("tr-TR", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
}).format;

/**
 * Değerin 0 olup olmadığına göre renk döndürür.
 * Token sistemindeki --ot-text-muted / --ot-text-primary ile uyumlu.
 *
 * @param deger - kontrol edilecek sayı
 * @param pozitifRenk - 0'dan büyükse kullanılacak CSS değişkeni (varsayılan: --ot-text-primary)
 * @param sifirRenk   - 0'a eşit veya küçükse (varsayılan: --ot-text-muted)
 */
export function paraRengi(
  deger: number,
  pozitifRenk = "var(--ot-text-primary)",
  sifirRenk   = "var(--ot-text-muted)",
): string {
  return deger > 0 ? pozitifRenk : sifirRenk;
}

/**
 * Kâr/gider semantiği: pozitif → success, negatif → danger, sıfır → muted
 */
export function karRengi(deger: number): string {
  if (deger > 0) return "var(--ot-success)";
  if (deger < 0) return "var(--ot-danger)";
  return "var(--ot-text-muted)";
}