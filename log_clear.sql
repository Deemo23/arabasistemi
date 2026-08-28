-- Parcalar (araclarla cascade silinir ama garantiye alalim)
DELETE FROM "Part";
-- Araclar
DELETE FROM "Vehicle";
-- Stok alimlari
DELETE FROM "StockPurchase";
-- Stok kalemleri
DELETE FROM "StockItem";
-- Islem gecmisi
DELETE FROM "ActivityLog";
-- Tedarikçiler ve Ustalar KORUNUR