import Link from "next/link";
import { verifyAdmin } from "@/lib/dal";
import { prisma } from "@/lib/prisma";

const para = new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 0 });

function tarihYaz(iso: string) {
  const d = new Date(iso);
  return `${d.getDate().toString().padStart(2, "0")}.${(d.getMonth() + 1).toString().padStart(2, "0")}.${d.getFullYear()}`;
}

export default async function StokDisiParcaDetayPage({
  searchParams,
}: {
  searchParams: Promise<{ bas?: string; bit?: string }>;
}) {
  const session = await verifyAdmin();
  const { bas, bit } = await searchParams;

  const basT = bas ? new Date(bas) : null;
  const bitT = bit ? new Date(bit + "T23:59:59") : null;

  const araclar = await prisma.vehicle.findMany({
    where: {
      businessId: session.businessId,
      status: "CLOSED",
      paidAt: {
        not: null,
        ...(basT ? { gte: basT } : {}),
        ...(bitT ? { lte: bitT } : {}),
      },
    },
    select: {
      id: true,
      plate: true,
      paidAt: true,
      parts: {
        where: { stockItemId: null },
        select: {
          id: true,
          name: true,
          number: true,
          buyPrice: true,
          sellPrice: true,
          quantity: true,
          discount: true,
        },
      },
    },
    orderBy: { paidAt: "desc" },
  });

  type Satir = {
    aracId: string;
    plate: string;
    paidAt: string;
    parcaAdi: string;
    parcaNo: string | null;
    alis: number;
    satis: number;
    adet: number;
    iskonto: number;
    netKar: number;
  };

  const satirlar: Satir[] = [];
  for (const v of araclar) {
    for (const p of v.parts) {
      const alis = Number(p.buyPrice ?? 0);
      const satis = Number(p.sellPrice ?? 0);
      const adet = p.quantity;
      const iskonto = Number(p.discount ?? 0);
      const netKar = Math.max(0, (satis - alis) * adet - iskonto);
      satirlar.push({
        aracId: v.id,
        plate: v.plate,
        paidAt: v.paidAt!.toISOString(),
        parcaAdi: p.name,
        parcaNo: p.number,
        alis,
        satis,
        adet,
        iskonto,
        netKar,
      });
    }
  }

  const toplamNetKar = satirlar.reduce((t, s) => t + s.netKar, 0);
  const toplamSatis = satirlar.reduce((t, s) => t + s.satis * s.adet, 0);
  const toplamAlis = satirlar.reduce((t, s) => t + s.alis * s.adet, 0);

  const T = "var(--theme-text)";
  const M = "var(--theme-muted)";
  const B = "var(--theme-border)";
  const S = "var(--theme-surface)";
  const SS = "var(--theme-surface-soft)";
  const A = "var(--theme-accent)";

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5">
      <div>
        <Link href="/panel/ciro" className="text-xs font-semibold hover:underline" style={{ color: A }}>
          ← Cari Ekstre
        </Link>
        <h1 className="mt-1 text-xl font-black" style={{ color: T }}>Stok Dışı Parça Kârı Detayı</h1>
        <p className="text-xs" style={{ color: M }}>
          {satirlar.length} parça kaydı · Elle eklenen parçalar · Hesap: (Satış − Alış) × Adet − İskonto
        </p>
      </div>

      {/* Özet */}
      <div className="grid grid-cols-3 overflow-hidden rounded-2xl" style={{ border: `1px solid ${B}`, background: S }}>
        {[
          { baslik: "Toplam Satış Tutarı", deger: para.format(toplamSatis), renk: T },
          { baslik: "Toplam Alış Maliyeti", deger: para.format(toplamAlis), renk: "#ef4444" },
          { baslik: "Toplam Net Kâr", deger: para.format(toplamNetKar), renk: A },
        ].map((k, i) => (
          <div key={k.baslik} className="flex flex-col gap-1 px-4 py-3" style={{ borderRight: i < 2 ? `1px solid ${B}` : undefined }}>
            <p className="text-[10px] font-black uppercase tracking-wide" style={{ color: M }}>{k.baslik}</p>
            <p className="text-lg font-black tabular-nums" style={{ color: k.renk }}>{k.deger}</p>
          </div>
        ))}
      </div>

      {/* Tablo */}
      <div className="overflow-hidden rounded-2xl" style={{ border: `1px solid ${B}` }}>
        <div
          className="grid text-[10px] font-black uppercase tracking-wide px-4 py-2.5"
          style={{
            gridTemplateColumns: "80px 80px 1fr 70px 80px 80px 60px 80px",
            background: SS,
            borderBottom: `1px solid ${B}`,
            color: M,
          }}
        >
          <span>Tarih</span>
          <span>Araç</span>
          <span>Parça</span>
          <span className="text-right">Adet</span>
          <span className="text-right">Alış</span>
          <span className="text-right">Satış</span>
          <span className="text-right">İsk.</span>
          <span className="text-right">Kâr</span>
        </div>

        {satirlar.length === 0 ? (
          <div className="px-4 py-10 text-center text-sm" style={{ color: M, background: S }}>
            Bu dönemde stok dışı parça satışı yok.
          </div>
        ) : (
          satirlar.map((s, i) => (
            <Link
              key={`${s.aracId}-${i}`}
              href={`/panel/tamamlanan-araclar/${s.aracId}`}
              className="grid px-4 py-2.5 text-xs transition-opacity hover:opacity-75"
              style={{
                gridTemplateColumns: "80px 80px 1fr 70px 80px 80px 60px 80px",
                background: S,
                borderBottom: i < satirlar.length - 1 ? `1px solid ${B}` : undefined,
                color: "inherit",
                alignItems: "center",
              }}
            >
              <span className="tabular-nums" style={{ color: M }}>{tarihYaz(s.paidAt)}</span>
              <span className="font-black font-mono" style={{ color: T }}>{s.plate}</span>
              <span className="truncate" style={{ color: T }}>
                {s.parcaAdi}
                {s.parcaNo && <span className="ml-1 opacity-50">#{s.parcaNo}</span>}
              </span>
              <span className="text-right tabular-nums" style={{ color: M }}>{s.adet}</span>
              <span className="text-right tabular-nums" style={{ color: M }}>{para.format(s.alis)}</span>
              <span className="text-right tabular-nums" style={{ color: M }}>{para.format(s.satis)}</span>
              <span className="text-right tabular-nums" style={{ color: s.iskonto > 0 ? "#ef4444" : M }}>
                {s.iskonto > 0 ? `−${para.format(s.iskonto)}` : "—"}
              </span>
              <span className="text-right font-black tabular-nums" style={{ color: A }}>{para.format(s.netKar)}</span>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}