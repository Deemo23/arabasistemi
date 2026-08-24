import { verifyAdmin } from "@/lib/dal";
import { prisma } from "@/lib/prisma";

const para = new Intl.NumberFormat("tr-TR", {
  style: "currency",
  currency: "TRY",
  maximumFractionDigits: 0,
});

function tarihYaz(d: Date) {
  return `${d.getDate().toString().padStart(2, "0")}.${(d.getMonth() + 1).toString().padStart(2, "0")}.${d.getFullYear()}`;
}

export default async function StokDisiParcalarPage() {
  const session = await verifyAdmin();

  const parcalar = await prisma.part.findMany({
    where: {
      vehicle: { businessId: session.businessId },
      stockItemId: null,
      buyPrice: { not: null },
    },
    select: {
      id: true,
      name: true,
      number: true,
      brand: true,
      partType: true,
      buyPrice: true,
      sellPrice: true,
      quantity: true,
      discount: true,
      createdAt: true,
      vehicle: { select: { plate: true, customerName: true, id: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const toplamGider = parcalar.reduce((t, p) => t + Number(p.buyPrice ?? 0) * p.quantity, 0);
  const toplamSatis = parcalar.reduce(
    (t, p) => t + Math.max(0, Number(p.sellPrice ?? 0) * p.quantity - Number(p.discount ?? 0)),
    0
  );

  const GRID = "2fr 1fr 1fr 1fr 1fr 1fr";

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-0">
      {/* Başlık */}
      <div className="mb-5">
        <p className="text-xs font-bold" style={{ color: "var(--theme-muted)" }}>Stok</p>
        <h1 className="text-xl font-black" style={{ color: "var(--theme-text)" }}>Stok Dışı Parçalar</h1>
        <p className="mt-0.5 text-xs" style={{ color: "var(--theme-muted)" }}>
          Stoktan çekilmeden araçlara elle eklenen parçalar
        </p>
      </div>

      {/* Özet kartlar + tablo — ortak kapsayıcı */}
      <div className="overflow-hidden rounded-2xl" style={{ border: "1px solid var(--theme-border)" }}>

        {/* Özet kartlar */}
        <div
          className="grid grid-cols-1 gap-0 sm:grid-cols-3"
          style={{ borderBottom: "2px solid var(--theme-border)", background: "var(--theme-surface-soft)" }}
        >
          <div className="flex flex-col gap-1 p-5" style={{ borderRight: "1px solid var(--theme-border)" }}>
            <p className="text-[10px] font-black uppercase tracking-widest" style={{ color: "var(--theme-muted)" }}>Toplam Kayıt</p>
            <p className="font-black leading-none" style={{ color: "var(--theme-text)", fontSize: "clamp(1.25rem,2.5vw,1.75rem)", letterSpacing: "-0.02em" }}>
              {parcalar.length}
            </p>
          </div>
          <div className="flex flex-col gap-1 p-5" style={{ borderRight: "1px solid var(--theme-border)", background: "rgba(239,68,68,0.04)" }}>
            <p className="text-[10px] font-black uppercase tracking-widest" style={{ color: "var(--theme-muted)" }}>Toplam Alış (Gider)</p>
            <p className="font-black leading-none" style={{ color: "#ef4444", fontSize: "clamp(1.25rem,2.5vw,1.75rem)", letterSpacing: "-0.02em" }}>
              {para.format(toplamGider)}
            </p>
            <p className="text-[11px]" style={{ color: "var(--theme-muted)" }}>Cari Ekstrede gidere işlenir</p>
          </div>
          <div className="flex flex-col gap-1 p-5" style={{ background: "rgba(245,197,24,0.04)" }}>
            <p className="text-[10px] font-black uppercase tracking-widest" style={{ color: "var(--theme-muted)" }}>Toplam Satış Tahsilatı</p>
            <p className="font-black leading-none" style={{ color: "var(--theme-accent)", fontSize: "clamp(1.25rem,2.5vw,1.75rem)", letterSpacing: "-0.02em" }}>
              {para.format(toplamSatis)}
            </p>
          </div>
        </div>

        {/* Tablo */}
        {parcalar.length === 0 ? (
          <div className="flex flex-col items-center gap-3 p-12 text-center" style={{ background: "var(--theme-surface)" }}>
            <span style={{ fontSize: 32, opacity: 0.25 }}>📦</span>
            <p className="text-sm" style={{ color: "var(--theme-muted)" }}>Henüz stok dışı parça kaydı yok.</p>
          </div>
        ) : (
          <div className="overflow-x-auto" style={{ background: "var(--theme-surface)" }}>
            {/* Sticky başlık */}
            <div
              className="grid px-5 py-2.5 text-[10px] font-black uppercase tracking-widest"
              style={{
                gridTemplateColumns: GRID,
                color: "var(--theme-muted)",
                borderBottom: "1px solid var(--theme-border)",
                background: "var(--theme-surface-soft)",
                position: "sticky",
                top: 0,
                zIndex: 10,
              }}
            >
              <span>Parça / Araç</span>
              <span>Marka / Tür</span>
              <span>Adet</span>
              <span style={{ background: "rgba(239,68,68,0.06)", padding: "2px 4px", borderRadius: 4 }}>Alış</span>
              <span style={{ background: "rgba(245,197,24,0.08)", padding: "2px 4px", borderRadius: 4 }}>Satış</span>
              <span>Tarih</span>
            </div>

            {/* Veri satırları — zebra striping */}
            {parcalar.map((p, i) => {
              const alis = Number(p.buyPrice ?? 0);
              const satis = Number(p.sellPrice ?? 0);
              const iskonto = Number(p.discount ?? 0);
              const netSatis = Math.max(0, satis * p.quantity - iskonto);
              const zebraAcik = i % 2 === 0;
              return (
                <div
                  key={p.id}
                  className="grid px-5 py-3 text-sm"
                  style={{
                    gridTemplateColumns: GRID,
                    borderBottom: "1px solid var(--theme-border)",
                    background: zebraAcik ? "var(--theme-surface)" : "var(--theme-surface-soft)",
                    color: "var(--theme-text)",
                  }}
                >
                  {/* Parça / Araç */}
                  <div>
                    <p className="font-bold text-sm leading-snug">{p.name}</p>
                    {p.number && (
                      <p className="font-mono text-[11px] leading-none mt-0.5" style={{ color: "var(--theme-muted)" }}>#{p.number}</p>
                    )}
                    <p className="text-[11px] mt-1 font-semibold" style={{ color: "var(--theme-muted)", letterSpacing: "0.01em" }}>
                      {p.vehicle.plate} · {p.vehicle.customerName}
                    </p>
                  </div>
                  {/* Marka / Tür */}
                  <div className="self-center">
                    {p.brand && <p className="text-xs font-semibold">{p.brand}</p>}
                    {p.partType && <p className="text-xs" style={{ color: "var(--theme-muted)" }}>{p.partType}</p>}
                    {!p.brand && !p.partType && <span style={{ color: "var(--theme-muted)" }}>—</span>}
                  </div>
                  {/* Adet */}
                  <p className="self-center text-xs font-semibold">{p.quantity}</p>
                  {/* Alış — hafif kırmızı sütun zemini */}
                  <p
                    className="self-center font-semibold"
                    style={{ color: "#ef4444", background: "rgba(239,68,68,0.05)", padding: "2px 4px", borderRadius: 4, display: "inline-block" }}
                  >
                    {alis > 0 ? para.format(alis * p.quantity) : "—"}
                  </p>
                  {/* Satış — hafif sarı sütun zemini */}
                  <div className="self-center">
                    <p
                      className="font-semibold"
                      style={{ color: "var(--theme-accent)", background: "rgba(245,197,24,0.07)", padding: "2px 4px", borderRadius: 4, display: "inline-block" }}
                    >
                      {satis > 0 ? para.format(netSatis) : "—"}
                    </p>
                    {iskonto > 0 && (
                      <p className="text-[11px] mt-0.5" style={{ color: "var(--theme-muted)" }}>
                        -{para.format(iskonto)} iskonto
                      </p>
                    )}
                  </div>
                  {/* Tarih */}
                  <p className="self-center text-xs" style={{ color: "var(--theme-muted)" }}>
                    {tarihYaz(p.createdAt)}
                  </p>
                </div>
              );
            })}

            {/* Toplam satırı — güçlü ayraç + farklı zemin */}
            <div
              className="grid px-5 py-3.5 text-sm font-black"
              style={{
                gridTemplateColumns: GRID,
                borderTop: "2px solid var(--theme-accent)",
                background: "rgba(245,197,24,0.06)",
              }}
            >
              <span style={{ color: "var(--theme-text)" }}>TOPLAM</span>
              <span />
              <span style={{ color: "var(--theme-text)" }}>{parcalar.reduce((t, p) => t + p.quantity, 0)}</span>
              <span style={{ color: "#ef4444" }}>{para.format(toplamGider)}</span>
              <span style={{ color: "var(--theme-accent)" }}>{para.format(toplamSatis)}</span>
              <span />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}