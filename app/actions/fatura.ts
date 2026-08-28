"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { verifyAdmin } from "@/lib/dal";
import { z } from "zod";
import { logKaydet } from "@/lib/activity-log";

const FaturaSchema = z.object({
  invoiceNo: z.string().optional(),
  issuer: z.string().min(1, "Faturayı kesen zorunlu"),
  date: z.string().min(1, "Tarih zorunlu"),
  note: z.string().optional(),
  items: z.string().min(1, "En az bir kalem gerekli"),
});

export type FaturaFormState = { hata?: string; basarili?: boolean } | undefined;

export async function faturaEkle(
  _state: FaturaFormState,
  formData: FormData
): Promise<FaturaFormState> {
  const session = await verifyAdmin();

  const raw = {
    invoiceNo: formData.get("invoiceNo") as string,
    issuer: formData.get("issuer") as string,
    date: formData.get("date") as string,
    note: formData.get("note") as string,
    items: formData.get("items") as string,
  };

  const parsed = FaturaSchema.safeParse(raw);
  if (!parsed.success) {
    return { hata: parsed.error.issues[0]?.message ?? "Bilgileri kontrol edin." };
  }

  let items: { description: string; amount: number }[];
  try {
    items = JSON.parse(parsed.data.items);
    if (!Array.isArray(items) || items.length === 0) {
      return { hata: "En az bir kalem ekleyin" };
    }
    for (const item of items) {
      if (!item.description?.trim()) return { hata: "Kalem açıklaması boş olamaz" };
      if (!item.amount || item.amount <= 0) return { hata: "Kalem tutarı 0'dan büyük olmalı" };
    }
  } catch {
    return { hata: "Kalem verisi geçersiz" };
  }

  const fatura = await prisma.invoice.create({
    data: {
      businessId: session.businessId,
      invoiceNo: parsed.data.invoiceNo || null,
      issuer: parsed.data.issuer,
      date: new Date(parsed.data.date),
      note: parsed.data.note || null,
      items: {
        create: items.map((item) => ({
          description: item.description.trim(),
          amount: item.amount,
        })),
      },
    },
    select: { id: true },
  });

  const toplamTutar = items.reduce((t, i) => t + i.amount, 0);

  await logKaydet({
    businessId: session.businessId,
    userId: session.userId,
    userName: session.name,
    action: "FATURA_EKLENDI",
    entity: "Invoice",
    entityId: fatura.id,
    entityName: parsed.data.issuer,
    detail: `${parsed.data.invoiceNo ? `No: ${parsed.data.invoiceNo} · ` : ""}Toplam: ${toplamTutar} TL · ${items.length} kalem`,
  });

  revalidatePath("/panel/faturalar");
  revalidatePath("/panel/ciro");
  return { basarili: true };
}

export async function faturaSil(faturaId: string): Promise<void> {
  const session = await verifyAdmin();

  const fatura = await prisma.invoice.findFirst({
    where: { id: faturaId, businessId: session.businessId },
    select: { id: true, issuer: true, invoiceNo: true },
  });

  if (!fatura) return;

  await prisma.invoice.delete({
    where: { id: faturaId, businessId: session.businessId },
  });

  await logKaydet({
    businessId: session.businessId,
    userId: session.userId,
    userName: session.name,
    action: "FATURA_SILINDI",
    entity: "Invoice",
    entityId: faturaId,
    entityName: fatura.issuer,
    detail: fatura.invoiceNo ? `No: ${fatura.invoiceNo}` : undefined,
  });

  revalidatePath("/panel/faturalar");
  revalidatePath("/panel/ciro");
}