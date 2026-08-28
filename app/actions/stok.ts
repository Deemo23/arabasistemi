"use server";

import * as z from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { verifyAdmin } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { logKaydet } from "@/lib/activity-log";

// ── Şemalar ──────────────────────────────────────────────────────────────────

const buyukHarf = (s: string) => s.toUpperCase().trim();

const StokFormSchema = z.object({
  name: z.string().trim().min(1, { error: "Parça adını yazın." }).transform(buyukHarf),
  brand: z.string().trim().transform(buyukHarf).optional(),
  partNo: z.string().trim().transform(buyukHarf).optional(),
  buyPrice: z.coerce.number().min(0, { error: "Alım fiyatını yazın." }),
  sellPrice: z.coerce.number().min(0, { error: "Satış fiyatını yazın." }),
  quantity: z.coerce.number().int().min(0, { error: "Adet 0 veya daha büyük olmalı." }),
  supplierId: z.string().trim().optional(),
  note: z.string().trim().transform(buyukHarf).optional(),
});

const StokAlimSchema = z.object({
  name: z.string().trim().min(1, { error: "Parça adını yazın." }).transform(buyukHarf),
  brand: z.string().trim().transform(buyukHarf).optional(),
  partNo: z.string().trim().transform(buyukHarf).optional(),
  buyPrice: z.coerce.number().min(0, { error: "Alım fiyatını yazın." }),
  sellPrice: z.coerce.number().min(0, { error: "Satış fiyatını yazın." }),
  quantity: z.coerce.number().int().min(1, { error: "En az 1 adet alınmalı." }),
  supplierId: z.string().trim().optional(),
  invoiceNo: z.string().trim().transform(buyukHarf).optional(),
  note: z.string().trim().transform(buyukHarf).optional(),
  purchasedAt: z.string().trim().optional(),
  existingStockId: z.string().trim().optional(),
});

export type StokFormState = { hata?: string; basarili?: boolean } | undefined;

// ── Yardımcılar ──────────────────────────────────────────────────────────────

async function tedarikciCoz(businessId: string, supplierId?: string) {
  if (!supplierId) return { tedarikciAdi: null, gecerliSupplierId: null };
  const tdr = await prisma.supplier.findFirst({
    where: { id: supplierId, businessId },
    select: { name: true },
  });
  if (!tdr) return { tedarikciAdi: null, gecerliSupplierId: null };
  return { tedarikciAdi: tdr.name, gecerliSupplierId: supplierId };
}

// ── Stok Ekle (yeni kalem — benzersiz ad+partNo+tedarikçi kombinasyonu) ──────

export async function stokEkle(
  _state: StokFormState,
  formData: FormData
): Promise<StokFormState> {
  const session = await verifyAdmin();
  const dogrulanmis = StokFormSchema.safeParse({
    name: formData.get("name"),
    brand: formData.get("brand") || undefined,
    partNo: formData.get("partNo") || undefined,
    buyPrice: formData.get("buyPrice"),
    sellPrice: formData.get("sellPrice"),
    quantity: formData.get("quantity"),
    supplierId: formData.get("supplierId") || undefined,
    note: formData.get("note") || undefined,
  });
  if (!dogrulanmis.success) {
    return { hata: dogrulanmis.error.issues[0]?.message ?? "Bilgileri kontrol edin." };
  }

  const { supplierId, note, brand, partNo, ...data } = dogrulanmis.data;
  const { tedarikciAdi, gecerliSupplierId } = await tedarikciCoz(session.businessId, supplierId);

  // findFirst + create/update: nullable alanlar compound unique'te upsert'i desteklemiyor
  const mevcut = await prisma.stockItem.findFirst({
    where: {
      businessId: session.businessId,
      name: data.name,
      partNo: partNo ?? null,
      supplierId: gecerliSupplierId ?? null,
    },
  });

  let stok;
  if (mevcut) {
    stok = await prisma.stockItem.update({
      where: { id: mevcut.id },
      data: {
        brand: brand || null,
        buyPrice: data.buyPrice,
        sellPrice: data.sellPrice,
        quantity: { increment: data.quantity },
        note: note || null,
      },
    });
  } else {
    stok = await prisma.stockItem.create({
      data: {
        ...data,
        brand: brand || null,
        partNo: partNo || null,
        supplier: tedarikciAdi,
        supplierId: gecerliSupplierId,
        note: note || null,
        businessId: session.businessId,
      },
    });
  }

  await logKaydet({
    businessId: session.businessId,
    userId: session.userId,
    userName: session.name,
    action: "STOK_EKLENDI",
    entity: "StockItem",
    entityId: stok.id,
    entityName: stok.name,
    detail: `Marka: ${brand || "—"}, No: ${partNo || "—"}, Tedarikçi: ${tedarikciAdi || "—"}, Alım: ${data.buyPrice}₺`,
  });

  revalidatePath("/panel/stok");
  revalidatePath("/panel/uyarilar");
  revalidatePath("/panel");
  return { basarili: true };
}

