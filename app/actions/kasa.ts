"use server";

import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { revalidatePath } from "next/cache";

const KasaFormSchema = z.object({
  customerName: z.string().optional(),
  description: z.string().optional(),
  amount: z.coerce.number().min(0.01, { message: "Tutar zorunludur." }),
  paymentMethod: z.enum(["NAKIT", "HAVALE"], { message: "Ödeme yöntemi seçin." }),
});

export type KasaFormState = { hata?: string; basarili?: boolean } | undefined;

export async function kasaKaydet(
  _state: KasaFormState,
  formData: FormData
): Promise<KasaFormState> {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") return { hata: "Yetkisiz erişim." };

  const dogrulanmis = KasaFormSchema.safeParse({
    customerName: formData.get("customerName") || undefined,
    description: formData.get("description") || undefined,
    amount: formData.get("amount"),
    paymentMethod: formData.get("paymentMethod"),
  });

  if (!dogrulanmis.success) {
    return { hata: dogrulanmis.error.issues[0]?.message ?? "Bilgileri kontrol edin." };
  }

  const { customerName, description, amount, paymentMethod } = dogrulanmis.data;

  await prisma.cashSale.create({
    data: {
      businessId: session.businessId,
      customerName: customerName?.toUpperCase().trim() || null,
      description: description?.toUpperCase().trim() || null,
      amount,
      paymentMethod,
    },
  });

  revalidatePath("/panel/kasa-musteri");
  revalidatePath("/panel/ciro");
  return { basarili: true };
}

export async function kasaSil(id: string): Promise<void> {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") return;

  await prisma.cashSale.delete({
    where: { id, businessId: session.businessId },
  });

  revalidatePath("/panel/kasa-musteri");
  revalidatePath("/panel/ciro");
}