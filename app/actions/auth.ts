"use server";

import * as z from "zod";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { createSession, deleteSession } from "@/lib/session";
import { verifySession } from "@/lib/dal";

const GirisFormSchema = z.object({
  email: z.string().trim().min(1, { error: "Kullanıcı adını yazın." }),
  password: z.string().min(1, { error: "Şifreyi yazın." }),
});

export type GirisFormState =
  | {
      hata?: string;
    }
  | undefined;

export async function girisYap(
  _state: GirisFormState,
  formData: FormData
): Promise<GirisFormState> {
  const dogrulanmis = GirisFormSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!dogrulanmis.success) {
    return { hata: "Kullanıcı adı ve şifreyi doğru girin." };
  }

  const { email, password } = dogrulanmis.data;

  const kullanici = await prisma.user.findUnique({
    where: { email },
  });

  if (!kullanici) {
    return { hata: "Kullanıcı adı veya şifre hatalı." };
  }

  const sifreDogruMu = await bcrypt.compare(password, kullanici.password);

  if (!sifreDogruMu) {
    return { hata: "Kullanıcı adı veya şifre hatalı." };
  }

  await createSession({
    userId: kullanici.id,
    name: kullanici.name,
    role: kullanici.role,
    businessId: kullanici.businessId,
  });

  redirect("/panel");
}

export async function cikisYap() {
  await deleteSession();
  redirect("/giris");
}

const SifreDegistirSchema = z.object({
  eskiSifre: z.string().min(1, { error: "Eski şifreyi yazın." }),
  yeniSifre: z.string().min(6, { error: "Yeni şifre en az 6 karakter olmalı." }),
});

export type SifreDegistirState =
  | {
      hata?: string;
      basarili?: boolean;
    }
  | undefined;

export async function sifreDegistir(
  _state: SifreDegistirState,
  formData: FormData
): Promise<SifreDegistirState> {
  const session = await verifySession();
  const dogrulanmis = SifreDegistirSchema.safeParse({
    eskiSifre: formData.get("eskiSifre"),
    yeniSifre: formData.get("yeniSifre"),
  });

  if (!dogrulanmis.success) {
    return {
      hata: dogrulanmis.error.issues[0]?.message ?? "Bilgileri kontrol edin.",
    };
  }

  const kullanici = await prisma.user.findUnique({
    where: { id: session.userId },
  });
  if (!kullanici) return { hata: "Kullanıcı bulunamadı." };

  const eskiSifreDogru = await bcrypt.compare(
    dogrulanmis.data.eskiSifre,
    kullanici.password
  );
  if (!eskiSifreDogru) return { hata: "Eski şifre hatalı." };

  await prisma.user.update({
    where: { id: session.userId },
    data: { password: await bcrypt.hash(dogrulanmis.data.yeniSifre, 10) },
  });

  return { basarili: true };
}
