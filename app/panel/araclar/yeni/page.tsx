import Link from "next/link";
import { verifySession } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import AracEkleForm from "@/app/panel/araclar/yeni/arac-ekle-form";

export default async function AracEklePage() {
  const session = await verifySession();
  const ustalar =
    session.role === "ADMIN"
      ? await prisma.user.findMany({
          where: { businessId: session.businessId, role: "MECHANIC" },
          orderBy: { name: "asc" },
          select: { id: true, name: true, email: true },
        })
      : [];

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <div className="flex items-center gap-3">
        <Link
          href={session.role === "ADMIN" ? "/panel/araclar" : "/panel"}
          className="text-base font-semibold text-blue-700 hover:underline"
        >
          Geri
        </Link>
      </div>

      <div className="rounded-2xl bg-white p-6 shadow-sm sm:p-8">
        <h1 className="mb-6 text-2xl font-bold text-zinc-900">
          Yeni Araç Kaydı
        </h1>
        <AracEkleForm kullaniciRolu={session.role} ustalar={ustalar} />
      </div>
    </div>
  );
}
