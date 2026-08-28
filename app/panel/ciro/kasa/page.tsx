import Link from "next/link";
import { verifyAdmin } from "@/lib/dal";
import { prisma } from "@/lib/prisma";

const para = new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 0 });

function tarihYaz(iso: string) {
  const d = new Date(iso);
  return `${d.getDate().toString().padStart(2, "0")}.${(d.getMonth() + 1).toString().padStart(2, "0")}.${d.getFullYear()}`;
}

const ODEME_ETIKET: Record<string, string> = {
  NAKIT:       "Nakit",
  HAVALE:      "Havale",
  KREDI_KARTI: "Kredi Kartı",
  FATURA:      "Fatura",
  ACIK_HESAP:  "Açık Hesap",
};

const ODEME_RENK: Record<string, string> = {
  NAKIT:       "var(--theme-accent)",
  HAVALE:      "#63b3ed",
  KREDI_KARTI: "#b794f4",
  FATURA:      "#fc8181",
  ACIK_HESAP:  "#f6ad55",
};

export default async function KasaDetayPage({
  searchParams,
}: {
  searchParams: Promise<{ bas?: string; bit?: string }>;
}) {
  const session = await verifyAdmin();
  const { bas, bit } = await searchParams;

  const basT = bas ? new Date(bas) : null;
  const bitT = bit ? new Date(bit + "T23:59:59") : null;

  const kayitlar = await prisma.cashSale.findMany({
    where: {
      businessId: session.businessId,
      ...(basT || bitT ? {
        createdAt: {
          ...(basT ? { gte: basT } : {}),
          ...(bitT ? { lte: bitT } : {}),
        },
      } : {}),
    },
    select: {
      id: true,
      customerName: true,
      description: true,
      amount: true,
      paymentMethod: true,
      createdAt: true,
    },
    orderBy: { createdAt: "desc" },
  });

  const toplamTutar = kayitlar.reduce((t, k) => t + Number(k.amount), 0);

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
        <h1 className="mt-1 text-xl font-black" style={{ color: T }}>Kasa Müşterisi Detayı</h1>
        <p className="text-xs" style={{ color: M }}>
          {kayitlar.length} işlem · {bas || bit ? `${bas ?? "başlangıç"} – ${bit ?? "bugün"}` : "Tüm dönem"}
        </p>
      </div>

      {/* Özet */}
      <div className="grid grid-cols-2 overflow-hidden rounded-2xl" style={{ border: `1px solid ${B}`, background: S }}>
        {[
          { baslik: "İşlem Sayısı", deger: String(kayitlar.length), renk: T },
          { baslik: "Toplam Tutar", deger: para.format(toplamTutar), renk: A },
        ].map((k, i) => (
          <div key={k.baslik} className="flex flex-col gap-1 px-4 py-3" style={{ borderRight: i === 0 ? `1px solid ${B}` : undefined }}>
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
            gridTemplateColumns: "90px 1fr 1fr 100px 110px",
            background: SS,
            borderBottom: `1px solid ${B}`,
            color: M,
          }}
        >
          <span>Tarih</span>
          <span>Müşteri</span>
          <span>Açıklama</span>
          <span className="text-right">Tutar</span>
          <span className="text-right">Yöntem</span>
        </div>

        {kayitlar.length === 0 ? (
          <div className="px-4 py-10 text-center text-sm" style={{ color: M, background: S }}>
            Bu dönemde kasa işlemi yok.
          </div>
        ) : (
          kayitlar.map((k, i) => {
            const yontem = k.paymentMethod ?? "NAKIT";
            const renk = ODEME_RENK[yontem] ?? M;
            return (
              <div
                key={k.id}
                className="grid px-4 py-2.5 text-xs"
                style={{
                  gridTemplateColumns: "90px 1fr 1fr 100px 110px",
                  background: S,
                  borderBottom: i < kayitlar.length - 1 ? `1px solid ${B}` : undefined,
                  alignItems: "center",
                }}
              >
                <span className="tabular-nums" style={{ color: M }}>{tarihYaz(k.createdAt.toISOString())}</span>
                <span className="truncate font-semibold" style={{ color: T }}>{k.customerName ?? "—"}</span>
                <span className="truncate" style={{ color: M }}>{k.description ?? "—"}</span>
                <span className="text-right font-black tabular-nums" style={{ color: A }}>{para.format(Number(k.amount))}</span>
                <span
                  className="rounded-full px-2 py-0.5 text-right text-[10px] font-black"
                  style={{
                    color: renk,
                    background: `color-mix(in srgb, ${renk} 12%, transparent)`,
                    textAlign: "right",
                  }}
                >
                  {ODEME_ETIKET[yontem] ?? yontem}
                </span>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}