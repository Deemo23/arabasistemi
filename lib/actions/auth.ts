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
import { guvenlikLogKaydet } from "@/lib/activity-log";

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

/** Bilinen hesap için güvenlik logu; şifre yazılmaz. */
async function basarisizGirisGuvenlikLogu(opts: {
  email: string;
  ip: string;
  action: "GIRIS_BASARISIZ" | "GIRIS_KILITLI";
  neden: string;
}) {
  const hedef = await prisma.user.findUnique({
    where: { email: opts.email.toLowerCase() },
    select: { id: true, name: true, businessId: true, email: true },
  });
  if (!hedef) return;

  await guvenlikLogKaydet({
    businessId: hedef.businessId,
    userId: hedef.id,
    userName: hedef.name,
    action: opts.action,
    entityId: hedef.id,
    entityName: hedef.email,
    detail: `IP: ${opts.ip} · ${opts.neden}`,
  });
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
  const ip = await istemciIp();
  const anahtar = girisRateLimitAnahtari(ip, kullaniciAdi);

  if (girisKilitliMi(anahtar)) {
    // Yanıt süresini şişirmemek için log await edilmez
    void basarisizGirisGuvenlikLogu({
      email: kullaniciAdi,
      ip,
      action: "GIRIS_KILITLI",
      neden: "Hesap veya IP geçici olarak kilitli",
    });
    return { hata: HATA_GIRIS };
  }

  const kullanici = await prisma.user.findUnique({
    where: { email: kullaniciAdi.toLowerCase() },
  });

  // Kullanıcı yoksa da dummy hash ile compare — zamanlama hizası
  const sifreDogruMu = await bcrypt.compare(
    sifre,
    kullanici?.password ?? DUMMY_PASSWORD_HASH
  );

  if (!kullanici || !sifreDogruMu) {
    basarisizGirisKaydet(anahtar);
    if (kullanici) {
      void guvenlikLogKaydet({
        businessId: kullanici.businessId,
        userId: kullanici.id,
        userName: kullanici.name,
        action: "GIRIS_BASARISIZ",
        entityId: kullanici.id,
        entityName: kullanici.email,
        detail: `IP: ${ip} · Yanlış şifre`,
      });
    }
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
