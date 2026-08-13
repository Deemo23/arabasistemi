"use server";

import * as z from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { verifySession } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { guvenliParcaFotoUrl } from "@/lib/parca-yukleme";
import { guvenlikLogKaydet } from "@/lib/activity-log";
import type { Prisma } from "@/app/generated/prisma/client";

const AracEkleFormSchema = z.object({
  plate: z.string().trim().min(2, { error: "Plakayı yazın." }),
  brand: z.string().trim().min(1, { error: "Markayı yazın." }),
  model: z.string().trim().min(1, { error: "Modeli yazın." }),
  customerName: z.string().trim().min(1, { error: "Müşteri adını yazın." }),
  mileage: z.coerce.number().int().min(0, { error: "Kilometreyi yazın." }),
  price: z.string().optional(),
  labor: z.string().optional(),
  mechanicId: z.string().optional(),
});

export type AracEkleFormState =
  | {
      hata?: string;
    }
  | undefined;

export async function aracEkle(
  _state: AracEkleFormState,
  formData: FormData
): Promise<AracEkleFormState> {
  const session = await verifySession();

  const dogrulanmis = AracEkleFormSchema.safeParse({
    plate: formData.get("plate"),
    brand: formData.get("brand"),
    model: formData.get("model"),
    customerName: formData.get("customerName"),
    mileage: formData.get("mileage"),
    price: formData.get("price") ?? undefined,
    labor: formData.get("labor") ?? undefined,
    mechanicId: formData.get("mechanicId") ?? undefined,
  });

  if (!dogrulanmis.success) {
    return {
      hata: dogrulanmis.error.issues[0]?.message ?? "Bilgileri kontrol edin.",
    };
  }

  const { plate, brand, model, customerName, mileage, price, labor } =
    dogrulanmis.data;
  let createdById = session.userId;
  if (session.role === "ADMIN") {
    try {
      createdById = await adminIcinUstaIdBul(
        session.businessId,
        dogrulanmis.data.mechanicId
      );
    } catch {
      return { hata: "Araç için bir usta seçin." };
    }
  }

  if (paraHatasiVar(price) || paraHatasiVar(labor)) {
    return { hata: "Fiyat ve işçilik alanlarına sadece sayı yazın." };
  }

  const arac = await prisma.vehicle.create({
    data: {
      plate: plate.toUpperCase(),
      brand,
      model,
      customerName,
      mileage,
      price: paraDegerineCevir(price),
      labor: paraDegerineCevir(labor),
      createdById,
      businessId: session.businessId,
    },
  });

  revalidatePath("/panel");
  revalidatePath("/panel/araclar");
  redirect(`/panel/araclar/${arac.id}`);
}

async function aracVeYetkiKontrol(aracId: string) {
  const session = await verifySession();

  const arac = await prisma.vehicle.findUnique({ where: { id: aracId } });

  if (
    !arac ||
    arac.businessId !== session.businessId ||
    (session.role !== "ADMIN" && arac.createdById !== session.userId)
  ) {
    await guvenlikLogKaydet({
      businessId: session.businessId,
      userId: session.userId,
      userName: session.name,
      action: "YETKI_REDDI",
      entityId: aracId,
      entityName: arac?.plate ?? "bilinmeyen-arac",
      detail: !arac
        ? "Araç bulunamadı veya erişim reddedildi"
        : arac.businessId !== session.businessId
          ? "Farklı işletmeye ait araca erişim denemesi"
          : "Usta, kendisine ait olmayan araca erişim denemesi",
    });
    throw new Error("Bu araca erişim yetkiniz yok.");
  }

  return { session, arac };
}

const paraAlaniSchema = z
  .string()
  .optional()
  .refine((deger) => !deger || /^\d+([.,]\d{1,2})?$/.test(deger), {
    error: "Sadece sayı yazın (örn: 1500).",
  })
  .transform((deger) => deger?.replace(",", "."));

