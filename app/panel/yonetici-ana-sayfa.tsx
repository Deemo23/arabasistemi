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
  ] = await Promise.all([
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
    (t, s) => t + Number(s.buyPrice) * s.quantity,
    0
  );
  const toplamGelir = araclar.reduce(
    (t, a) =>
      t +
      Number(a.price ?? 0) +
      Number(a.labor ?? 0) +
      a.parts.reduce((p, prc) => p + Number(prc.sellPrice ?? 0) * prc.quantity, 0),
    0
  );
  const toplamMaliyet = araclar.reduce(
    (t, a) =>
      t + a.parts.reduce((p, prc) => p + Number(prc.buyPrice ?? 0) * prc.quantity, 0),
    0
  );
  const toplamKar = toplamGelir - toplamMaliyet;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <div>
        <p className="text-xs font-black uppercase tracking-widest" style={{ color: "var(--theme-accent)" }}>
          Yönetici Paneli
        </p>
        <h1 className="mt-0.5 text-2xl font-black" style={{ color: "var(--theme-text)" }}>
          Ana Sayfa
        </h1>
      </div>

      {/* ── İstatistik kartları ───────────────────────────────────── */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatKart
          href="/panel/araclar"
          baslik="Tüm Araçlar"
          deger={String(aracSayisi)}
          aciklama="Araç listesini aç"
          vurgu={false}
        />
        <StatKart
          href="/panel/araclar?durum=OPEN"
          baslik="Açık İşler"
          deger={String(acikAracSayisi)}
          aciklama="İşlemdeki araçlar"
          vurgu={false}
        />
        <StatKart
          href="/panel/araclar?durum=CLOSED"
          baslik="Teslim Edilen"
          deger={String(teslimAracSayisi)}
          aciklama="Kapanmış işler"
          vurgu={false}
        />
        <StatKart
          href="/panel/uyarilar"
          baslik="Uyarılar"
          deger={String(dusukStokSayisi)}
          aciklama="Stok adedi 2 veya az"
          vurgu={dusukStokSayisi > 0}
        />
        <StatKart
          href="/panel/ustalar"
          baslik="Ustalar"
          deger={String(ustaSayisi)}
          aciklama="Usta hesapları"
          vurgu={false}
        />
        <StatKart
          href="/panel/stok"
          baslik="Stok Değeri"
          deger={para(stokDegeri)}
          aciklama="Depodaki maliyet"
          vurgu={true}
        />
        <StatKart
          href="/panel/araclar"
          baslik="Toplam Gelir"
          deger={para(toplamGelir)}
          aciklama="Araç + işçilik + parça"
          vurgu={true}
        />
        <StatKart
          href="/panel/araclar"
          baslik="Tahmini Kâr"
          deger={para(toplamKar)}
          aciklama="Gelir - parça maliyeti"
          vurgu={true}
        />
      </div>

      {/* ── Hızlı işlem kartları ──────────────────────────────────── */}
      <div className="grid gap-3 md:grid-cols-2">
        <Link
          href="/panel/araclar/yeni"
          className="group rounded-2xl p-5 transition-all hover:-translate-y-0.5 hover:shadow-lg"
          style={{
            background: "var(--theme-surface)",
            border: "1px solid var(--theme-border)",
          }}
        >
          <p
            className="text-xs font-black uppercase tracking-widest"
            style={{ color: "var(--theme-accent)" }}
          >
            Hızlı İşlem
          </p>
          <h2 className="mt-1.5 text-xl font-black" style={{ color: "var(--theme-text)" }}>
            Araç Ekle
          </h2>
          <p className="mt-1.5 text-sm" style={{ color: "var(--theme-muted)" }}>
            Yeni araç kaydı oluşturup ustaya bağla.
          </p>
        </Link>
        <Link
          href="/panel/ustalar"
          className="group rounded-2xl p-5 transition-all hover:-translate-y-0.5 hover:shadow-lg"
          style={{
            background: "var(--theme-surface)",
            border: "1px solid var(--theme-border)",
          }}
        >
          <p
            className="text-xs font-black uppercase tracking-widest"
            style={{ color: "var(--theme-accent)" }}
          >
            Personel
          </p>
          <h2 className="mt-1.5 text-xl font-black" style={{ color: "var(--theme-text)" }}>
            Usta Yönetimi
          </h2>
          <p className="mt-1.5 text-sm" style={{ color: "var(--theme-muted)" }}>
            Usta ekle, giriş bilgilerini düzenle.
          </p>
        </Link>
      </div>
    </div>
  );
}

function StatKart({
  href,
  baslik,
  deger,
  aciklama,
  vurgu,
}: {
  href: string;
  baslik: string;
  deger: string;
  aciklama: string;
  vurgu: boolean;
}) {
  return (
    <Link
      href={href}
      className="group rounded-2xl p-4 transition-all hover:-translate-y-0.5 hover:shadow-lg"
      style={{
        background: "var(--theme-surface)",
        border: "1px solid var(--theme-border)",
      }}
    >
      <p className="text-[11px] font-black uppercase tracking-widest" style={{ color: "var(--theme-muted)" }}>
        {baslik}
      </p>
      <p
        className="mt-2.5 text-3xl font-black tabular-nums"
        style={{ color: vurgu ? "var(--theme-accent)" : "var(--theme-text)" }}
      >
        {deger}
      </p>
      <p className="mt-1.5 text-[11px] font-semibold" style={{ color: "var(--theme-muted)" }}>
        {aciklama}
      </p>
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