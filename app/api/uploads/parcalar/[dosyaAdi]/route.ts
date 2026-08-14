import { access, readFile } from "fs/promises";
import { NextRequest, NextResponse } from "next/server";
import { getOptionalSession } from "@/lib/dal";
import { guvenlikLogKaydet } from "@/lib/activity-log";
import { prisma } from "@/lib/prisma";
import {
  parcaDosyaYolu,
  parcaDosyaYoluDuz,
  parcaFotoUrl,
  parcaIcerikTuru,
} from "@/lib/parca-yukleme";

async function dosyaOkunabilirMi(yol: string | null) {
  if (!yol) return false;
  try {
    await access(yol);
    return true;
  } catch {
    return false;
  }
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ dosyaAdi: string }> }
) {
  const session = await getOptionalSession();
  if (!session) {
    return NextResponse.json({ hata: "Yetkisiz." }, { status: 401 });
  }

  const { dosyaAdi } = await params;
  const icerikTuru = parcaIcerikTuru(dosyaAdi);
  if (!icerikTuru) {
    await guvenlikLogKaydet({
      businessId: session.businessId,
      userId: session.userId,
      userName: session.name,
      action: "UPLOAD_REDDI",
      entityName: dosyaAdi.slice(0, 80) || "dosya",
      detail: "Geçersiz veya şüpheli dosya adı ile okuma denemesi",
    });
    return NextResponse.json({ hata: "Dosya bulunamadı." }, { status: 404 });
  }

  // 1) Yeni kayıt: PartUpload + işletme klasörü
  const kayit = await prisma.partUpload.findFirst({
    where: { fileName: dosyaAdi, businessId: session.businessId },
    select: { id: true },
  });

  let hedef: string | null = null;

  if (kayit) {
    hedef = parcaDosyaYolu(dosyaAdi, session.businessId);
  } else {
    // 2) Eski dosyalar: parçaya bağlı ve araç bu işletmeye aitse izin
    const fotoUrl = parcaFotoUrl(dosyaAdi);
    const parca = await prisma.part.findFirst({
      where: {
        photoUrl: fotoUrl,
        vehicle: { businessId: session.businessId },
      },
      select: { id: true },
    });

    if (!parca) {
      await guvenlikLogKaydet({
        businessId: session.businessId,
        userId: session.userId,
        userName: session.name,
        action: "UPLOAD_REDDI",
        entityName: dosyaAdi.slice(0, 80) || "dosya",
        detail: "İşletme kapsamı dışı veya kayıtlı olmayan fotoğraf okuma denemesi",
      });
      return NextResponse.json({ hata: "Dosya bulunamadı." }, { status: 404 });
    }

    // Önce işletme klasörü, yoksa eski düz yol
    const kapsamli = parcaDosyaYolu(dosyaAdi, session.businessId);
    const duz = parcaDosyaYoluDuz(dosyaAdi);
    if (await dosyaOkunabilirMi(kapsamli)) hedef = kapsamli;
    else if (await dosyaOkunabilirMi(duz)) hedef = duz;
  }

  if (!hedef || !(await dosyaOkunabilirMi(hedef))) {
    return NextResponse.json({ hata: "Dosya bulunamadı." }, { status: 404 });
  }

  try {
    const icerik = await readFile(hedef);
    return new NextResponse(icerik, {
      status: 200,
      headers: {
        "Content-Type": icerikTuru,
        "Content-Disposition": "inline",
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch {
    return NextResponse.json({ hata: "Dosya bulunamadı." }, { status: 404 });
  }
}
