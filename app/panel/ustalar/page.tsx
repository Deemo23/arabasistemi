import Link from "next/link";
import { verifyAdmin } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { formatPara } from "@/lib/para-format";
import { UstaEkleModal } from "./usta-ekle-modal";
import EmptyState from "@/components/ui/EmptyState";

// Sıra renkleri
const SIRA: Record<number, { renk: string; bg: string; etiket: string }> = {
  0: { renk: "#b45309", bg: "color-mix(in srgb, #f59e0b 20%, transparent)", etiket: "1" },
  1: { renk: "#4b5563", bg: "color-mix(in srgb, #9ca3af 16%, transparent)", etiket: "2" },
  2: { renk: "#92400e", bg: "color-mix(in srgb, #d97706 14%, transparent)", etiket: "3" },
};

const UstaIkon = () => (
  <svg width="40" height="40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
  </svg>
);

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
    select: {
      id: true,
      name: true,
      email: true,
      _count: { select: { vehicles: true } },
      vehicles: {
        where: { paidAt: { not: null } },
        select: { labor: true },
      },
    },
  });

  const sirali = [...ustalar]
    .map((u) => ({
      ...u,
      tahsilEdilen: u.vehicles.reduce((t, v) => t + Number(v.labor ?? 0), 0),
    }))
    .sort((a, b) => b.tahsilEdilen - a.tahsilEdilen);

  const filtreliUstalar = sirali.filter((usta) =>
    [usta.name, usta.email].join(" ").toLocaleLowerCase("tr-TR").includes(arama)
  );

  // En yüksek kazanç — progress bar oranı için
  const maksKazanc = sirali[0]?.tahsilEdilen ?? 0;

  return (
    <div
      className="mx-auto flex w-full max-w-3xl flex-col"
      data-density="compact"
      style={{ gap: "var(--ot-space-4)" }}
    >
      {/* Başlık + Usta Ekle */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p style={{ fontSize: "var(--ot-text-label-size)", fontWeight: 700, letterSpacing: "var(--ot-text-label-spacing)", textTransform: "uppercase", color: "var(--ot-text-muted)" }}>
            Personel
          </p>
          <h1 style={{ fontSize: "var(--ot-text-display-size)", fontWeight: "var(--ot-text-display-weight)" as React.CSSProperties["fontWeight"], color: "var(--ot-text-primary)", lineHeight: "var(--ot-text-display-lh)" }}>
            Ustalar
          </h1>
          <p style={{ marginTop: "2px", fontSize: "var(--ot-text-caption-size)", color: "var(--ot-text-muted)" }}>
            {sirali.length} usta · tahsilat sıralaması
          </p>
        </div>
        <UstaEkleModal />
      </div>

      {/* Arama */}
      <form
        method="get"
        className="flex overflow-hidden rounded-xl"
        style={{ border: "1px solid var(--ot-border-subtle)" }}
      >
        <input
          name="q"
          defaultValue={q}
          placeholder="Usta adı veya kullanıcı adı ara..."
          className="flex-1 px-3 py-2.5 text-sm outline-none"
          style={{ background: "var(--ot-surface-sunken)", color: "var(--ot-text-primary)", border: "none" }}
        />
        {q && (
          <Link
            href="/panel/ustalar"
            className="flex items-center px-3 py-2 text-sm font-bold transition hover:opacity-80"
            style={{ background: "var(--ot-surface-sunken)", color: "var(--ot-text-muted)", borderLeft: "1px solid var(--ot-border-subtle)" }}
          >
            ✕
          </Link>
        )}
        <button
          type="submit"
          className="px-4 py-2 text-sm font-bold transition hover:opacity-80"
          style={{ background: "var(--ot-brand)", color: "var(--ot-brand-text)", borderLeft: "1px solid var(--ot-border-subtle)" }}
        >
          Ara
        </button>
      </form>

      {/* Liste */}
      {sirali.length === 0 ? (
        <div className="rounded-2xl" style={{ background: "var(--ot-surface-raised)", border: "1px solid var(--ot-border-subtle)" }}>
          <EmptyState
            icon={<UstaIkon />}
            title="Henüz kayıtlı usta yok."
            description='"Usta Ekle" butonuyla ilk ustayı ekleyebilirsiniz.'
          />
        </div>
      ) : filtreliUstalar.length === 0 ? (
        <div className="rounded-2xl" style={{ background: "var(--ot-surface-raised)", border: "1px solid var(--ot-border-subtle)" }}>
          <EmptyState icon={<UstaIkon />} title="Aramanıza uygun usta bulunamadı." />
        </div>
      ) : (
        <div
          className="overflow-hidden rounded-2xl"
          style={{ background: "var(--ot-surface-raised)", border: "1px solid var(--ot-border-subtle)", boxShadow: "var(--ot-shadow-sm)" }}
        >
          {/* Tablo başlığı */}
          <div
            className="grid px-4 py-2"
            style={{
              gridTemplateColumns: "40px 1fr auto",
              gap: "var(--ot-space-3)",
              borderBottom: "1px solid var(--ot-border-subtle)",
              background: "var(--ot-surface-sunken)",
            }}
          >
            <p style={{ fontSize: "9px", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--ot-text-muted)" }}>#</p>
            <p style={{ fontSize: "9px", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--ot-text-muted)" }}>Usta</p>
            <p style={{ fontSize: "9px", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--ot-text-muted)", textAlign: "right" }}>Tahsilat</p>
          </div>

          {/* Satırlar */}
          <ul className="flex flex-col divide-y" style={{ borderColor: "var(--ot-border-subtle)" }}>
            {filtreliUstalar.map((usta, i) => {
              const s = SIRA[i];
              const oran = maksKazanc > 0 ? (usta.tahsilEdilen / maksKazanc) * 100 : 0;
              const ilkUc = i < 3;

              return (
                <li key={usta.id}>
                  <Link
                    href={`/panel/ustalar/${usta.id}`}
                    className="group flex items-center px-4 py-3 transition-colors hover:bg-[var(--ot-surface-sunken)]"
                    style={{
                      gap: "var(--ot-space-3)",
                      color: "inherit",
                      textDecoration: "none",
                      display: "grid",
                      gridTemplateColumns: "40px 1fr auto",
                    }}
                  >
                    {/* Sıra numarası */}
                    <div
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
                      style={{
                        background: s ? s.bg : "var(--ot-surface-overlay)",
                        fontWeight: 900,
                        fontSize: "var(--ot-text-label-size)",
                        color: s ? s.renk : "var(--ot-text-muted)",
                        fontVariantNumeric: "tabular-nums",
                      }}
                    >
                      {i + 1}
                    </div>

                    {/* Ad + email + progress bar */}
                    <div className="min-w-0 flex flex-col" style={{ gap: "3px" }}>
                      <p
                        className="truncate"
                        style={{
                          fontSize: "var(--ot-text-body-size)",
                          fontWeight: ilkUc ? 800 : 600,
                          color: "var(--ot-text-primary)",
                        }}
                      >
                        {usta.name}
                      </p>
                      <p style={{ fontSize: "var(--ot-text-caption-size)", color: "var(--ot-text-muted)", fontFamily: "monospace" }}>
                        {usta.email} · {usta._count.vehicles} araç
                      </p>
                      {/* Progress bar */}
                      {maksKazanc > 0 && (
                        <div
                          className="mt-0.5 overflow-hidden rounded-full"
                          style={{ height: "3px", background: "var(--ot-surface-overlay)", maxWidth: "200px" }}
                        >
                          <div
                            style={{
                              height: "100%",
                              width: `${oran}%`,
                              borderRadius: "999px",
                              background: s ? s.renk : "var(--ot-text-muted)",
                              opacity: 0.7,
                              transition: "width 0.3s ease",
                            }}
                          />
                        </div>
                      )}
                    </div>

                    {/* Kazanç */}
                    <div className="flex flex-col items-end shrink-0" style={{ gap: "2px" }}>
                      {usta.tahsilEdilen > 0 ? (
                        <p style={{
                          fontSize: ilkUc ? "var(--ot-text-body-size)" : "var(--ot-text-caption-size)",
                          fontWeight: 800,
                          fontVariantNumeric: "tabular-nums",
                          color: i === 0 ? "var(--ot-brand)" : "var(--ot-text-primary)",
                        }}>
                          {formatPara(usta.tahsilEdilen)}
                        </p>
                      ) : (
                        <p style={{ fontSize: "var(--ot-text-caption-size)", color: "var(--ot-text-muted)" }}>—</p>
                      )}
                      <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5} style={{ color: "var(--ot-text-muted)", flexShrink: 0 }}>
                        <polyline points="9 18 15 12 9 6" />
                      </svg>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}