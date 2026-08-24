/**
 * Serbest plaka formatı — her ülkeden plaka kabul eder.
 * Sadece harf, rakam ve boşluk girilir; otomatik boşluk eklenmez.
 */

export function formatPlaka(ham: string): string {
  return ham.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export function normalizePlaka(plaka: string): string {
  return plaka.trim().toUpperCase();
}