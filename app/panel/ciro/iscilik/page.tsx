import Link from "next/link";
import { verifyAdmin } from "@/lib/dal";
import { prisma } from "@/lib/prisma";

const para = new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 0 });

function tarihYaz(iso: string) {
  const d = new Date(iso);
  return `${d.getDate().toString().padStart(2, "0")}.${(d.getMonth() + 1).toString().padStart(2, "0")}.${d.getFullYear()}`;
}

export default async function IscilikDetayPage({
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
      paidAt: { not: null },
      ...(basT || bitT ? {
        paidAt: {
          not: null,
          ...(basT ? { gte: basT } : {}),
          ...(bitT ? { lte: bitT } : {}),
        },
      } : {}),
    },
    select: {
      id: true,
      plate: true,
      customerName: true,
      brand: true,
      model: true,
      labor: true,
      discount: true,
      paidAt: true,
      createdBy: { select: { name: true, role: true } },
    },
    orderBy: { paidAt: "desc" },
  });

  const satirlar = araclar.map((v) => ({
    id: v.id,
    plate: v.plate,
    customerName: v.customerName,
    brand: v.brand,
    model: v.model,
    brutIscilik: Number(v.labor ?? 0),
    iskonto: Number(v.discount ?? 0),
    netIscilik: Math.max(0, Number(v.labor ?? 0) - Number(v.discount ?? 0)),
    paidAt: v.paidAt!.toISOString(),
    ustAdi: v.createdBy.role === "ADMIN" ? "Yönetici" : v.createdBy.name,
  }));

  const toplamNet = satirlar.reduce((t, s) => t + s.netIscilik, 0);
  const toplamBrut = satirlar.reduce((t, s) => t + s.brutIscilik, 0);
  const toplamIskonto = satirlar.reduce((t, s) => t + s.iskonto, 0);

  const T = "var(--theme-text)";
  const M = "var(--theme-muted)";
  const B = "var(--theme-border)";
  const S = "var(--theme-surface)";
  const SS = "var(--theme-surface-soft)";
  const A = "var(--theme-accent)";

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href="/panel/ciro" className="text-xs font-semibold hover:underline" style={{ color: A }}>
            ← Cari Ekstre
          </Link>
          <h1 className="mt-1 text-xl font-black" style={{ color: T }}>İşçilik Detayı</h1>
          <p className="text-xs" style={{ color: M }}>
            {satirlar.length} araç · {bas || bit ? `${bas ?? "başlangıç"} – ${bit ?? "bugün"}` : "Tüm dönem"}
          </p>
        </div>
      </div>

      {/* Özet şerit */}
      <div className="grid grid-cols-3 overflow-hidden rounded-2xl" style={{ border: `1px solid ${B}`, background: S }}>
        {[
          { baslik: "Toplam Brüt İşçilik", deger: para.format(toplamBrut), renk: T },
          { baslik: "Toplam İskonto", deger: para.format(toplamIskonto), renk: "#ef4444" },
          { baslik: "Toplam Net İşçilik", deger: para.format(toplamNet), renk: A },
        ].map((k, i) => (
          <div key={k.baslik} className="flex flex-col gap-1 px-4 py-3" style={{ borderRight: i < 2 ? `1px solid ${B}` : undefined }}>
            <p className="text-[10px] font-black uppercase tracking-wide" style={{ color: M }}>{k.baslik}</p>
            <p className="text-lg font-black tabular-nums" style={{ color: k.renk }}>{k.deger}</p>
          </div>
        ))}
      </div>

      {/* Tablo */}
      <div className="overflow-hidden rounded-2xl" style={{ border: `1px solid ${B}` }}>
        {/* Başlık satırı */}
        <div
          className="grid text-[10px] font-black uppercase tracking-wide px-4 py-2.5"
          style={{
            gridTemplateColumns: "90px 1fr 1fr 1fr 90px 80px 90px",
            background: SS,
            borderBottom: `1px solid ${B}`,
            color: M,
          }}
        >
          <span>Tarih</span>
          <span>Plaka</span>
          <span>Müşteri</span>
          <span>Usta</span>
          <span className="text-right">Brüt</span>
          <span className="text-right">İskonto</span>
          <span className="text-right">Net</span>
        </div>

        {satirlar.length === 0 ? (
          <div className="px-4 py-10 text-center text-sm" style={{ color: M, background: S }}>
            Bu dönemde işçilik kaydı yok.
          </div>
        ) : (
          satirlar.map((s, i) => (
            <Link
              key={s.id}
              href={`/panel/tamamlanan-araclar/${s.id}`}
              className="grid px-4 py-3 text-sm transition-opacity hover:opacity-75"
              style={{
                gridTemplateColumns: "90px 1fr 1fr 1fr 90px 80px 90px",
                background: S,
                borderBottom: i < satirlar.length - 1 ? `1px solid ${B}` : undefined,
                color: "inherit",
                alignItems: "center",
              }}
            >
              <span className="text-xs tabular-nums" style={{ color: M }}>{tarihYaz(s.paidAt)}</span>
              <span className="font-black font-mono tracking-tight" style={{ color: T }}>{s.plate}</span>
              <span className="truncate text-xs" style={{ color: M }}>{s.customerName}</span>
              <span className="truncate text-xs" style={{ color: M }}>{s.ustAdi}</span>
              <span className="text-right tabular-nums text-xs" style={{ color: T }}>{para.format(s.brutIscilik)}</span>
              <span className="text-right tabular-nums text-xs" style={{ color: s.iskonto > 0 ? "#ef4444" : M }}>
                {s.iskonto > 0 ? `−${para.format(s.iskonto)}` : "—"}
              </span>
              <span className="text-right font-black tabular-nums text-xs" style={{ color: A }}>{para.format(s.netIscilik)}</span>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}