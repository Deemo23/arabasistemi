import { verifyAdmin } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import StatCard from "@/components/ui/StatCard";
import MoneyValue from "@/components/ui/MoneyValue";
import SectionHeader from "@/components/ui/SectionHeader";
import EmptyState from "@/components/ui/EmptyState";

function tarihYaz(d: Date) {
  return `${d.getDate().toString().padStart(2, "0")}.${(d.getMonth() + 1).toString().padStart(2, "0")}.${d.getFullYear()}`;
}

const GRID = "2fr 1fr 1fr 1fr 1fr 1fr";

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
    0,
  );
  const toplamAdet = parcalar.reduce((t, p) => t + p.quantity, 0);

  /* Tablo başlık stili */
  const thStyle: React.CSSProperties = {
    fontSize: "var(--ot-text-label-size)",
    fontWeight: 700,
    letterSpacing: "var(--ot-text-label-spacing)",
    textTransform: "uppercase",
    color: "var(--ot-text-muted)",
    padding: "var(--ot-space-2) var(--ot-space-3)",
  };

  return (
    <div
      className="mx-auto flex w-full max-w-5xl flex-col"
      data-density="compact"
      style={{ gap: "var(--ot-space-6)" }}
    >
      {/* Başlık */}
      <div>
        <p style={{ fontSize: "var(--ot-text-caption-size)", color: "var(--ot-text-muted)", fontWeight: 600 }}>Stok</p>
        <h1 style={{ fontSize: "var(--ot-text-display-size)", fontWeight: "var(--ot-text-display-weight)" as React.CSSProperties["fontWeight"], color: "var(--ot-text-primary)", lineHeight: "var(--ot-text-display-lh)" }}>
          Stok Dışı Parçalar
        </h1>
        <p style={{ marginTop: "var(--ot-space-1)", fontSize: "var(--ot-text-caption-size)", color: "var(--ot-text-muted)" }}>
          Stoktan çekilmeden araçlara elle eklenen parçalar
        </p>
      </div>

      {/* Özet kartlar — 3'lü grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Toplam Kayıt"
          value={parcalar.length}
          numericValue={parcalar.length}
          description={`${toplamAdet} adet parça`}
          colorScheme="default"
        />
        <StatCard
          label="Toplam Alış (Gider)"
          value={<MoneyValue amount={toplamGider} semantics="expense" size="lg" dimZero />}
          numericValue={toplamGider}
          description="Cari Ekstrede gidere işlenir"
          colorScheme="danger"
        />
        {/* Sarı (brand) yalnızca bu tek StatCard'da — sayfadaki tek brand kullanımı */}
        <StatCard
          label="Toplam Satış Tahsilatı"
          value={<MoneyValue amount={toplamSatis} semantics="brand" size="lg" dimZero />}
          numericValue={toplamSatis}
          colorScheme="brand"
        />
      </div>

      {/* Tablo */}
      <div
        className="overflow-hidden"
        style={{
          borderRadius: "var(--ot-radius-md)",
          border: "1px solid var(--ot-border-subtle)",
          background: "var(--ot-surface-raised)",
          boxShadow: "var(--ot-shadow-sm)",
        }}
      >
        <SectionHeader
          title={`Parça Listesi — ${parcalar.length} kayıt`}
          className="px-5 py-4"
          style={{ borderBottom: "1px solid var(--ot-border-subtle)" } as React.CSSProperties}
        />

        {parcalar.length === 0 ? (
          <EmptyState
            title="Henüz stok dışı parça kaydı yok."
            description="Araçlara stoktan çekilmeden elle parça eklendiğinde burada görünür."
          />
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              {/* Sticky başlık */}
              <thead>
                <tr
                  style={{
                    background: "var(--ot-surface-sunken)",
                    borderBottom: "2px solid var(--ot-border-strong)",
                    position: "sticky",
                    top: 0,
                    zIndex: 10,
                  }}
                >
                  {[
                    { label: "Parça / Araç", bg: undefined },
                    { label: "Marka / Tür",  bg: undefined },
                    { label: "Adet",         bg: undefined },
                    { label: "Alış",         bg: "rgba(239,68,68,0.07)" },
                    { label: "Satış",        bg: "rgba(245,197,24,0.08)" },
                    { label: "Tarih",        bg: undefined },
                  ].map(({ label, bg }) => (
                    <th key={label} style={{ ...thStyle, background: bg, borderRadius: bg ? "var(--ot-radius-sm)" : undefined }}>
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {parcalar.map((p, i) => {
                  const alis    = Number(p.buyPrice  ?? 0);
                  const satis   = Number(p.sellPrice ?? 0);
                  const iskonto = Number(p.discount  ?? 0);
                  const netSatis = Math.max(0, satis * p.quantity - iskonto);
                  const zebraEven = i % 2 === 1;

                  return (
                    <tr
                      key={p.id}
                      className={zebraEven ? "sdp-row-even" : "sdp-row-odd"}
                    >
                      {/* Parça / Araç */}
                      <td style={{ padding: "var(--ot-space-2) var(--ot-space-3)", verticalAlign: "middle" }}>
                        <p style={{ fontWeight: 700, fontSize: "var(--ot-text-body-size)", lineHeight: 1.3 }}>{p.name}</p>
                        {p.number && (
                          <p style={{ fontFamily: "monospace", fontSize: "11px", color: "var(--ot-text-muted)", marginTop: "2px" }}>#{p.number}</p>
                        )}
                        <p style={{ fontSize: "11px", marginTop: "4px", fontWeight: 600, color: "var(--ot-text-muted)", letterSpacing: "0.01em" }}>
                          {p.vehicle.plate} · {p.vehicle.customerName}
                        </p>
                      </td>

                      {/* Marka / Tür */}
                      <td style={{ padding: "var(--ot-space-2) var(--ot-space-3)", verticalAlign: "middle" }}>
                        {p.brand   && <p style={{ fontSize: "var(--ot-text-body-size)", fontWeight: 600 }}>{p.brand}</p>}
                        {p.partType && <p style={{ fontSize: "var(--ot-text-body-size)", color: "var(--ot-text-muted)" }}>{p.partType}</p>}
                        {!p.brand && !p.partType && <span style={{ color: "var(--ot-text-muted)" }}>—</span>}
                      </td>

                      {/* Adet */}
                      <td style={{ padding: "var(--ot-space-2) var(--ot-space-3)", verticalAlign: "middle", fontVariantNumeric: "tabular-nums", fontWeight: 600, fontSize: "var(--ot-text-body-size)" }}>
                        {p.quantity}
                      </td>

                      {/* Alış */}
                      <td style={{ padding: "var(--ot-space-2) var(--ot-space-3)", verticalAlign: "middle", background: "rgba(239,68,68,0.04)" }}>
                        {alis > 0
                          ? <MoneyValue amount={alis * p.quantity} semantics="expense" size="sm" bold />
                          : <span style={{ color: "var(--ot-text-muted)" }}>—</span>}
                      </td>

                      {/* Satış */}
                      <td style={{ padding: "var(--ot-space-2) var(--ot-space-3)", verticalAlign: "middle", background: "rgba(245,197,24,0.05)" }}>
                        {satis > 0
                          ? <MoneyValue amount={netSatis} semantics="neutral" size="sm" bold />
                          : <span style={{ color: "var(--ot-text-muted)" }}>—</span>}
                        {iskonto > 0 && (
                          <p style={{ fontSize: "var(--ot-text-caption-size)", color: "var(--ot-text-muted)", marginTop: "2px" }}>
                            -<MoneyValue amount={iskonto} semantics="expense" size="sm" /> iskonto
                          </p>
                        )}
                      </td>

                      {/* Tarih */}
                      <td style={{ padding: "var(--ot-space-2) var(--ot-space-3)", verticalAlign: "middle", fontSize: "var(--ot-text-caption-size)", color: "var(--ot-text-muted)", fontVariantNumeric: "tabular-nums" }}>
                        {tarihYaz(p.createdAt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>

              {/* Toplam satırı */}
              <tfoot>
                <tr
                  style={{
                    background: "var(--ot-surface-sunken)",
                    borderTop: "2px solid var(--ot-border-strong)",
                    fontWeight: 800,
                  }}
                >
                  <td style={{ padding: "var(--ot-space-2) var(--ot-space-3)", fontSize: "var(--ot-text-label-size)", letterSpacing: "var(--ot-text-label-spacing)", textTransform: "uppercase", color: "var(--ot-text-primary)" }}>
                    Toplam
                  </td>
                  <td />
                  <td style={{ padding: "var(--ot-space-2) var(--ot-space-3)", fontVariantNumeric: "tabular-nums", color: "var(--ot-text-primary)" }}>
                    {toplamAdet}
                  </td>
                  <td style={{ padding: "var(--ot-space-2) var(--ot-space-3)", background: "rgba(239,68,68,0.04)" }}>
                    <MoneyValue amount={toplamGider} semantics="expense" size="sm" bold />
                  </td>
                  <td style={{ padding: "var(--ot-space-2) var(--ot-space-3)", background: "rgba(245,197,24,0.05)" }}>
                    <MoneyValue amount={toplamSatis} semantics="neutral" size="sm" bold />
                  </td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}