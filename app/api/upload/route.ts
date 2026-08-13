import { mkdir, writeFile } from "fs/promises";
import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { getOptionalSession } from "@/lib/dal";
import {
  PARCA_YUKLEME_UST_LIMITI,
  parcaDosyaYolu,
  parcaFotoUrl,
  parcaYuklemeKlasoru,
  resimTurunuIceriktenBul,
} from "@/lib/parca-yukleme";

export async function POST(req: NextRequest) {
  const session = await getOptionalSession();
  if (!session) {
    return NextResponse.json({ hata: "Yetkisiz." }, { status: 401 });
  }

  const formData = await req.formData();
  const dosya = formData.get("file");

  if (!(dosya instanceof File) || dosya.size === 0) {
    return NextResponse.json({ hata: "Dosya bulunamadı." }, { status: 400 });
  }

  if (dosya.size > PARCA_YUKLEME_UST_LIMITI) {
    return NextResponse.json(
      { hata: "Dosya 5 MB'dan büyük olamaz." },
      { status: 400 }
    );
  }

  const buffer = Buffer.from(await dosya.arrayBuffer());
  const uzanti = resimTurunuIceriktenBul(buffer);
  if (!uzanti) {
    return NextResponse.json(
      { hata: "Sadece JPEG, PNG, WebP veya GIF yükleyebilirsiniz." },
      { status: 400 }
    );
  }

  const dosyaAdi = `${randomUUID()}.${uzanti}`;
  const hedef = parcaDosyaYolu(dosyaAdi);
  if (!hedef) {
    return NextResponse.json({ hata: "Geçersiz dosya." }, { status: 400 });
  }

  await mkdir(parcaYuklemeKlasoru(), { recursive: true });
  await writeFile(hedef, buffer);

  return NextResponse.json({ url: parcaFotoUrl(dosyaAdi) });
}
