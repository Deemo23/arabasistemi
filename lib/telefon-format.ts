/**
 * Türkiye cep telefonu formatı: (5XX) XXX XX XX
 * Sadece rakam kabul eder, format otomatik uygulanır.
 * Geçerli format: 10 rakam, 5 ile başlar.
 */

export function formatTelefon(ham: string): string {
  const rakamlar = ham.replace(/\D/g, "").slice(0, 10);
  if (rakamlar.length === 0) return "";
  if (rakamlar.length <= 3) return `(${rakamlar}`;
  if (rakamlar.length <= 6) return `(${rakamlar.slice(0, 3)}) ${rakamlar.slice(3)}`;
  if (rakamlar.length <= 8) return `(${rakamlar.slice(0, 3)}) ${rakamlar.slice(3, 6)} ${rakamlar.slice(6)}`;
  return `(${rakamlar.slice(0, 3)}) ${rakamlar.slice(3, 6)} ${rakamlar.slice(6, 8)} ${rakamlar.slice(8, 10)}`;
}

export function telefonGecerliMi(telefon: string): boolean {
  const rakamlar = telefon.replace(/\D/g, "");
  return rakamlar.length === 10 && rakamlar.startsWith("5");
}

export function telefonSadecaRakam(telefon: string): string {
  return telefon.replace(/\D/g, "");
}