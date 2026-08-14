import Link from "next/link";
import { notFound } from "next/navigation";
import { verifyAdmin } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import UstaGuncelleForm from "./usta-guncelle-form";

export default async function UstaDetayPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await verifyAdmin();
  const { id } = await params;

  const usta = await prisma.user.findFirst({
    where: { id, businessId: session.businessId, role: "MECHANIC" },
    select: {
      id: true,
      name: true,
      email: true,
      createdAt: true,
      vehicles: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          plate: true,
          brand: true,
          model: true,
          customerName: true,
          status: true,
        },
      },
    },
  });

  if (!usta) {
    notFound();
  }

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <Link href="/panel" className="font-semibold text-blue-700 hover:underline">
        Geri dön
      </Link>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <div className="rounded-2xl bg-white p-6 shadow-sm">
          <h1 className="mb-1 text-2xl font-bold text-zinc-900">{usta.name}</h1>
          <p className="mb-6 text-base text-zinc-500">
            Giriş adı: <span className="font-mono">{usta.email}</span>
          </p>
          <UstaGuncelleForm ustaId={usta.id} name={usta.name} email={usta.email} />
        </div>

        <div className="rounded-2xl bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-xl font-bold text-zinc-900">
            Bu Ustanın Araçları
          </h2>
          {usta.vehicles.length === 0 ? (
            <p className="text-base text-zinc-500">Bu ustanın kayıtlı aracı yok.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {usta.vehicles.map((arac) => (
                <li key={arac.id}>
                  <Link
                    href={`/panel/araclar/${arac.id}`}
                    className="block rounded-xl border-2 border-zinc-100 p-4 transition-colors hover:bg-zinc-50"
                  >
                    <p className="text-lg font-bold text-zinc-900">{arac.plate}</p>
                    <p className="text-base text-zinc-600">
                      {arac.brand} {arac.model} · {arac.customerName}
                    </p>
                    <p className="text-sm font-semibold text-zinc-500">
                      {arac.status === "OPEN" ? "Açık" : "Teslim edildi"}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
