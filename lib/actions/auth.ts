"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { createSession, deleteSession } from "@/lib/session";
import { GirisSemasi } from "@/lib/validations";

export type GirisState = { hata?: string } | undefined;

export async function girisYap(
  _oncekiDurum: GirisState,
  formData: FormData
): Promise<GirisState> {
  const dogrulanan = GirisSemasi.safeParse({
    kullaniciAdi: formData.get("kullaniciAdi"),
    sifre: formData.get("sifre"),
  });

  if (!dogrulanan.success) {
    return { hata: "Kullanıcı adı ve şifre gereklidir." };
  }

  const { kullaniciAdi, sifre } = dogrulanan.data;

  const kullanici = await prisma.user.findUnique({
    where: { email: kullaniciAdi.toLowerCase() },
  });

  if (!kullanici) {
    return { hata: "Kullanıcı adı veya şifre hatalı." };
  }

  const sifreDogruMu = await bcrypt.compare(sifre, kullanici.password);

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
