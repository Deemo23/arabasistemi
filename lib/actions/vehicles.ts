"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { verifySession } from "@/lib/dal";
import { AracEkleSemasi } from "@/lib/validations";

export type AracEkleState = { hata?: string; basari?: string } | undefined;

function metinNumaraOku(deger: FormDataEntryValue | null): number | undefined {
  if (deger === null) return undefined;
  const metin = String(deger).trim();
  if (metin === "") return undefined;
  const sayi = Number(metin.replace(",", "."));
  return Number.isFinite(sayi) ? sayi : undefined;
}

export async function aracEkle(
  _oncekiDurum: AracEkleState,
  formData: FormData
): Promise<AracEkleState> {
  const session = await verifySession();

  if (session.role !== "MECHANIC") {
    return { hata: "Sadece ustalar araç ekleyebilir." };
  }

  const dogrulanan = AracEkleSemasi.safeParse({
    plaka: formData.get("plaka"),
    marka: formData.get("marka"),
    model: formData.get("model"),
    musteriAdi: formData.get("musteriAdi"),
    kilometre: formData.get("kilometre"),
  });

  if (!dogrulanan.success) {
    return { hata: dogrulanan.error.issues[0]?.message ?? "Bilgiler geçersiz." };
  }

  const { plaka, marka, model, musteriAdi, kilometre } = dogrulanan.data;
  const fiyat = metinNumaraOku(formData.get("fiyat"));
  const iscilik = metinNumaraOku(formData.get("iscilik"));

  await prisma.vehicle.create({
    data: {
      plate: plaka,
      brand: marka,
      model,
      customerName: musteriAdi,
      mileage: kilometre,
      price: fiyat,
      labor: iscilik,
      createdById: session.userId,
      businessId: session.businessId,
    },
  });

  revalidatePath("/panel/araclarim");
  revalidatePath("/panel/araclar");
  return { basari: `${plaka} plakalı araç eklendi.` };
}

export async function aracDurumDegistir(aracId: string) {
  const session = await verifySession();

  if (session.role !== "MECHANIC") {
    return { hata: "Yetkiniz yok." };
  }

  const arac = await prisma.vehicle.findFirst({
    where: { id: aracId, createdById: session.userId },
  });

  if (!arac) {
    return { hata: "Araç bulunamadı." };
  }

  await prisma.vehicle.update({
    where: { id: aracId },
    data: { status: arac.status === "OPEN" ? "CLOSED" : "OPEN" },
  });

  revalidatePath("/panel/araclarim");
  revalidatePath("/panel/araclar");
}