// ── Stok Alımı Kaydet ────────────────────────────────────────────────────────

export async function stokAlimiKaydet(
  _state: StokFormState,
  formData: FormData
): Promise<StokFormState> {
  const session = await verifyAdmin();
  const dogrulanmis = StokAlimSchema.safeParse({
    name: formData.get("name"),
    brand: formData.get("brand") || undefined,
    partNo: formData.get("partNo") || undefined,
    buyPrice: formData.get("buyPrice"),
    sellPrice: formData.get("sellPrice"),
    quantity: formData.get("quantity"),
    supplierId: formData.get("supplierId") || undefined,
    invoiceNo: formData.get("invoiceNo") || undefined,
    note: formData.get("note") || undefined,
    purchasedAt: formData.get("purchasedAt") || undefined,
    existingStockId: formData.get("existingStockId") || undefined,
  });
  if (!dogrulanmis.success) {
    return { hata: dogrulanmis.error.issues[0]?.message ?? "Bilgileri kontrol edin." };
  }

  const {
    name, brand, partNo, buyPrice, sellPrice, quantity,
    supplierId, invoiceNo, note, purchasedAt, existingStockId,
  } = dogrulanmis.data;

  const { tedarikciAdi, gecerliSupplierId } = await tedarikciCoz(session.businessId, supplierId);

  const purchasedAtDate = purchasedAt ? new Date(purchasedAt) : new Date();
  if (Number.isNaN(purchasedAtDate.getTime())) {
    return { hata: "Tarih ve saat doğru değil." };
  }

  let stockItemId: string;

  if (existingStockId) {
    // Belirli bir stok satırı seçildi — yalnızca fiyat/miktar/tedarikçi güncellenir
    // name, brand, partNo mevcut değerleri korunur (kimlik bozulmasını önler)
    const mevcut = await prisma.stockItem.findFirst({
      where: { id: existingStockId, businessId: session.businessId },
    });
    if (!mevcut) return { hata: "Seçilen stok bulunamadı." };

    await prisma.stockItem.update({
      where: { id: mevcut.id },
      data: {
        buyPrice,
        sellPrice,
        quantity: { increment: quantity },
        // null gelirse mevcut değeri koru; null yerine açık silme istenmiyorsa bu davranış kasıtlı
        supplier: tedarikciAdi !== null ? tedarikciAdi : mevcut.supplier,
        supplierId: gecerliSupplierId !== undefined ? gecerliSupplierId : mevcut.supplierId,
        note: note !== undefined ? (note || null) : mevcut.note,
        // name, brand, partNo: kasıtlı olarak mevcut değerlerde bırakılır
      },
    });
    stockItemId = mevcut.id;
  } else {
    // Unique kombinasyona göre upsert: (businessId, name, partNo, supplierId)
    const mevcutAlim = await prisma.stockItem.findFirst({
      where: {
        businessId: session.businessId,
        name,
        partNo: partNo ?? null,
        supplierId: gecerliSupplierId ?? null,
      },
    });

    let stok;
    if (mevcutAlim) {
      stok = await prisma.stockItem.update({
        where: { id: mevcutAlim.id },
        data: {
          brand: brand || mevcutAlim.brand,
          buyPrice,
          sellPrice,
          quantity: { increment: quantity },
          supplier: tedarikciAdi || mevcutAlim.supplier,
          note: note || mevcutAlim.note,
        },
      });
    } else {
      stok = await prisma.stockItem.create({
        data: {
          name,
          brand: brand || null,
          partNo: partNo || null,
          buyPrice,
          sellPrice,
          quantity,
          supplier: tedarikciAdi,
          supplierId: gecerliSupplierId,
          note: note || null,
          businessId: session.businessId,
        },
      });
    }
    stockItemId = stok.id;
  }

  const alim = await prisma.stockPurchase.create({
    data: {
      stockItemId,
      supplierId: gecerliSupplierId,
      name,
      brand: brand || null,
      buyPrice,
      sellPrice,
      quantity,
      supplier: tedarikciAdi,
      invoiceNo: invoiceNo || null,
      note: note || null,
      purchasedAt: purchasedAtDate,
      businessId: session.businessId,
    },
  });

  await logKaydet({
    businessId: session.businessId,
    userId: session.userId,
    userName: session.name,
    action: "STOK_ALIM_KAYDEDILDI",
    entity: "StockPurchase",
    entityId: alim.id,
    entityName: name,
    detail: `${quantity} adet, ${buyPrice}₺/adet, Tedarikçi: ${tedarikciAdi || "—"}, Fatura: ${invoiceNo || "—"}`,
  });

  revalidatePath("/panel/stok");
  revalidatePath("/panel/stok-alim");
  revalidatePath("/panel/uyarilar");
  revalidatePath("/panel/ciro");
  revalidatePath("/panel");
  return { basarili: true };
}

