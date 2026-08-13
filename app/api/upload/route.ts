import { NextRequest, NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import { join } from "path";
import { getSession } from "@/lib/session";

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ hata: "Yetkisiz." }, { status: 401 });
  }

  const formData = await req.formData();
  const dosya = formData.get("file") as File | null;

  if (!dosya || dosya.size === 0) {
    return NextResponse.json({ hata: "Dosya bulunamadı." }, { status: 400 });
  }

  if (dosya.size > 5 * 1024 * 1024) {
    return NextResponse.json({ hata: "Dosya 5 MB'dan büyük olamaz." }, { status: 400 });
  }

  const izinliTurler = ["image/jpeg", "image/png", "image/webp", "image/gif"];
  if (!izinliTurler.includes(dosya.type)) {
    return NextResponse.json({ hata: "Sadece resim dosyası yükleyebilirsiniz." }, { status: 400 });
  }

  const bytes = await dosya.arrayBuffer();
  const buffer = Buffer.from(bytes);

  const uzanti = dosya.name.split(".").pop()?.toLowerCase() ?? "jpg";
  const dosyaAdi = `${Date.now()}-${Math.random().toString(36).slice(2)}.${uzanti}`;
  const uploadDir = join(process.cwd(), "public", "uploads", "parcalar");

  await mkdir(uploadDir, { recursive: true });
  await writeFile(join(uploadDir, dosyaAdi), buffer);

  return NextResponse.json({ url: `/uploads/parcalar/${dosyaAdi}` });
}