const AracGuncelleFormSchema = z.object({
  plate: z.string().trim().min(2, { error: "Plakayı yazın." }),
  brand: z.string().trim().min(1, { error: "Markayı yazın." }),
  model: z.string().trim().min(1, { error: "Modeli yazın." }),
  customerName: z.string().trim().min(1, { error: "Müşteri adını yazın." }),
  mileage: z.coerce.number().int().min(0),
  status: z.enum(["OPEN", "WAITING_PARTS", "IN_REPAIR", "READY", "CLOSED"]),
  price: paraAlaniSchema,
  labor: paraAlaniSchema,
  mechanicId: z.string().optional(),
});

export type AracGuncelleFormState = { hata?: string; basarili?: boolean } | undefined;

export async function aracGuncelle(
  aracId: string,
  _state: AracGuncelleFormState,
  formData: FormData
): Promise<AracGuncelleFormState> {
  const { session } = await aracVeYetkiKontrol(aracId);

  const dogrulanmis = AracGuncelleFormSchema.safeParse({
    plate: formData.get("plate"),
    brand: formData.get("brand"),
    model: formData.get("model"),
    customerName: formData.get("customerName"),
    mileage: formData.get("mileage"),
    status: formData.get("status"),
    price: formData.get("price"),
    labor: formData.get("labor"),
    mechanicId: formData.get("mechanicId") ?? undefined,
  });

  if (!dogrulanmis.success) {
    return {
      hata: dogrulanmis.error.issues[0]?.message ?? "Bilgileri kontrol edin.",
    };
  }

  const { plate, brand, model, customerName, mileage, status, price, labor } =
    dogrulanmis.data;
  const createdById =
    session.role === "ADMIN"
      ? await adminIcinUstaIdBul(
          session.businessId,
          dogrulanmis.data.mechanicId
        ).catch((hata) => {
          return hata instanceof Error ? undefined : undefined;
        })
      : undefined;

  if (session.role === "ADMIN" && !createdById) {
    return { hata: "Aracı bağlamak için bir usta seçin." };
  }

  await prisma.vehicle.update({
    where: { id: aracId },
    data: {
      plate: plate.toUpperCase(),
      brand,
      model,
      customerName,
      mileage,
      status,
      price: price ? price : null,
      labor: labor ? labor : null,
      ...(createdById ? { createdById } : {}),
    },
  });

  revalidatePath(`/panel/araclar/${aracId}`);
  revalidatePath("/panel");
  revalidatePath("/panel/araclar");
  return { basarili: true };
}

export async function aracDurumAyarla(aracId: string, status: string) {
  await aracVeYetkiKontrol(aracId);

  const izinli = ["OPEN", "WAITING_PARTS", "IN_REPAIR", "READY", "CLOSED"];
  if (!izinli.includes(status)) {
    throw new Error("Geçersiz durum.");
  }

  await prisma.vehicle.update({
    where: { id: aracId },
    data: { status: status as "OPEN" | "WAITING_PARTS" | "IN_REPAIR" | "READY" | "CLOSED" },
  });

  revalidatePath(`/panel/araclar/${aracId}`);
  revalidatePath("/panel");
  revalidatePath("/panel/araclar");
}

export async function aracDurumDegistir(aracId: string) {
  const { arac } = await aracVeYetkiKontrol(aracId);
  const siralama = ["OPEN", "WAITING_PARTS", "IN_REPAIR", "READY", "CLOSED"] as const;
  const index = siralama.indexOf(arac.status as (typeof siralama)[number]);
  const sonraki = siralama[Math.min(index + 1, siralama.length - 1)];

  await prisma.vehicle.update({
    where: { id: aracId },
    data: { status: sonraki },
  });

  revalidatePath(`/panel/araclar/${aracId}`);
  revalidatePath("/panel");
  revalidatePath("/panel/araclar");
}

export type ParcaEkleFormState = { hata?: string } | undefined;

