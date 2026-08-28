"use server";

import * as z from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { verifySession } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { guvenliParcaFotoUrl } from "@/lib/parca-yukleme";
import { guvenlikLogKaydet, logKaydet } from "@/lib/activity-log";
import type { Prisma } from "@/app/generated/prisma/client";

const AracEkleFormSchema = z.object({
  plate: z.string().trim().min(2, { error: "Plakayı yazın." }),
  brand: z.string().trim().min(1, { error: "Markayı yazın." }),
  model: z.string().trim().min(1, { error: "Modeli yazın." }),
  customerName: z.string().trim().min(1, { error: "Müşteri adını yazın." }),
  customerPhone: z.string().optional(),
  note: z.string().optional(),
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

export type PlateSorguSonucu = {
  brand: string;
  model: string;
  customerName: string;
  customerPhone: string | null;
} | null;

export async function plateSorgula(plate: string): Promise<PlateSorguSonucu> {
  const session = await verifySession();
  if (!plate.trim()) return null;
  return prisma.vehicle.findFirst({
    where: { plate: plate.toUpperCase().trim(), businessId: session.businessId },
    orderBy: { createdAt: "desc" },
    select: { brand: true, model: true, customerName: true, customerPhone: true },
  });
}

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
    customerPhone: formData.get("customerPhone") ?? undefined,
    note: formData.get("note") ?? undefined,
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

  const { plate, brand, model, customerName, customerPhone, note, mileage, price, labor } =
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

  // Usta hesapları fiyat/işçilik giremez — formda görünmese bile sunucuda yok sayılır
  const ustaMi = session.role === "MECHANIC";

  const arac = await prisma.vehicle.create({
    data: {
      plate: plate.toUpperCase().trim(),
      brand: brand.toUpperCase().trim(),
      model: model.toUpperCase().trim(),
      customerName: customerName.toUpperCase().trim(),
      customerPhone: customerPhone?.trim() || null,
      note: note?.trim().toUpperCase() || null,
      mileage,
      price: ustaMi ? null : paraDegerineCevir(price),
      labor: ustaMi ? null : paraDegerineCevir(labor),
      createdById,
      businessId: session.businessId,
    },
  });

  await logKaydet({
    businessId: session.businessId,
    userId: session.userId,
    userName: session.name,
    action: "ARAC_EKLENDI",
    entity: "Vehicle",
    entityId: arac.id,
    entityName: arac.plate,
    detail: `${brand} ${model} · ${customerName}`,
  });

  revalidatePath("/panel");
  revalidatePath("/panel/araclar");
  redirect(`/panel/araclar/${arac.id}`);
}

async function aracVeYetkiKontrol(aracId: string) {
  const session = await verifySession();

  // businessId DB seviyesinde filtre — farklı işletme araçlarına IDOR koruması
  const arac = await prisma.vehicle.findFirst({
    where: {
      id: aracId,
      businessId: session.businessId,
    },
  });

  if (!arac) {
    await guvenlikLogKaydet({
      businessId: session.businessId,
      userId: session.userId,
      userName: session.name,
      action: "YETKI_REDDI",
      entityId: aracId,
      entityName: "bilinmeyen-arac",
      detail: "Araç bulunamadı veya farklı işletmeye ait araca erişim denemesi",
    });
    throw new Error("Bu araca erişim yetkiniz yok.");
  }

  if (session.role !== "ADMIN" && arac.createdById !== session.userId) {
    await guvenlikLogKaydet({
      businessId: session.businessId,
      userId: session.userId,
      userName: session.name,
      action: "YETKI_REDDI",
      entityId: aracId,
      entityName: arac.plate,
      detail: "Usta, kendisine ait olmayan araca erişim denemesi",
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
  customerPhone: z.string().optional(),
  note: z.string().optional(),
  mileage: z.coerce.number().int().min(0),
  status: z.enum(["OPEN", "WAITING_PARTS", "IN_REPAIR", "READY", "CLOSED"]).optional(),
  price: paraAlaniSchema,
  labor: paraAlaniSchema,
  mechanicId: z.string().optional(),
});

export type AracGuncelleFormState = { hata?: string; basarili?: boolean } | undefined;

// Usta yalnızca temel araç bilgilerini düzenleyebilir (fiyat/işçilik/durum yok)
const UstaAracGuncelleSchema = z.object({
  plate: z.string().trim().min(2, { error: "Plakayı yazın." }),
  brand: z.string().trim().min(1, { error: "Markayı yazın." }),
  model: z.string().trim().min(1, { error: "Modeli yazın." }),
  customerName: z.string().trim().min(1, { error: "Müşteri adını yazın." }),
  customerPhone: z.string().optional(),
  note: z.string().optional(),
  mileage: z.coerce.number().int().min(0),
});

export async function aracGuncelle(
  aracId: string,
  _state: AracGuncelleFormState,
  formData: FormData
): Promise<AracGuncelleFormState> {
  const { session, arac } = await aracVeYetkiKontrol(aracId);

  if (session.role === "MECHANIC") {
    const dogrulanmis = UstaAracGuncelleSchema.safeParse({
      plate: formData.get("plate"),
      brand: formData.get("brand"),
      model: formData.get("model"),
      customerName: formData.get("customerName"),
      customerPhone: formData.get("customerPhone") ?? undefined,
      note: formData.get("note") ?? undefined,
      mileage: formData.get("mileage"),
    });

    if (!dogrulanmis.success) {
      return {
        hata: dogrulanmis.error.issues[0]?.message ?? "Bilgileri kontrol edin.",
      };
    }

    const { plate, brand, model, customerName, customerPhone, note, mileage } = dogrulanmis.data;

    await prisma.vehicle.update({
      where: { id: aracId },
      data: {
        plate: plate.toUpperCase().trim(),
        brand: brand.toUpperCase().trim(),
        model: model.toUpperCase().trim(),
        customerName: customerName.toUpperCase().trim(),
        customerPhone: customerPhone?.trim() || null,
        note: note?.trim().toUpperCase() || null,
        mileage,
      },
    });

    await logKaydet({
      businessId: session.businessId,
      userId: session.userId,
      userName: session.name,
      action: "ARAC_GUNCELLENDI",
      entity: "Vehicle",
      entityId: aracId,
      entityName: plate.toUpperCase(),
      detail: `${brand} ${model} · ${customerName}`,
    });

    revalidatePath(`/panel/araclar/${aracId}`);
    revalidatePath("/panel");
    revalidatePath("/panel/araclar");
    return { basarili: true };
  }

  const dogrulanmis = AracGuncelleFormSchema.safeParse({
    plate: formData.get("plate"),
    brand: formData.get("brand"),
    model: formData.get("model"),
    customerName: formData.get("customerName"),
    customerPhone: formData.get("customerPhone") ?? undefined,
    note: formData.get("note") ?? undefined,
    mileage: formData.get("mileage"),
    status: formData.get("status") ?? undefined,
    price: formData.get("price") ?? undefined,
    labor: formData.get("labor") ?? undefined,
    mechanicId: formData.get("mechanicId") ?? undefined,
  });

  if (!dogrulanmis.success) {
    const ilkHata = dogrulanmis.error.issues[0];
    const alan = ilkHata?.path?.join(".") ?? "";
    const mesaj = ilkHata?.message ?? "Bilgileri kontrol edin.";
    return { hata: alan ? `${alan}: ${mesaj}` : mesaj };
  }

  const { plate, brand, model, customerName, customerPhone, note, mileage, status, price, labor } =
    dogrulanmis.data;
  let createdById: string | undefined = undefined;
  if (session.role === "ADMIN") {
    try {
      createdById = await adminIcinUstaIdBul(
        session.businessId,
        dogrulanmis.data.mechanicId
      );
    } catch (hata) {
      console.error("[aracGuncelle] adminIcinUstaIdBul hatası:", hata);
    }
    if (!createdById) {
      return { hata: "Aracı bağlamak için bir usta seçin." };
    }
  }

  const gecerliStatus = status ?? arac.status;

  if (gecerliStatus === "CLOSED" && !aracOdemeTamamMi(arac)) {
    return { hata: "Ödeme tamamlanmadan araç teslim edildi yapılamaz." };
  }

  await prisma.vehicle.update({
    where: { id: aracId },
    data: {
      plate: plate.toUpperCase().trim(),
      brand: brand.toUpperCase().trim(),
      model: model.toUpperCase().trim(),
      customerName: customerName.toUpperCase().trim(),
      customerPhone: customerPhone?.trim() || null,
      note: note?.trim().toUpperCase() || null,
      mileage,
      status: gecerliStatus,
      price: price ? price : null,
      labor: labor ? labor : null,
      ...(createdById ? { createdById } : {}),
    },
  });

  await logKaydet({
    businessId: session.businessId,
    userId: session.userId,
    userName: session.name,
    action: "ARAC_GUNCELLENDI",
    entity: "Vehicle",
    entityId: aracId,
    entityName: plate.toUpperCase(),
    detail: `${brand} ${model} · ${customerName}`,
  });

  revalidatePath(`/panel/araclar/${aracId}`);
  revalidatePath("/panel");
  revalidatePath("/panel/araclar");
  return { basarili: true };
}

export async function aracDurumAyarla(aracId: string, status: string) {
  const { session, arac } = await aracVeYetkiKontrol(aracId);

  if (session.role !== "ADMIN") {
    throw new Error("Yalnızca yönetici araç durumunu ayarlayabilir.");
  }

  const izinli = ["OPEN", "WAITING_PARTS", "IN_REPAIR", "READY", "CLOSED"] as const;
  if (!izinli.includes(status as (typeof izinli)[number])) {
    throw new Error("Geçersiz durum.");
  }

  if (status === "CLOSED" && !aracOdemeTamamMi(arac)) {
    throw new Error("Ödeme tamamlanmadan araç teslim edildi yapılamaz.");
  }

  await prisma.vehicle.update({
    where: { id: aracId },
    data: {
      status: status as (typeof izinli)[number],
    },
  });

  revalidatePath(`/panel/araclar/${aracId}`);
  revalidatePath("/panel");
  revalidatePath("/panel/araclar");
}

/**
 * Usta "Bitti / Bitir" tuşuna bastığında çağrılır.
 * - finishedAt işaretlenir, durum READY (fiyatlandırma bekliyor) yapılır.
 * - Araç gün sonuna (23:59:59) kadar ustanın listesinde kalır, ertesi gün gizlenir.
 * - Yönetici panelinde her zaman görünür kalır ve fiyatlandırma listesine düşer.
 */
/** Yönetici fiyatlandırmayı onaylar → pricedAt set edilir, araç ödeme sekmesine geçer */
export async function fiyatlandirmaOnayla(
  aracId: string,
  _state: AracGuncelleFormState,
  formData: FormData
): Promise<AracGuncelleFormState> {
  const { session, arac } = await aracVeYetkiKontrol(aracId);

  if (session.role !== "ADMIN") {
    return { hata: "Yalnızca yönetici fiyatlandırma yapabilir." };
  }

  if (!arac.finishedAt) {
    return { hata: "Araç henüz tamamlanmadı; fiyatlandırma yapılamaz." };
  }

  const priceHam = String(formData.get("price") ?? "").trim().replace(",", ".");
  const laborHam = String(formData.get("labor") ?? "").trim().replace(",", ".");

  if (priceHam && !/^\d+(\.\d{1,2})?$/.test(priceHam)) {
    return { hata: "Fiyat alanına sadece sayı yazın." };
  }
  if (laborHam && !/^\d+(\.\d{1,2})?$/.test(laborHam)) {
    return { hata: "İşçilik alanına sadece sayı yazın." };
  }

  // Toplam fiyatı hesapla: işçilik + parça satış net toplamı (iskonto düşülmüş) → paidAmount'a kaydet
  const parcalar = await prisma.part.findMany({
    where: { vehicleId: aracId },
    select: { sellPrice: true, discount: true, quantity: true },
  });
  const parcaSatisi = parcalar.reduce((t, p) => {
    const brut = Number(p.sellPrice ?? 0) * p.quantity;
    const isk = Number(p.discount ?? 0);
    return t + Math.max(0, brut - isk);
  }, 0);
  const iscilikSayi = laborHam ? parseFloat(laborHam) : 0;
  const toplamFiyat = iscilikSayi + parcaSatisi;

  await prisma.vehicle.update({
    where: { id: aracId },
    data: {
      price: priceHam ? priceHam : null,
      labor: laborHam ? laborHam : null,
      paidAmount: String(toplamFiyat),
      pricedAt: new Date(),
    },
  });

  const aracBilgi = await prisma.vehicle.findUnique({ where: { id: aracId }, select: { plate: true, brand: true, model: true, customerName: true } });

  await logKaydet({
    businessId: session.businessId,
    userId: session.userId,
    userName: session.name,
    action: "ARAC_FIYATLANDIRILDI",
    entity: "Vehicle",
    entityId: aracId,
    entityName: aracBilgi?.plate,
    detail: `İşçilik: ${laborHam || "0"} TL · ${aracBilgi?.brand ?? ""} ${aracBilgi?.model ?? ""} · ${aracBilgi?.customerName ?? ""}`,
  });

  revalidatePath(`/panel/araclar/${aracId}`);
  revalidatePath("/panel/araclar");
  revalidatePath("/panel");
  return { basarili: true };
}

/** Yönetici ödeme kaydeder. Kısmi ödeme desteklenir — tam ödeme alınırsa CLOSED yapılır */
export async function odemeKaydet(
  aracId: string,
  _state: AracGuncelleFormState,
  formData: FormData
): Promise<AracGuncelleFormState> {
  const { session } = await aracVeYetkiKontrol(aracId);

  if (session.role !== "ADMIN") {
    return { hata: "Yalnızca yönetici ödeme kaydedebilir." };
  }

  const discountHam = String(formData.get("discount") ?? "").trim().replace(",", ".");
  const collectedHam = String(formData.get("collectedAmount") ?? "").trim().replace(",", ".");
  const paymentMethodHam = String(formData.get("paymentMethod") ?? "").trim();
  const paymentDetailHam = String(formData.get("paymentDetail") ?? "").trim().toUpperCase();

  if (discountHam && !/^\d+(\.\d{1,2})?$/.test(discountHam)) {
    return { hata: "İskonto alanına sadece sayı yazın." };
  }
  if (!collectedHam) {
    return { hata: "Ödenen tutar alanını doldurun." };
  }
  if (!/^\d+(\.\d{1,2})?$/.test(collectedHam)) {
    return { hata: "Ödenen tutar alanına sadece sayı yazın." };
  }
  if (!paymentMethodHam) {
    return { hata: "Ödeme yöntemi seçin." };
  }
  const gecerliYontemler = ["NAKIT", "HAVALE", "KREDI_KARTI", "FATURA", "ACIK_HESAP"];
  if (!gecerliYontemler.includes(paymentMethodHam)) {
    return { hata: "Geçersiz ödeme yöntemi." };
  }
  if ((paymentMethodHam === "HAVALE" || paymentMethodHam === "KREDI_KARTI") && !paymentDetailHam) {
    return { hata: paymentMethodHam === "HAVALE" ? "Havale için ad soyad yazın." : "Kredi kartı için işletme adını yazın." };
  }

  // Mevcut araç verisini çek — paidAmount (alınacak tutar) şemadan geliyor
  const aracMevcut = await prisma.vehicle.findUnique({
    where: { id: aracId },
    select: { plate: true, brand: true, model: true, customerName: true, paidAmount: true, discount: true, collectedAmount: true },
  });

  const discountSayi = discountHam ? parseFloat(discountHam) : Number(aracMevcut?.discount ?? 0);
  const alınacakTutar = Number(aracMevcut?.paidAmount ?? 0);
  const netTutar = Math.max(0, alınacakTutar - discountSayi);
  const odenenSayi = parseFloat(collectedHam);

  // Kümülatif tahsilat: önceki değere yeni ödemeyi ekle
  const oncekiTahsilat = Number(aracMevcut?.collectedAmount ?? 0);
  const yeniTahsilat = oncekiTahsilat + odenenSayi;

  // Tam ödeme: kümülatif tahsilat net tutarı karşılıyorsa CLOSED yap
  const tamOdendi = alınacakTutar > 0 && yeniTahsilat >= netTutar;

  const posTedarikciId = String(formData.get("posTedarikciId") ?? "").trim() || null;

  await prisma.vehicle.update({
    where: { id: aracId },
    data: {
      discount: discountHam ? discountHam : (aracMevcut?.discount ?? null),
      collectedAmount: String(yeniTahsilat),
      paymentMethod: paymentMethodHam as "NAKIT" | "HAVALE" | "KREDI_KARTI" | "FATURA" | "ACIK_HESAP",
      paymentDetail: paymentDetailHam || null,
      ...(tamOdendi ? { paidAt: new Date(), status: "CLOSED" as const } : {}),
    },
  });

  // Kredi kartı + tam ödeme + POS tedarikçi seçilmişse borç düş
  if (paymentMethodHam === "KREDI_KARTI" && tamOdendi && posTedarikciId) {
    await prisma.supplierPayment.create({
      data: {
        supplierId: posTedarikciId,
        businessId: session.businessId,
        amount: odenenSayi,
        type: "POS",
        vehicleId: aracId,
        note: `Araç ödemesi POS — ${aracMevcut?.plate ?? ""} ${aracMevcut?.customerName ?? ""}`,
      },
    });
    revalidatePath("/panel/tedarikciler");
  }

  await logKaydet({
    businessId: session.businessId,
    userId: session.userId,
    userName: session.name,
    action: "ARAC_ODEME_ALINDI",
    entity: "Vehicle",
    entityId: aracId,
    entityName: aracMevcut?.plate,
    detail: `Bu taksit: ${collectedHam} TL · Toplam tahsilat: ${yeniTahsilat} TL / Net: ${netTutar} TL${discountHam ? ` · İskonto: ${discountHam} TL` : ""} · ${tamOdendi ? "Tam ödendi" : "Kısmi ödeme"} · ${aracMevcut?.brand ?? ""} ${aracMevcut?.model ?? ""} · ${aracMevcut?.customerName ?? ""}`,
  });

  revalidatePath(`/panel/araclar/${aracId}`);
  revalidatePath("/panel/araclar");
  revalidatePath("/panel");
  return { basarili: true };
}

export async function aracNotGuncelle(aracId: string, not: string) {
  const { session } = await aracVeYetkiKontrol(aracId);
  await prisma.vehicle.update({
    where: { id: aracId },
    data: { note: not.trim() || null },
  });
  revalidatePath(`/panel/araclar/${aracId}`);
  return { basarili: true };
}

export async function aracBitir(aracId: string) {
  const { session, arac } = await aracVeYetkiKontrol(aracId);

  await prisma.vehicle.update({
    where: { id: aracId },
    data: { finishedAt: new Date(), status: "READY" },
  });

  await logKaydet({
    businessId: session.businessId,
    userId: session.userId,
    userName: session.name,
    action: "ARAC_BITTI",
    entity: "Vehicle",
    entityId: aracId,
    entityName: arac.plate,
    detail: `${arac.plate} aracı bitti olarak işaretlendi, fiyatlandırma bekliyor`,
  });

  revalidatePath(`/panel/araclar/${aracId}`);
  revalidatePath("/panel");
  revalidatePath("/panel/araclar");
}

export async function aracDurumDegistir(aracId: string) {
  const { session, arac } = await aracVeYetkiKontrol(aracId);
  const siralama = ["OPEN", "WAITING_PARTS", "IN_REPAIR", "READY", "CLOSED"] as const;
  const index = siralama.indexOf(arac.status as (typeof siralama)[number]);
  const sonraki = siralama[Math.min(index + 1, siralama.length - 1)];

  if (sonraki === "CLOSED") {
    if (session.role !== "ADMIN") {
      throw new Error("Yalnızca yönetici aracı teslim edildi yapabilir.");
    }
    if (!aracOdemeTamamMi(arac)) {
      throw new Error("Ödeme tamamlanmadan araç teslim edildi yapılamaz.");
    }
  }

  await prisma.vehicle.update({
    where: { id: aracId },
    data: { status: sonraki },
  });

  revalidatePath(`/panel/araclar/${aracId}`);
  revalidatePath("/panel");
  revalidatePath("/panel/araclar");
}

export type ParcaEkleFormState = { hata?: string; basarili?: boolean } | undefined;

export async function parcaEkle(
  aracId: string,
  _state: ParcaEkleFormState,
  formData: FormData
): Promise<ParcaEkleFormState> {
  const { session, arac } = await aracVeYetkiKontrol(aracId);

  // Fiyatlandırma veya ödeme aşamasında parça eklenemez
  if (arac.pricedAt != null) {
    return { hata: "Fiyatlandırılmış araca parça eklenemez." };
  }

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

  // Adet: boş bırakılırsa 1 varsayılır
  const adetHam = String(formData.get("quantity") ?? "").trim();
  let adet = 1;
  if (adetHam) {
    const sayi = Number(adetHam);
    if (!Number.isInteger(sayi) || sayi < 1 || sayi > 9999) {
      return { hata: "Adet 1 ile 9999 arasında tam sayı olmalı." };
    }
    adet = sayi;
  }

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
      quantity: adet,
      photoUrl: photoUrl ?? undefined,
      buyPrice: stok.buyPrice,
      sellPrice: stok.sellPrice,
    };

    if (stoktanDus) {
      if (stok.partNo) {
        // Önce seçilen satırda yeterli stok var mı kontrol et
        const secilenYeterli = stok.quantity >= adet;
        const hedefStok = secilenYeterli
          ? stok
          : await prisma.stockItem.findFirst({
              where: {
                businessId: session.businessId,
                partNo: stok.partNo,
                quantity: { gte: adet },
              },
              orderBy: { quantity: "desc" },
            });
        if (!hedefStok)
          return { hata: "Bu parça numarası için yeterli stok yok." };
        try {
          await prisma.$transaction(async (tx) => {
            await stokSatirindanDus(tx, {
              id: hedefStok.id,
              businessId: session.businessId,
              adet,
            });
            await tx.part.create({
              data: {
                ...ortakData,
                supplierId: gecerliSupplierId ?? hedefStok.supplierId ?? undefined,
                stockItemId: hedefStok.id,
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
        try {
          await prisma.$transaction(async (tx) => {
            await stokSatirindanDus(tx, {
              id: stok.id,
              businessId: session.businessId,
              adet,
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

    await logKaydet({
      businessId: session.businessId,
      userId: session.userId,
      userName: session.name,
      action: "PARCA_EKLENDI",
      entity: "Part",
      entityName: stok.name,
      detail: `${adet} adet · stoktan · ${stok.partNo ?? ""}`,
    });

    revalidatePath(`/panel/araclar/${aracId}`);
    revalidatePath("/panel/stok");
    revalidatePath("/panel/uyarilar");
    revalidatePath("/panel");
    return { basarili: true };
  }

  const ad = String(formData.get("name") ?? "").trim().slice(0, 100);
  if (!ad) return { hata: "Parça adını yazın." };

  if (stoktanDus && numara) {
    const eslesen = await prisma.stockItem.findFirst({
      where: {
        businessId: session.businessId,
        partNo: numara,
        quantity: { gte: adet },
      },
      orderBy: { quantity: "desc" },
    });
    if (eslesen) {
      try {
        await prisma.$transaction(async (tx) => {
          await stokSatirindanDus(tx, {
            id: eslesen.id,
            businessId: session.businessId,
            adet,
          });
          await tx.part.create({
            data: {
              name: ad,
              number: numara,
              brand: marka ?? eslesen.brand ?? undefined,
              partType: parcaTuru ?? undefined,
              supplierId: gecerliSupplierId ?? eslesen.supplierId ?? undefined,
              quantity: adet,
              buyPrice: eslesen.buyPrice,
              sellPrice: eslesen.sellPrice,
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

      await logKaydet({
        businessId: session.businessId,
        userId: session.userId,
        userName: session.name,
        action: "PARCA_EKLENDI",
        entity: "Part",
        entityName: ad,
        detail: `${adet} adet · parça no eşleşmesi ile stoktan · #${numara}`,
      });

      revalidatePath(`/panel/araclar/${aracId}`);
      revalidatePath("/panel/stok");
      revalidatePath("/panel/uyarilar");
      revalidatePath("/panel");
      return { basarili: true };
    }
  }

  await prisma.part.create({
    data: {
      name: ad.toUpperCase().trim(),
      number: numara ? numara.toUpperCase().trim() : undefined,
      brand: marka ? marka.toUpperCase().trim() : undefined,
      partType: parcaTuru ? parcaTuru.toUpperCase().trim() : undefined,
      supplierId: gecerliSupplierId ?? undefined,
      quantity: adet,
      photoUrl: photoUrl ?? undefined,
      vehicleId: aracId,
    },
  });

  await logKaydet({
    businessId: session.businessId,
    userId: session.userId,
    userName: session.name,
    action: "PARCA_EKLENDI",
    entity: "Part",
    entityName: ad,
    detail: `${adet} adet · elle eklendi${numara ? ` · #${numara}` : ""}`,
  });

  revalidatePath(`/panel/araclar/${aracId}`);
  revalidatePath("/panel/stok");
  revalidatePath("/panel/uyarilar");
  revalidatePath("/panel");
  return { basarili: true };
}

/** Parça satış fiyatı ve/veya iskonto güncelle — yalnızca yönetici */
export async function parcaFiyatGuncelle(
  aracId: string,
  parcaId: string,
  sellPrice: number | null,
  discount?: number | null,
  buyPrice?: number | null,
  nereden?: string | null,
  supplierId?: string | null
): Promise<{ hata?: string }> {
  const { session } = await aracVeYetkiKontrol(aracId);

  if (session.role !== "ADMIN") {
    return { hata: "Yalnızca yönetici parça fiyatı güncelleyebilir." };
  }

  if (sellPrice !== null && (!Number.isFinite(sellPrice) || sellPrice < 0)) {
    return { hata: "Geçerli bir satış tutarı girin." };
  }
  if (discount !== undefined && discount !== null && (!Number.isFinite(discount) || discount < 0)) {
    return { hata: "Geçerli bir iskonto tutarı girin." };
  }
  if (buyPrice !== undefined && buyPrice !== null && (!Number.isFinite(buyPrice) || buyPrice < 0)) {
    return { hata: "Geçerli bir alış fiyatı girin." };
  }

  const parca = await prisma.part.findFirst({
    where: { id: parcaId, vehicleId: aracId },
  });
  if (!parca) return { hata: "Parça bulunamadı." };

  // Stoktan gelen parçaların sellPrice'ı ve buyPrice değiştirilemez — sadece iskonto güncellenebilir
  if (parca.stockItemId && sellPrice !== null && sellPrice !== Number(parca.sellPrice)) {
    return { hata: "Stoktan gelen parçanın satış fiyatı değiştirilemez." };
  }

  const updateData: { sellPrice?: number; discount?: number | null; buyPrice?: number; brand?: string; supplierId?: string | null } = {};
  if (sellPrice !== null && !parca.stockItemId) updateData.sellPrice = sellPrice;
  // discount=0 gönderilerek iskonto sıfırlanabilir; null gönderilirse DB'deki değer null'a set edilir
  if (discount !== undefined) updateData.discount = discount !== null ? Number(discount) : null;
  if (!parca.stockItemId && buyPrice !== undefined && buyPrice !== null) updateData.buyPrice = buyPrice;
  if (!parca.stockItemId && nereden !== undefined && nereden !== null && nereden.trim()) updateData.brand = nereden.trim();
  if (!parca.stockItemId && supplierId !== undefined) updateData.supplierId = supplierId || null;

  await prisma.part.update({
    where: { id: parcaId },
    data: updateData,
  });

  await logKaydet({
    businessId: session.businessId,
    userId: session.userId,
    userName: session.name,
    action: "PARCA_FIYAT_GUNCELLENDI",
    entity: "Part",
    entityId: parcaId,
    entityName: parca.name,
    detail: [
      sellPrice !== null && !parca.stockItemId ? `Satış: ${sellPrice.toLocaleString("tr-TR")} TL` : null,
      discount !== undefined && discount !== null ? `İskonto: ${discount.toLocaleString("tr-TR")} TL` : null,
    ].filter(Boolean).join(" · "),
  });

  revalidatePath(`/panel/araclar/${aracId}`);
  revalidatePath("/panel");
  return {};
}

export async function parcaSil(aracId: string, parcaId: string) {
  const { session, arac } = await aracVeYetkiKontrol(aracId);

  // Fiyatlandırılmış veya ödenmiş araçtan parça silinemez
  if (arac.pricedAt != null) {
    throw new Error("Fiyatlandırılmış araçtan parça silinemez.");
  }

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
            data: { quantity: { increment: parca.quantity } },
          }),
        ]
      : []),
  ]);

  await logKaydet({
    businessId: session.businessId,
    userId: session.userId,
    userName: session.name,
    action: "PARCA_SILINDI",
    entity: "Part",
    entityId: parcaId,
    entityName: parca.name,
    detail: `${parca.quantity} adet${parca.stockItemId ? " · stok iadesi yapıldı" : ""}`,
  });

  revalidatePath(`/panel/araclar/${aracId}`);
  revalidatePath("/panel/stok");
  revalidatePath("/panel/uyarilar");
  revalidatePath("/panel");
}

export async function aracSil(aracId: string) {
  const { session, arac } = await aracVeYetkiKontrol(aracId);

  // MECHANIC fiyatlandırılmış veya ödenmiş aracı silemez
  if (session.role !== "ADMIN" && (arac.pricedAt != null || arac.paidAt != null)) {
    throw new Error("Fiyatlandırılmış veya tamamlanmış araçlar silinemez.");
  }

  await logKaydet({
    businessId: session.businessId,
    userId: session.userId,
    userName: session.name,
    action: "ARAC_SILINDI",
    entity: "Vehicle",
    entityId: aracId,
    entityName: arac.plate,
    detail: `${arac.brand} ${arac.model} · ${arac.customerName}`,
  });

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
  constructor(message = "Bu parça için yeterli stok yok.") {
    super(message);
    this.name = "StokYokError";
  }
}

/** quantity >= adet koşuluyla atomik düşüm; yarışta ikinci istek count=0 alır. */
async function stokSatirindanDus(
  tx: Prisma.TransactionClient,
  args: { id: string; businessId: string; adet: number }
) {
  const dusum = await tx.stockItem.updateMany({
    where: {
      id: args.id,
      businessId: args.businessId,
      quantity: { gte: args.adet },
    },
    data: { quantity: { decrement: args.adet } },
  });
  if (dusum.count !== 1) {
    throw new StokYokError();
  }
}

/** Teslim (CLOSED) için ödeme tamamlanmış olmalı — odemeKaydet ile aynı mantık. */
function aracOdemeTamamMi(arac: {
  paidAt: Date | null;
  paidAmount: unknown;
  discount: unknown;
  collectedAmount: unknown;
}) {
  if (arac.paidAt) return true;
  const alınacak = Number(arac.paidAmount ?? 0);
  if (!(alınacak > 0)) return false;
  const iskonto = Number(arac.discount ?? 0);
  const odenen = Number(arac.collectedAmount ?? 0);
  return odenen >= Math.max(0, alınacak - iskonto);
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

/** Fiyatlandırma → Beklemede: pricedAt, paidAmount, labor, price sıfırlanır */
export async function araciBeklemeyeAl(aracId: string) {
  const { session, arac } = await aracVeYetkiKontrol(aracId);

  if (session.role !== "ADMIN") {
    throw new Error("Yalnızca yönetici aşama geri alabilir.");
  }

  await prisma.vehicle.update({
    where: { id: aracId },
    data: {
      pricedAt: null,
      paidAmount: null,
      labor: null,
      price: null,
      finishedAt: null,
      discount: null,
      collectedAmount: null,
      status: "OPEN",
    },
  });

  await logKaydet({
    businessId: session.businessId,
    userId: session.userId,
    userName: session.name,
    action: "ARAC_GUNCELLENDI",
    entity: "Vehicle",
    entityId: aracId,
    entityName: arac.plate,
    detail: `${arac.plate} aracı fiyatlandırmadan Beklemede'ye geri alındı`,
  });

  revalidatePath(`/panel/araclar/${aracId}`);
  revalidatePath("/panel/araclar");
  redirect("/panel/araclar");
}

/** Ödeme → Fiyatlandırma: paidAt, collectedAmount, discount sıfırlanır */
export async function araciOdemeyeGeriAl(aracId: string) {
  const { session, arac } = await aracVeYetkiKontrol(aracId);

  if (session.role !== "ADMIN") {
    throw new Error("Yalnızca yönetici aşama geri alabilir.");
  }

  await prisma.vehicle.update({
    where: { id: aracId },
    data: {
      paidAt: null,
      collectedAmount: null,
      discount: null,
      status: "READY",
    },
  });

  await logKaydet({
    businessId: session.businessId,
    userId: session.userId,
    userName: session.name,
    action: "ARAC_GUNCELLENDI",
    entity: "Vehicle",
    entityId: aracId,
    entityName: arac.plate,
    detail: `${arac.plate} aracı ödemeden Fiyatlandırma'ya geri alındı`,
  });

  revalidatePath(`/panel/araclar/${aracId}`);
  revalidatePath("/panel/araclar");
  redirect("/panel/araclar");
}

/** Fiyatlandırma aşamasındaki araç için fiyat/işçilik/paidAmount sıfırla — pricedAt ve finishedAt korunur */
export async function araciFiyatlandirmayaAl(aracId: string) {
  const { session, arac } = await aracVeYetkiKontrol(aracId);

  if (session.role !== "ADMIN") {
    throw new Error("Yalnızca yönetici aşama geri alabilir.");
  }

  await prisma.vehicle.update({
    where: { id: aracId },
    data: {
      pricedAt: null,   // Fiyatlandırma sekmesine dönmek için
      paidAmount: null,
      labor: null,
      price: null,
      collectedAmount: null,
      // finishedAt korunur — araç fiyatlandırma sekmesinde kalır (finishedAt NOT NULL + pricedAt NULL)
    },
  });

  await logKaydet({
    businessId: session.businessId,
    userId: session.userId,
    userName: session.name,
    action: "ARAC_GUNCELLENDI",
    entity: "Vehicle",
    entityId: aracId,
    entityName: arac.plate,
    detail: `${arac.plate} aracının fiyatlandırması sıfırlandı, fiyatlandırma sekmesine döndü`,
  });

  revalidatePath(`/panel/araclar/${aracId}`);
  revalidatePath("/panel/araclar");
  redirect(`/panel/araclar/${aracId}`);
}

