"use server";

import * as z from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { verifyAdmin } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { logKaydet } from "@/lib/activity-log";

const buyukHarf = (s: string) => s.toUpperCase().trim();

const TedarikciSchema = z.object({
  name: z.string().trim().min(1, { error: "Tedarikçi adını yazın." }).transform(buyukHarf),
  phone: z.string().trim().optional(),
  email: z.string().trim().optional(),
  address: z.string().trim().transform(buyukHarf).optional(),
  note: z.string().trim().transform(buyukHarf).optional(),
});

export type TedarikciFormState = { hata?: string; basarili?: boolean } | undefined;

export async function tedarikciEkle(
  _state: TedarikciFormState,
  formData: FormData
): Promise<TedarikciFormState> {
  const session = await verifyAdmin();
  const dogrulanmis = TedarikciSchema.safeParse({
    name: formData.get("name"),
    phone: formData.get("phone") || undefined,
    email: formData.get("email") || undefined,
    address: formData.get("address") || undefined,
    note: formData.get("note") || undefined,
  });

  if (!dogrulanmis.success) {
    return { hata: dogrulanmis.error.issues[0]?.message ?? "Bilgileri kontrol edin." };
  }

  const { name, phone, email, address, note } = dogrulanmis.data;

  const t = await prisma.supplier.create({
    data: {
      name,
      phone: phone || null,
      email: email || null,
      address: address || null,
      note: note || null,
      businessId: session.businessId,
    },
  });

  await logKaydet({
    businessId: session.businessId,
    userId: session.userId,
    userName: session.name,
    action: "TEDARIKCI_EKLENDI",
    entity: "Supplier",
    entityId: t.id,
    entityName: t.name,
  });

  revalidatePath("/panel/tedarikciler");
  return { basarili: true };
}

export async function tedarikciGuncelle(
  tedarikciId: string,
  _state: TedarikciFormState,
  formData: FormData
): Promise<TedarikciFormState> {
  const session = await verifyAdmin();
  const dogrulanmis = TedarikciSchema.safeParse({
    name: formData.get("name"),
    phone: formData.get("phone") || undefined,
    email: formData.get("email") || undefined,
    address: formData.get("address") || undefined,
    note: formData.get("note") || undefined,
  });

  if (!dogrulanmis.success) {
    return { hata: dogrulanmis.error.issues[0]?.message ?? "Bilgileri kontrol edin." };
  }

  const mevcut = await prisma.supplier.findFirst({
    where: { id: tedarikciId, businessId: session.businessId },
  });
  if (!mevcut) return { hata: "Tedarikçi bulunamadı." };

  const { name, phone, email, address, note } = dogrulanmis.data;

  await prisma.supplier.update({
    where: { id: tedarikciId },
    data: {
      name,
      phone: phone || null,
      email: email || null,
      address: address || null,
      note: note || null,
    },
  });

  await logKaydet({
    businessId: session.businessId,
    userId: session.userId,
    userName: session.name,
    action: "TEDARIKCI_GUNCELLENDI",
    entity: "Supplier",
    entityId: tedarikciId,
    entityName: name,
  });

  revalidatePath("/panel/tedarikciler");
  revalidatePath(`/panel/tedarikciler/${tedarikciId}`);
  return { basarili: true };
}

export async function tedarikciSil(tedarikciId: string) {
  const session = await verifyAdmin();

  const t = await prisma.supplier.findFirst({
    where: { id: tedarikciId, businessId: session.businessId },
    select: { name: true },
  });

  await prisma.supplier.delete({
    where: { id: tedarikciId, businessId: session.businessId },
  });

  await logKaydet({
    businessId: session.businessId,
    userId: session.userId,
    userName: session.name,
    action: "TEDARIKCI_SILINDI",
    entity: "Supplier",
    entityId: tedarikciId,
    entityName: t?.name ?? tedarikciId,
  });

  revalidatePath("/panel/tedarikciler");
  redirect("/panel/tedarikciler");
}