export async function parcaEkle(
  aracId: string,
  _state: ParcaEkleFormState,
  formData: FormData
): Promise<ParcaEkleFormState> {
  const { session } = await aracVeYetkiKontrol(aracId);
  const stockItemId = String(formData.get("stockItemId") ?? "").trim();
  const stoktanDus = formData.get("stoktanDus") === "on";
  const photoUrlHam = String(formData.get("photoUrl") ?? "").trim();
  const photoUrl = guvenliParcaFotoUrl(photoUrlHam);
  if (photoUrlHam && !photoUrl) {
    await guvenlikLogKaydet({
      businessId: session.businessId,
      userId: session.userId,
      userName: session.name,
      action: "UPLOAD_REDDI",
      entityId: aracId,
      entityName: "parca-foto-url",
      detail: "İzin verilmeyen fotoğraf adresi reddedildi",
    });
    return { hata: "Fotoğraf adresi geçersiz." };
  }
  const numara = String(formData.get("number") ?? "").trim().slice(0, 100) || undefined;
  const marka = String(formData.get("brand") ?? "").trim().slice(0, 100) || undefined;
  const parcaTuru = String(formData.get("partType") ?? "").trim().slice(0, 100) || undefined;
  const supplierId = String(formData.get("supplierId") ?? "").trim() || undefined;

  // Tedarikçi doğrula
  let gecerliSupplierId: string | undefined;
  if (supplierId) {
    const tdr = await prisma.supplier.findFirst({
      where: { id: supplierId, businessId: session.businessId },
      select: { id: true },
    });
    if (tdr) gecerliSupplierId = tdr.id;
  }

  if (stockItemId) {
    // Belirli bir stok satırı seçildi
    const stok = await prisma.stockItem.findFirst({
      where: { id: stockItemId, businessId: session.businessId },
    });
    if (!stok) return { hata: "Stok parçası bulunamadı." };

    const ortakData = {
      name: stok.name,
      number: numara ?? stok.partNo ?? undefined,
      brand: marka ?? stok.brand ?? undefined,
      partType: parcaTuru ?? undefined,
      supplierId: gecerliSupplierId ?? stok.supplierId ?? undefined,
      photoUrl: photoUrl ?? undefined,
      buyPrice: stok.buyPrice,
      sellPrice: stok.sellPrice,
    };

    if (stoktanDus) {
      // Eğer parça no varsa: aynı parça no'ya sahip en stoklu satırdan düş
      if (stok.partNo) {
        const enStoklu = await prisma.stockItem.findFirst({
          where: {
            businessId: session.businessId,
            partNo: stok.partNo,
            quantity: { gt: 0 },
          },
          orderBy: { quantity: "desc" },
        });
        if (!enStoklu) return { hata: "Bu parça numarasına ait stok kalmamış." };
        try {
          await prisma.$transaction(async (tx) => {
            await stokSatirindanBirDus(tx, {
              id: enStoklu.id,
              businessId: session.businessId,
            });
            await tx.part.create({
              data: {
                ...ortakData,
                supplierId: gecerliSupplierId ?? enStoklu.supplierId ?? undefined,
                stockItemId: enStoklu.id,
                vehicleId: aracId,
              },
            });
          });
        } catch (e) {
          if (e instanceof StokYokError) {
            return { hata: e.message };
          }
          throw e;
        }
      } else {
        // Parça no yoksa sadece seçilen satırdan atomik düş
        try {
          await prisma.$transaction(async (tx) => {
            await stokSatirindanBirDus(tx, {
              id: stok.id,
              businessId: session.businessId,
            });
            await tx.part.create({
              data: { ...ortakData, stockItemId: stok.id, vehicleId: aracId },
            });
          });
        } catch (e) {
          if (e instanceof StokYokError) {
            return { hata: e.message };
          }
          throw e;
        }
      }
    } else {
      await prisma.part.create({
        data: { ...ortakData, vehicleId: aracId },
      });
    }

    revalidatePath(`/panel/araclar/${aracId}`);
    revalidatePath("/panel/stok");
    revalidatePath("/panel/uyarilar");
    revalidatePath("/panel");
    return undefined;
  }

  // Stoktan seçilmedi — elle yazıldı
  const ad = String(formData.get("name") ?? "").trim().slice(0, 100);
  if (!ad) return { hata: "Parça adını yazın." };

  // Parça no ile eşleşen stok var mı?
  if (stoktanDus && numara) {
    const eslesen = await prisma.stockItem.findFirst({
      where: {
        businessId: session.businessId,
        partNo: numara,
        quantity: { gt: 0 },
      },
      orderBy: { quantity: "desc" },
    });
    if (eslesen) {
      try {
        await prisma.$transaction(async (tx) => {
          await stokSatirindanBirDus(tx, {
            id: eslesen.id,
            businessId: session.businessId,
          });
          await tx.part.create({
            data: {
              name: ad,
              number: numara,
              brand: marka ?? undefined,
              partType: parcaTuru ?? undefined,
              supplierId: gecerliSupplierId ?? undefined,
              photoUrl: photoUrl ?? undefined,
              stockItemId: eslesen.id,
              vehicleId: aracId,
            },
          });
        });
      } catch (e) {
        if (e instanceof StokYokError) {
          return { hata: e.message };
        }
        throw e;
      }

      revalidatePath(`/panel/araclar/${aracId}`);
      revalidatePath("/panel/stok");
      revalidatePath("/panel/uyarilar");
      revalidatePath("/panel");
      return undefined;
    }
  }

  await prisma.part.create({
    data: {
      name: ad,
      number: numara ?? undefined,
      brand: marka ?? undefined,
      partType: parcaTuru ?? undefined,
      supplierId: gecerliSupplierId ?? undefined,
      photoUrl: photoUrl ?? undefined,
      vehicleId: aracId,
    },
  });

  revalidatePath(`/panel/araclar/${aracId}`);
  revalidatePath("/panel/stok");
  revalidatePath("/panel/uyarilar");
  revalidatePath("/panel");
  return undefined;
}

