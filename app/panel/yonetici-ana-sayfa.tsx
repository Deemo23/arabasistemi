import Link from "next/link";
import { verifySession } from "@/lib/dal";
import { prisma } from "@/lib/prisma";

export default async function YoneticiAnaSayfa() {
  const session = await verifySession();

  const [
    ustaSayisi,
    aracSayisi,
    acikAracSayisi,
    teslimAracSayisi,
    dusukStokSayisi,
    stoklar,
    araclar,
  ] =
    await Promise.all([
      prisma.user.count({
        where: { businessId: session.businessId, role: "MECHANIC" },
      }),
      prisma.vehicle.count({ where: { businessId: session.businessId } }),
      prisma.vehicle.count({
        where: { businessId: session.businessId, status: { not: "CLOSED" } },
      }),
      prisma.vehicle.count({
        where: { businessId: session.businessId, status: "CLOSED" },
      }),
      prisma.stockItem.count({
        where: { businessId: session.businessId, quantity: { lte: 2 } },
      }),
      prisma.stockItem.findMany({ where: { businessId: session.businessId } }),
      prisma.vehicle.findMany({
        where: { businessId: session.businessId },
        include: { parts: true },
      }),
    ]);
  const stokDegeri = stoklar.reduce(
    (toplam, stok) => toplam + Number(stok.buyPrice) * stok.quantity,
    0
  );
  const toplamGelir = araclar.reduce(
    (toplam, arac) =>
      toplam +
      Number(arac.price ?? 0) +
      Number(arac.labor ?? 0) +
      arac.parts.reduce((parcaToplam, parca) => parcaToplam + Number(parca.sellPrice ?? 0), 0),
    0
  );
  const toplamMaliyet = araclar.reduce(
    (toplam, arac) =>
      toplam +
      arac.parts.reduce((parcaToplam, parca) => parcaToplam + Number(parca.buyPrice ?? 0), 0),
    0
  );
  const toplamKar = toplamGelir - toplamMaliyet;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5">
      <div>
        <p className="text-sm font-bold text-blue-700">Yönetici Paneli</p>
        <h1 className="text-2xl font-black text-zinc-900">Ana Sayfa</h1>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <DashboardKart
          href="/panel/araclar"
          renk="bg-cyan-100 text-cyan-900"
          baslik="Tüm Araçlar"
          sayi={aracSayisi}
          aciklama="Araç listesini aç"
        />
        <DashboardKart
          href="/panel/araclar?durum=OPEN"
          renk="bg-rose-100 text-rose-900"
          baslik="Açık İşler"
          sayi={acikAracSayisi}
          aciklama="İşlemdeki araçlar"
        />
        <DashboardKart
          href="/panel/araclar?durum=CLOSED"
          renk="bg-emerald-100 text-emerald-900"
          baslik="Teslim Edilen"
          sayi={teslimAracSayisi}
          aciklama="Kapanmış işler"
        />
        <DashboardKart
          href="/panel/uyarilar"
          renk="bg-rose-100 text-rose-900"
          baslik="Uyarılar"
          sayi={dusukStokSayisi}
          aciklama="Stok adedi 2 veya az"
        />
        <DashboardKart
          href="/panel/ustalar"
          renk="bg-amber-100 text-amber-900"
          baslik="Ustalar"
          sayi={ustaSayisi}
          aciklama="Usta hesapları"
        />
        <DashboardKart
          href="/panel/stok"
          renk="bg-emerald-100 text-emerald-900"
          baslik="Stok Değeri"
          sayiMetni={para(stokDegeri)}
          aciklama="Depodaki maliyet"
        />
        <DashboardKart
          href="/panel/araclar"
          renk="bg-violet-100 text-violet-900"
          baslik="Toplam Gelir"
          sayiMetni={para(toplamGelir)}
          aciklama="Araç + işçilik + parça"
        />
        <DashboardKart
          href="/panel/araclar"
          renk="bg-rose-100 text-rose-900"
          baslik="Tahmini Kâr"
          sayiMetni={para(toplamKar)}
          aciklama="Gelir - parça maliyeti"
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Link
          href="/panel/araclar/yeni"
          className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-emerald-100 transition hover:-translate-y-0.5 hover:shadow-md"
        >
          <p className="text-sm font-bold text-emerald-700">Hızlı İşlem</p>
          <h2 className="mt-1 text-xl font-black text-zinc-900">Araç Ekle</h2>
          <p className="mt-2 text-sm text-zinc-500">
            Yeni araç kaydı oluşturup ustaya bağla.
          </p>
        </Link>
        <Link
          href="/panel/ustalar"
          className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-amber-100 transition hover:-translate-y-0.5 hover:shadow-md"
        >
          <p className="text-sm font-bold text-amber-700">Personel</p>
          <h2 className="mt-1 text-xl font-black text-zinc-900">Usta Yönetimi</h2>
          <p className="mt-2 text-sm text-zinc-500">
            Usta ekle, giriş bilgilerini düzenle.
          </p>
        </Link>
      </div>
    </div>
  );
}

function DashboardKart({
  href,
  renk,
  baslik,
  sayi,
  sayiMetni,
  aciklama,
}: {
  href: string;
  renk: string;
  baslik: string;
  sayi?: number;
  sayiMetni?: string;
  aciklama: string;
}) {
  return (
    <Link
      href={href}
      className={`rounded-3xl p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${renk}`}
    >
      <p className="text-sm font-black">{baslik}</p>
      <p className="mt-3 text-3xl font-black">{sayiMetni ?? sayi}</p>
      <p className="mt-2 text-sm font-semibold opacity-75">{aciklama}</p>
    </Link>
  );
}

function para(deger: number) {
  return new Intl.NumberFormat("tr-TR", {
    style: "currency",
    currency: "TRY",
    maximumFractionDigits: 0,
  }).format(deger);
}
