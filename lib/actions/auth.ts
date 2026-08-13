"use server";

import bcrypt from "bcryptjs";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { createSession, deleteSession } from "@/lib/session";
import { GirisSemasi } from "@/lib/validations";
import {
  DUMMY_PASSWORD_HASH,
  basarisizGirisKaydet,
  girisDenemeleriniSifirla,
  girisKilitliMi,
  girisRateLimitAnahtari,
} from "@/lib/login-rate-limit";

export type GirisState = { hata?: string } | undefined;

const HATA_GIRIS = "Kullanıcı adı veya şifre hatalı.";

async function istemciIp() {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return h.get("x-real-ip")?.trim() || "unknown";
}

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
  const anahtar = girisRateLimitAnahtari(await istemciIp(), kullaniciAdi);

  if (girisKilitliMi(anahtar)) {
    return { hata: HATA_GIRIS };
  }

  const kullanici = await prisma.user.findUnique({
    where: { email: kullaniciAdi.toLowerCase() },
  });

  const sifreDogruMu = await bcrypt.compare(
    sifre,
    kullanici?.password ?? DUMMY_PASSWORD_HASH
  );

  if (!kullanici || !sifreDogruMu) {
    basarisizGirisKaydet(anahtar);
    return { hata: HATA_GIRIS };
  }

  girisDenemeleriniSifirla(anahtar);

  await createSession({
    userId: kullanici.id,
    name: kullanici.name,
    role: kullanici.role,
    businessId: kullanici.businessId,
    tokenVersion: kullanici.tokenVersion,
  });

  redirect("/panel");
}

export async function cikisYap() {
  await deleteSession();
  redirect("/giris");
}
