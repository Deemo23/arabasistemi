DELETE FROM "ActivityLog" WHERE entity IN ('Vehicle','Part','StockItem','StockPurchase','Supplier');
DELETE FROM "Part";
DELETE FROM "Vehicle";
DELETE FROM "StockPurchase";
DELETE FROM "StockItem";
DELETE FROM "Supplier";
DELETE FROM "Invoice";
DELETE FROM "InvoiceItem";