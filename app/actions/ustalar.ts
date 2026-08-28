"use server";

import * as z from "zod";
import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { verifyAdmin } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { OpsiyonelSifreSemasi, SifreSemasi } from "@/lib/validations";
import { logKaydet } from "@/lib/activity-log";

const UstaEkleFormSchema = z.object({
  name: z.string().trim().min(2, { error: "Adı en az 2 karakter olmalı." }),
  email: z
    .string()
    .trim()
    .min(3, { error: "Kullanıcı adı en az 3 karakter olmalı." }),
  password: SifreSemasi,
});

const UstaGuncelleFormSchema = z.object({
  name: z.string().trim().min(2, { error: "Adı en az 2 karakter olmalı." }),
  email: z
    .string()
    .trim()
    .min(3, { error: "Kullanıcı adı en az 3 karakter olmalı." }),
  password: OpsiyonelSifreSemasi,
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

  const mevcutKullanici = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });
  if (mevcutKullanici) {
    return { hata: "Bu kullanıcı adı zaten kullanılıyor." };
  }

  const hashlenmisSifre = await bcrypt.hash(password, 10);

  const yeniUsta = await prisma.user.create({
    data: {
      name,
      email,
      password: hashlenmisSifre,
      role: "MECHANIC",
      businessId: yonetici.businessId,
    },
    select: { id: true },
  });

  await logKaydet({
    businessId: yonetici.businessId,
    userId: yonetici.userId,
    userName: yonetici.name,
    action: "USTA_EKLENDI",
    entity: "User",
    entityId: yeniUsta.id,
    entityName: name,
    detail: `Kullanıcı adı: ${email}`,
  });

  revalidatePath("/panel");
  return undefined;
}

export async function ustaSil(ustaId: string) {
  const yonetici = await verifyAdmin();

  const usta = await prisma.user.findFirst({
    where: { id: ustaId, businessId: yonetici.businessId, role: "MECHANIC" },
    select: { name: true, email: true },
  });

  if (!usta) {
    throw new Error("Usta bulunamadı.");
  }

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

  await logKaydet({
    businessId: yonetici.businessId,
    userId: yonetici.userId,
    userName: yonetici.name,
    action: "USTA_SILINDI",
    entity: "User",
    entityId: ustaId,
    entityName: usta?.name,
    detail: `Kullanıcı adı: ${usta?.email ?? ""}`,
  });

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
    select: { id: true },
  });

  if (!usta) {
    return { hata: "Usta bulunamadı." };
  }

  const ayniKullaniciAdi = await prisma.user.findFirst({
    where: { email, NOT: { id: ustaId } },
    select: { id: true },
  });

  if (ayniKullaniciAdi) {
    return { hata: "Bu kullanıcı adı başka bir hesapta kullanılıyor." };
  }

  const yeniSifre = password;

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

  await logKaydet({
    businessId: yonetici.businessId,
    userId: yonetici.userId,
    userName: yonetici.name,
    action: "USTA_GUNCELLENDI",
    entity: "User",
    entityId: ustaId,
    entityName: name,
    detail: `Kullanıcı adı: ${email}${yeniSifre ? " · şifre değiştirildi" : ""}`,
  });

  revalidatePath("/panel");
  revalidatePath(`/panel/ustalar/${ustaId}`);
  return { basarili: true };
}
