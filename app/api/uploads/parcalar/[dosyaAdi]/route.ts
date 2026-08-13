import { readFile } from "fs/promises";
import { NextRequest, NextResponse } from "next/server";
import { getOptionalSession } from "@/lib/dal";
import { guvenlikLogKaydet } from "@/lib/activity-log";
import {
  parcaDosyaYolu,
  parcaIcerikTuru,
} from "@/lib/parca-yukleme";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ dosyaAdi: string }> }
) {
  const session = await getOptionalSession();
  if (!session) {
    return NextResponse.json({ hata: "Yetkisiz." }, { status: 401 });
  }

  const { dosyaAdi } = await params;
  const hedef = parcaDosyaYolu(dosyaAdi);
  const icerikTuru = parcaIcerikTuru(dosyaAdi);
  if (!hedef || !icerikTuru) {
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
