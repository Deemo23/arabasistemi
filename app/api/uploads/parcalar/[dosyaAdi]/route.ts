import { readFile } from "fs/promises";
import { NextRequest, NextResponse } from "next/server";
import { getOptionalSession } from "@/lib/dal";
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
