import Link from "next/link";
import { verifyAdmin } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { UstaEkleFormu } from "./usta-ekle-formu";
import { UstaSilButonu } from "./usta-sil-butonu";

export default async function UstalarSayfasi({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const session = await verifyAdmin();
  const { q = "" } = await searchParams;
  const arama = q.trim().toLocaleLowerCase("tr-TR");

  const ustalar = await prisma.user.findMany({
    where: { businessId: session.businessId, role: "MECHANIC" },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
      createdAt: true,
      _count: { select: { vehicles: true } },
    },
  });
  const filtreliUstalar = ustalar.filter((usta) =>
    [usta.name, usta.email]
      .join(" ")
      .toLocaleLowerCase("tr-TR")
      .includes(arama)
  );

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5">
      <div>
        <p className="text-sm font-bold text-amber-700">Personel</p>
        <h1 className="text-2xl font-black text-slate-900">Ustalar</h1>
        <p className="mt-1 text-sm text-slate-500">
          Ustalara giriş yapabilecekleri kullanıcı adı ve şifre tanımlayın.
        </p>
      </div>

      <form className="rounded-3xl bg-white p-3 shadow-sm ring-1 ring-amber-100">
        <input
          name="q"
          defaultValue={q}
          placeholder="Usta adı veya giriş adı ara..."
          className="w-full rounded-2xl border border-zinc-200 px-4 py-2.5 text-sm font-semibold outline-none focus:border-amber-400"
        />
      </form>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-[0.9fr_1.4fr]">
        <UstaEkleFormu />

        <div className="flex flex-col gap-2">
          {ustalar.length === 0 ? (
            <div className="rounded-3xl bg-white p-5 text-center text-sm text-slate-500 shadow-sm">
              Henüz kayıtlı usta yok. Soldaki formdan ekleyebilirsiniz.
            </div>
          ) : filtreliUstalar.length === 0 ? (
            <div className="rounded-3xl bg-white p-5 text-center text-sm text-slate-500 shadow-sm">
              Aramanıza uygun usta bulunamadı.
            </div>
          ) : (
            filtreliUstalar.map((usta) => (
              <div
                key={usta.id}
                className="flex items-center justify-between gap-3 rounded-3xl bg-white p-4 shadow-sm ring-1 ring-amber-50"
              >
                <Link href={`/panel/ustalar/${usta.id}`} className="flex-1">
                  <p className="text-base font-black text-slate-900">{usta.name}</p>
                  <p className="text-sm text-slate-500">
                    Kullanıcı adı: <span className="font-mono">{usta.email}</span>
                  </p>
                  <p className="text-xs text-slate-400">
                    Kayıtlı araç sayısı: {usta._count.vehicles}
                  </p>
                  <p className="mt-1 text-xs font-bold text-amber-700">
                    Detay ve şifre değiştirme için tıklayın
                  </p>
                </Link>
                <UstaSilButonu id={usta.id} ad={usta.name} />
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