// ── Stok Güncelle ────────────────────────────────────────────────────────────

export async function stokGuncelle(
  stokId: string,
  _state: StokFormState,
  formData: FormData
): Promise<StokFormState> {
  const session = await verifyAdmin();
  const dogrulanmis = StokFormSchema.safeParse({
    name: formData.get("name"),
    brand: formData.get("brand") || undefined,
    partNo: formData.get("partNo") || undefined,
    buyPrice: formData.get("buyPrice"),
    sellPrice: formData.get("sellPrice"),
    quantity: formData.get("quantity"),
    supplierId: formData.get("supplierId") || undefined,
    note: formData.get("note") || undefined,
  });
  if (!dogrulanmis.success) {
    return { hata: dogrulanmis.error.issues[0]?.message ?? "Bilgileri kontrol edin." };
  }

  const mevcut = await prisma.stockItem.findFirst({
    where: { id: stokId, businessId: session.businessId },
    select: { id: true, name: true, quantity: true },
  });
  if (!mevcut) return { hata: "Stok kaydı bulunamadı." };

  // quantity'yi spread'den ayır — envanter düzeltmesi olduğu için kasıtlı set edilir
  // ama diğer alanlardan bağımsız güncellenmeli (race condition riskini minimize eder)
  const { supplierId, note, brand, partNo, quantity, ...kalanData } = dogrulanmis.data;
  const { tedarikciAdi, gecerliSupplierId } = await tedarikciCoz(session.businessId, supplierId);

  const quantityDegisti = quantity !== mevcut.quantity;

  await prisma.stockItem.update({
    where: { id: stokId, businessId: session.businessId },
    data: {
      ...kalanData,
      brand: brand || null,
      partNo: partNo || null,
      supplier: tedarikciAdi,
      supplierId: gecerliSupplierId,
      note: note || null,
      // Quantity yalnızca değiştiyse güncellenir; aynıysa dokunulmaz
      ...(quantityDegisti ? { quantity } : {}),
    },
  });

  await logKaydet({
    businessId: session.businessId,
    userId: session.userId,
    userName: session.name,
    action: "STOK_GUNCELLENDI",
    entity: "StockItem",
    entityId: stokId,
    entityName: mevcut.name,
    detail: [
      `Marka: ${brand || "—"}`,
      `No: ${partNo || "—"}`,
      `Tedarikçi: ${tedarikciAdi || "—"}`,
      quantityDegisti ? `Adet düzeltme: ${mevcut.quantity} → ${quantity}` : null,
    ].filter(Boolean).join(", "),
  });

  revalidatePath("/panel/stok");
  revalidatePath(`/panel/stok/${stokId}`);
  revalidatePath("/panel/uyarilar");
  revalidatePath("/panel");
  return { basarili: true };
}

// ── Stok Sil ─────────────────────────────────────────────────────────────────

export async function stokSil(stokId: string) {
  const session = await verifyAdmin();

  const stok = await prisma.stockItem.findFirst({
    where: { id: stokId, businessId: session.businessId },
    select: { name: true },
  });

  if (!stok) {
    throw new Error("Stok kalemi bulunamadı.");
  }

  await prisma.stockItem.delete({
    where: { id: stokId, businessId: session.businessId },
  });

  await logKaydet({
    businessId: session.businessId,
    userId: session.userId,
    userName: session.name,
    action: "STOK_SILINDI",
    entity: "StockItem",
    entityId: stokId,
    entityName: stok?.name ?? stokId,
  });

  revalidatePath("/panel/stok");
  revalidatePath("/panel/uyarilar");
  revalidatePath("/panel");
  redirect("/panel/stok");
}