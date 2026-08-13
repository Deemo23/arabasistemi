"use server";

import * as z from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { verifyAdmin } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { logKaydet } from "@/lib/activity-log";

const StokFormSchema = z.object({
  name: z.string().trim().min(1, { error: "Parça adını yazın." }),
  brand: z.string().trim().optional(),
  partNo: z.string().trim().optional(),
  buyPrice: z.coerce.number().min(0, { error: "Alım fiyatını yazın." }),
  sellPrice: z.coerce.number().min(0, { error: "Satış fiyatını yazın." }),
  quantity: z.coerce.number().int().min(0, { error: "Adet 0 veya daha büyük olmalı." }),
  supplierId: z.string().trim().optional(),
  note: z.string().trim().optional(),
});

const StokAlimSchema = z.object({
  name: z.string().trim().min(1, { error: "Parça adını yazın." }),
  brand: z.string().trim().optional(),
  partNo: z.string().trim().optional(),
  buyPrice: z.coerce.number().min(0, { error: "Alım fiyatını yazın." }),
  sellPrice: z.coerce.number().min(0, { error: "Satış fiyatını yazın." }),
  quantity: z.coerce.number().int().min(1, { error: "En az 1 adet alınmalı." }),
  supplierId: z.string().trim().optional(),
  invoiceNo: z.string().trim().optional(),
  note: z.string().trim().optional(),
  purchasedAt: z.string().trim().optional(),
  existingStockId: z.string().trim().optional(),
});

export type StokFormState = { hata?: string; basarili?: boolean } | undefined;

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

  // Tedarikçi adını çek
  let tedarikciAdi: string | null = null;
  let gecerliSupplierId: string | null = supplierId || null;
  if (supplierId) {
    const tdr = await prisma.supplier.findFirst({
      where: { id: supplierId, businessId: session.businessId },
      select: { name: true },
    });
    if (tdr) tedarikciAdi = tdr.name;
    else gecerliSupplierId = null;
  }

  const stok = await prisma.stockItem.create({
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

  await logKaydet({
    businessId: session.businessId,
    userId: session.userId,
    userName: session.name,
    action: "STOK_EKLENDI",
    entity: "StockItem",
    entityId: stok.id,
    entityName: stok.name,
    detail: `Marka: ${brand || "—"}, Tedarikçi: ${tedarikciAdi || "—"}, Alım: ${data.buyPrice}₺`,
  });

  revalidatePath("/panel/stok");
  revalidatePath("/panel/uyarilar");
  revalidatePath("/panel");
  return { basarili: true };
}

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
    name,
    brand,
    partNo,
    buyPrice,
    sellPrice,
    quantity,
    supplierId,
    invoiceNo,
    note,
    purchasedAt,
    existingStockId,
  } = dogrulanmis.data;

  // Tedarikçi bilgisini çek
  let tedarikciAdi: string | null = null;
  let gecerliSupplierId: string | null = supplierId || null;
  if (supplierId) {
    const tdr = await prisma.supplier.findFirst({
      where: { id: supplierId, businessId: session.businessId },
      select: { name: true },
    });
    if (tdr) tedarikciAdi = tdr.name;
    else gecerliSupplierId = null;
  }

  const purchasedAtDate = purchasedAt ? new Date(purchasedAt) : new Date();
  if (Number.isNaN(purchasedAtDate.getTime())) {
    return { hata: "Tarih ve saat doğru değil." };
  }

  let stockItemId: string | null = null;
  let stokAdi = name;

  if (existingStockId) {
    const mevcut = await prisma.stockItem.findFirst({
      where: { id: existingStockId, businessId: session.businessId },
    });
    if (!mevcut) return { hata: "Seçilen stok bulunamadı." };

    await prisma.stockItem.update({
      where: { id: mevcut.id },
      data: {
        name,
        brand: brand || mevcut.brand || null,
        partNo: partNo || mevcut.partNo || null,
        buyPrice,
        sellPrice,
        quantity: { increment: quantity },
        supplier: tedarikciAdi || mevcut.supplier,
        supplierId: gecerliSupplierId || mevcut.supplierId,
        note: note || mevcut.note,
      },
    });
    stockItemId = mevcut.id;
    stokAdi = mevcut.name;
  } else {
    const ayniIsimli = await prisma.stockItem.findFirst({
      where: { businessId: session.businessId, name },
    });

    if (ayniIsimli) {
      await prisma.stockItem.update({
        where: { id: ayniIsimli.id },
        data: {
          brand: brand || ayniIsimli.brand || null,
          partNo: partNo || ayniIsimli.partNo || null,
          buyPrice,
          sellPrice,
          quantity: { increment: quantity },
          supplier: tedarikciAdi || ayniIsimli.supplier,
          supplierId: gecerliSupplierId || ayniIsimli.supplierId,
          note: note || ayniIsimli.note,
        },
      });
      stockItemId = ayniIsimli.id;
    } else {
      const yeni = await prisma.stockItem.create({
        data: {
          name,
          brand: brand || null,
          partNo: partNo || null,
          buyPrice,
          sellPrice,
          quantity,
          supplier: tedarikciAdi || null,
          supplierId: gecerliSupplierId,
          note: note || null,
          businessId: session.businessId,
        },
      });
      stockItemId = yeni.id;
    }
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
    entityName: stokAdi,
    detail: `${quantity} adet, ${buyPrice}₺/adet, Tedarikçi: ${tedarikciAdi || "—"}, Fatura: ${invoiceNo || "—"}`,
  });

  revalidatePath("/panel/stok");
  revalidatePath("/panel/stok-alim");
  revalidatePath("/panel/uyarilar");
  revalidatePath("/panel/ciro");
  revalidatePath("/panel");
  return { basarili: true };
}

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
    select: { id: true, name: true },
  });
  if (!mevcut) return { hata: "Stok kaydı bulunamadı." };

  const { supplierId, note, brand, partNo, ...data } = dogrulanmis.data;

  let tedarikciAdi: string | null = null;
  let gecerliSupplierId: string | null = supplierId || null;
  if (supplierId) {
    const tdr = await prisma.supplier.findFirst({
      where: { id: supplierId, businessId: session.businessId },
      select: { name: true },
    });
    if (tdr) tedarikciAdi = tdr.name;
    else gecerliSupplierId = null;
  }

  await prisma.stockItem.update({
    where: { id: stokId },
    data: {
      ...data,
      brand: brand || null,
      partNo: partNo || null,
      supplier: tedarikciAdi,
      supplierId: gecerliSupplierId,
      note: note || null,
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
    detail: `Marka: ${brand || "—"}, Tedarikçi: ${tedarikciAdi || "—"}`,
  });

  revalidatePath("/panel/stok");
  revalidatePath(`/panel/stok/${stokId}`);
  revalidatePath("/panel/uyarilar");
  revalidatePath("/panel");
  return { basarili: true };
}

export async function stokSil(stokId: string) {
  const session = await verifyAdmin();

  const stok = await prisma.stockItem.findFirst({
    where: { id: stokId, businessId: session.businessId },
    select: { name: true },
  });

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