-- Parcalar (araclarla cascade silinir ama garantiye alalim)
DELETE FROM "Part";
-- Araclar
DELETE FROM "Vehicle";
-- Stok alimlari
DELETE FROM "StockPurchase";
-- Stok kalemleri
DELETE FROM "StockItem";
-- Tedarikçiler
DELETE FROM "Supplier";
-- Ustalar (mechanic rollü)
DELETE FROM "User" WHERE role = 'MECHANIC';
-- Islem gecmisi
DELETE FROM "ActivityLog";