export async function parcaSil(aracId: string, parcaId: string) {
  await aracVeYetkiKontrol(aracId);

  const parca = await prisma.part.findFirst({
    where: { id: parcaId, vehicleId: aracId },
  });
  if (!parca) return;

  await prisma.$transaction([
    prisma.part.delete({ where: { id: parca.id } }),
    ...(parca.stockItemId
      ? [
          prisma.stockItem.update({
            where: { id: parca.stockItemId },
            data: { quantity: { increment: 1 } },
          }),
        ]
      : []),
  ]);

  revalidatePath(`/panel/araclar/${aracId}`);
  revalidatePath("/panel/stok");
  revalidatePath("/panel/uyarilar");
  revalidatePath("/panel");
}

export async function aracSil(aracId: string) {
  const { session } = await aracVeYetkiKontrol(aracId);

  await prisma.vehicle.delete({
    where: { id: aracId },
  });

  revalidatePath("/panel");
  revalidatePath("/panel/araclar");

  if (session.role === "ADMIN") {
    redirect("/panel/araclar");
  }

  redirect("/panel");
}

class StokYokError extends Error {
  constructor(message = "Bu parça stokta kalmamış.") {
    super(message);
    this.name = "StokYokError";
  }
}

/** quantity > 0 koşuluyla atomik düşüm; yarışta ikinci istek count=0 alır. */
async function stokSatirindanBirDus(
  tx: Prisma.TransactionClient,
  args: { id: string; businessId: string }
) {
  const dusum = await tx.stockItem.updateMany({
    where: {
      id: args.id,
      businessId: args.businessId,
      quantity: { gt: 0 },
    },
    data: { quantity: { decrement: 1 } },
  });
  if (dusum.count !== 1) {
    throw new StokYokError();
  }
}

function paraDegerineCevir(deger: string | undefined) {
  const temizDeger = deger?.trim().replace(",", ".");
  if (!temizDeger) return null;
  return temizDeger;
}

function paraHatasiVar(deger: string | undefined) {
  const temizDeger = deger?.trim();
  return Boolean(temizDeger && !/^\d+([.,]\d{1,2})?$/.test(temizDeger));
}

async function adminIcinUstaIdBul(businessId: string, mechanicId?: string) {
  if (!mechanicId) {
    throw new Error("Araç için bir usta seçin.");
  }

  const usta = await prisma.user.findFirst({
    where: { id: mechanicId, businessId, role: "MECHANIC" },
    select: { id: true },
  });

  if (!usta) {
    throw new Error("Seçilen usta bulunamadı.");
  }

  return usta.id;
}

