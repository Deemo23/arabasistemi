"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { verifyAdmin } from "@/lib/dal";
import { UstaOlusturSemasi } from "@/lib/validations";

export type UstaEkleState = { hata?: string; basari?: string } | undefined;

export async function ustaEkle(
  _oncekiDurum: UstaEkleState,
  formData: FormData
): Promise<UstaEkleState> {
  const session = await verifyAdmin();

  const dogrulanan = UstaOlusturSemasi.safeParse({
    ad: formData.get("ad"),
    kullaniciAdi: formData.get("kullaniciAdi"),
    sifre: formData.get("sifre"),
  });

  if (!dogrulanan.success) {
    return { hata: dogrulanan.error.issues[0]?.message ?? "Bilgiler geçersiz." };
  }

  const { ad, kullaniciAdi, sifre } = dogrulanan.data;

  const mevcutKullanici = await prisma.user.findUnique({
    where: { email: kullaniciAdi },
    select: { id: true },
  });

  if (mevcutKullanici) {
    return { hata: "Bu kullanıcı adı zaten kullanılıyor." };
  }

  const hashlenmisSifre = await bcrypt.hash(sifre, 10);

  await prisma.user.create({
    data: {
      name: ad,
      email: kullaniciAdi,
      password: hashlenmisSifre,
      role: "MECHANIC",
      businessId: session.businessId,
    },
    select: { id: true },
  });

  revalidatePath("/panel/ustalar");
  return { basari: `${ad} adlı usta başarıyla eklendi.` };
}

export async function ustaSil(kullaniciId: string) {
  const session = await verifyAdmin();

  const usta = await prisma.user.findFirst({
    where: { id: kullaniciId, businessId: session.businessId, role: "MECHANIC" },
    select: { id: true },
  });

  if (!usta) {
    return { hata: "Usta bulunamadı." };
  }

  try {
    await prisma.user.delete({ where: { id: kullaniciId } });
  } catch {
    return {
      hata:
        "Bu usta silinemedi çünkü adına kayıtlı araçlar var. Önce o araçları silin veya başka bir ustaya devredin.",
    };
  }

  revalidatePath("/panel/ustalar");
  return { basari: "Usta silindi." };
}
