"use server";

import * as z from "zod";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { createSession, deleteSession } from "@/lib/session";
import { verifySession } from "@/lib/dal";
import {
  DUMMY_PASSWORD_HASH,
  basarisizGirisKaydet,
  girisDenemeleriniSifirla,
  girisKilitliMi,
  girisRateLimitAnahtari,
} from "@/lib/login-rate-limit";
import { SifreSemasi } from "@/lib/validations";
import { guvenlikLogKaydet } from "@/lib/activity-log";
import { istemciIp } from "@/lib/istemci-ip";

const GirisFormSchema = z.object({
  email: z.string().trim().min(1, { error: "Kullanıcı adını yazın." }),
  password: z.string().min(1, { error: "Şifreyi yazın." }),
});

export type GirisFormState =
  | {
      hata?: string;
    }
  | undefined;

const HATA_GIRIS = "Kullanıcı adı veya şifre hatalı.";

async function basarisizGirisGuvenlikLogu(opts: {
  email: string;
  ip: string;
  action: "GIRIS_BASARISIZ" | "GIRIS_KILITLI";
  neden: string;
}) {
  const hedef = await prisma.user.findUnique({
    where: { email: opts.email },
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
  const ip = await istemciIp();
  const anahtar = girisRateLimitAnahtari(ip, email);

  if (await girisKilitliMi(anahtar)) {
    await basarisizGirisGuvenlikLogu({
      email,
      ip,
      action: "GIRIS_KILITLI",
      neden: "Hesap veya IP geçici olarak kilitli",
    }).catch((e) => console.error("[auth] GIRIS_KILITLI log hatası:", e));
    return { hata: HATA_GIRIS };
  }

  const kullanici = await prisma.user.findUnique({
    where: { email },
  });

  // Kullanıcı yoksa da dummy hash ile compare — zamanlama hizası
  const sifreDogruMu = await bcrypt.compare(
    password,
    kullanici?.password ?? DUMMY_PASSWORD_HASH
  );

  if (!kullanici || !sifreDogruMu) {
    await basarisizGirisKaydet(anahtar);
    if (kullanici) {
      guvenlikLogKaydet({
        businessId: kullanici.businessId,
        userId: kullanici.id,
        userName: kullanici.name,
        action: "GIRIS_BASARISIZ",
        entityId: kullanici.id,
        entityName: kullanici.email,
        detail: `IP: ${ip} · Yanlış şifre`,
      }).catch((e) => console.error("[auth] GIRIS_BASARISIZ log hatası:", e));
    } else {
      // Bilinmeyen email — businessId olmadan DB'ye yazılamaz; konsola kayıt
      console.warn(`[giris-koruma ${new Date().toISOString()}] Bilinmeyen email ile giriş denemesi`, {
        email,
        ip,
        neden: "Kullanıcı bulunamadı",
      });
    }
    return { hata: HATA_GIRIS };
  }

  await girisDenemeleriniSifirla(anahtar);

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

const SifreDegistirSchema = z.object({
  eskiSifre: z.string().min(1, { error: "Eski şifreyi yazın." }),
  yeniSifre: SifreSemasi,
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

  const guncellenen = await prisma.user.update({
    where: { id: session.userId },
    data: {
      password: await bcrypt.hash(dogrulanmis.data.yeniSifre, 10),
      tokenVersion: { increment: 1 },
    },
    select: {
      id: true,
      name: true,
      role: true,
      businessId: true,
      tokenVersion: true,
    },
  });

  await createSession({
    userId: guncellenen.id,
    name: guncellenen.name,
    role: guncellenen.role,
    businessId: guncellenen.businessId,
    tokenVersion: guncellenen.tokenVersion,
  });

  void guvenlikLogKaydet({
    businessId: guncellenen.businessId,
    userId: guncellenen.id,
    userName: guncellenen.name,
    action: "SIFRE_DEGISTIRILDI",
    entityId: guncellenen.id,
    entityName: guncellenen.name,
    detail: "Kullanıcı kendi şifresini değiştirdi",
  });

  return { basarili: true };
}
