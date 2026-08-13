"use server";

import * as z from "zod";
import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { verifyAdmin } from "@/lib/dal";
import { prisma } from "@/lib/prisma";

const UstaEkleFormSchema = z.object({
  name: z.string().trim().min(2, { error: "Adı en az 2 karakter olmalı." }),
  email: z
    .string()
    .trim()
    .min(3, { error: "Kullanıcı adı en az 3 karakter olmalı." }),
  password: z
    .string()
    .min(4, { error: "Şifre en az 4 karakter olmalı." }),
});

const UstaGuncelleFormSchema = z.object({
  name: z.string().trim().min(2, { error: "Adı en az 2 karakter olmalı." }),
  email: z
    .string()
    .trim()
    .min(3, { error: "Kullanıcı adı en az 3 karakter olmalı." }),
  password: z.string().optional(),
});

export type UstaEkleFormState =
  | {
      hata?: string;
    }
  | undefined;

export async function ustaEkle(
  _state: UstaEkleFormState,
  formData: FormData
): Promise<UstaEkleFormState> {
  const yonetici = await verifyAdmin();

  const dogrulanmis = UstaEkleFormSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!dogrulanmis.success) {
    return {
      hata: dogrulanmis.error.issues[0]?.message ?? "Bilgileri kontrol edin.",
    };
  }

  const { name, email, password } = dogrulanmis.data;

  const mevcutKullanici = await prisma.user.findUnique({ where: { email } });
  if (mevcutKullanici) {
    return { hata: "Bu kullanıcı adı zaten kullanılıyor." };
  }

  const hashlenmisSifre = await bcrypt.hash(password, 10);

  await prisma.user.create({
    data: {
      name,
      email,
      password: hashlenmisSifre,
      role: "MECHANIC",
      businessId: yonetici.businessId,
    },
  });

  revalidatePath("/panel");
  return undefined;
}

export async function ustaSil(ustaId: string) {
  const yonetici = await verifyAdmin();

  try {
    await prisma.user.delete({
      where: {
        id: ustaId,
        businessId: yonetici.businessId,
        role: "MECHANIC",
      },
    });
  } catch {
    throw new Error(
      "Bu usta silinemedi. Kayıtlı araçları olabilir, önce onları kontrol edin."
    );
  }

  revalidatePath("/panel");
}

export type UstaGuncelleFormState =
  | {
      hata?: string;
      basarili?: boolean;
    }
  | undefined;

export async function ustaGuncelle(
  ustaId: string,
  _state: UstaGuncelleFormState,
  formData: FormData
): Promise<UstaGuncelleFormState> {
  const yonetici = await verifyAdmin();

  const dogrulanmis = UstaGuncelleFormSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!dogrulanmis.success) {
    return {
      hata: dogrulanmis.error.issues[0]?.message ?? "Bilgileri kontrol edin.",
    };
  }

  const { name, email, password } = dogrulanmis.data;

  const usta = await prisma.user.findFirst({
    where: { id: ustaId, businessId: yonetici.businessId, role: "MECHANIC" },
  });

  if (!usta) {
    return { hata: "Usta bulunamadı." };
  }

  const ayniKullaniciAdi = await prisma.user.findFirst({
    where: { email, NOT: { id: ustaId } },
  });

  if (ayniKullaniciAdi) {
    return { hata: "Bu kullanıcı adı başka bir hesapta kullanılıyor." };
  }

  const yeniSifre = password?.trim();

  await prisma.user.update({
    where: { id: ustaId },
    data: {
      name,
      email,
      ...(yeniSifre
        ? {
            password: await bcrypt.hash(yeniSifre, 10),
            tokenVersion: { increment: 1 },
          }
        : {}),
    },
  });

  revalidatePath("/panel");
  revalidatePath(`/panel/ustalar/${ustaId}`);
  return { basarili: true };
}
