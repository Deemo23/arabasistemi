/**
 * Türk plakası formatı: İL(2 rakam) HARFLER(1-3 harf) SAYILAR(2-4 rakam)
 * Örnekler: "34 ABC 123", "06 A 1234", "34 AB 12"
 *
 * Kullanıcı yazarken otomatik boşluk ekler ve yanlış karakter girişini engeller.
 */

export function formatPlaka(ham: string): string {
  // Sadece harf ve rakam bırak, büyük harfe çevir
  const temiz = ham.toUpperCase().replace(/[^A-Z0-9İÜÖÇŞĞ]/g, "");

  // Türkçe harfleri Latin karşılığına çevir (plakada kullanılmaz ama kullanıcı yazabilir)
  const latin = temiz
    .replace(/İ/g, "I")
    .replace(/Ü/g, "U")
    .replace(/Ö/g, "O")
    .replace(/Ç/g, "C")
    .replace(/Ş/g, "S")
    .replace(/Ğ/g, "G");

  // İl kodu: ilk 2 rakam
  const ilKodu = latin.slice(0, 2).replace(/[^0-9]/g, "");

  // Harf grubu: sonraki 1-3 harf
  const kalanHarflerden = latin.slice(ilKodu.length);
  const harfGrubu = kalanHarflerden.slice(0, 3).replace(/[^A-Z]/g, "");

  // Sayı grubu: sonraki 2-4 rakam
  const kalanSayidan = kalanHarflerden.slice(harfGrubu.length);
  const sayiGrubu = kalanSayidan.slice(0, 4).replace(/[^0-9]/g, "");

  // Birleştir
  let sonuc = ilKodu;
  if (harfGrubu.length > 0) sonuc += " " + harfGrubu;
  if (sayiGrubu.length > 0) sonuc += " " + sayiGrubu;

  return sonuc;
}

/**
 * Formatlı plakayı DB'ye kaydetmeden önce normalize eder (boşlukları temizler).
 * Kullanım: server action'da form değerini normalize etmek için.
 */
export function normalizePlaka(plaka: string): string {
  return plaka.trim().toUpperCase();
}