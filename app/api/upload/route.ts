import { mkdir, writeFile } from "fs/promises";
import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { getOptionalSession } from "@/lib/dal";
import { guvenlikLogKaydet } from "@/lib/activity-log";
import { prisma } from "@/lib/prisma";
import {
  PARCA_YUKLEME_UST_LIMITI,
  parcaDosyaYolu,
  parcaFotoUrl,
  parcaIsletmeKlasoru,
  resimTurunuIceriktenBul,
} from "@/lib/parca-yukleme";

async function uploadReddiLogla(
  session: { businessId: string; userId: string; name: string },
  neden: string,
  entityName?: string
) {
  await guvenlikLogKaydet({
    businessId: session.businessId,
    userId: session.userId,
    userName: session.name,
    action: "UPLOAD_REDDI",
    entityName: entityName ?? "parca-foto",
    detail: neden,
  });
}

export async function POST(req: NextRequest) {
  const session = await getOptionalSession();
  if (!session) {
    return NextResponse.json({ hata: "Yetkisiz." }, { status: 401 });
  }

  const formData = await req.formData();
  const dosya = formData.get("file");

  if (!(dosya instanceof File) || dosya.size === 0) {
    await uploadReddiLogla(session, "Dosya bulunamadı veya boş");
    return NextResponse.json({ hata: "Dosya bulunamadı." }, { status: 400 });
  }

  if (dosya.size > PARCA_YUKLEME_UST_LIMITI) {
    await uploadReddiLogla(
      session,
      `Dosya boyutu limiti aşıldı (${dosya.size} bayt)`,
      dosya.name.slice(0, 80) || "dosya"
    );
    return NextResponse.json(
      { hata: "Dosya 5 MB'dan büyük olamaz." },
      { status: 400 }
    );
  }

  const buffer = Buffer.from(await dosya.arrayBuffer());
  const uzanti = resimTurunuIceriktenBul(buffer);
  if (!uzanti) {
    await uploadReddiLogla(
      session,
      "İzin verilmeyen veya tanınmayan dosya içeriği",
      dosya.name.slice(0, 80) || "dosya"
    );
    return NextResponse.json(
      { hata: "Sadece JPEG, PNG, WebP veya GIF yükleyebilirsiniz." },
      { status: 400 }
    );
  }

  const dosyaAdi = `${randomUUID()}.${uzanti}`;
  const isletmeKlasor = parcaIsletmeKlasoru(session.businessId);
  const hedef = parcaDosyaYolu(dosyaAdi, session.businessId);
  if (!isletmeKlasor || !hedef) {
    await uploadReddiLogla(session, "Geçersiz hedef dosya adı üretildi");
    return NextResponse.json({ hata: "Geçersiz dosya." }, { status: 400 });
  }

  await mkdir(isletmeKlasor, { recursive: true });
  await writeFile(hedef, buffer);

  await prisma.partUpload.create({
    data: {
      fileName: dosyaAdi,
      businessId: session.businessId,
      uploadedBy: session.userId,
    },
  });

  return NextResponse.json({ url: parcaFotoUrl(dosyaAdi) });
}
