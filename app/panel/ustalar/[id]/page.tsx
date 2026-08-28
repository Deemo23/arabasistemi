import Link from "next/link";
import { notFound } from "next/navigation";
import { verifyAdmin } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { formatPara } from "@/lib/para-format";
import UstaGuncelleForm from "./usta-guncelle-form";
import UstaAracSekmeleri from "./usta-arac-sekmeleri";
import { UstaSilButonu } from "../usta-sil-butonu";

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
          createdAt: true,
          finishedAt: true,
          pricedAt: true,
          paidAt: true,
          labor: true,
          collectedAmount: true,
          discount: true,
        },
      },
    },
  });

  if (!usta) notFound();

  const tahakkukEden = usta.vehicles
    .filter((v) => v.pricedAt != null)
    .reduce((t, v) => t + Number(v.labor ?? 0), 0);

  const tahsilEdilen = usta.vehicles
    .filter((v) => v.paidAt != null)
    .reduce((t, v) => t + Number(v.labor ?? 0), 0);

  const aktifAraclar = usta.vehicles
    .filter((v) => v.paidAt == null)
    .map((v) => ({
      id: v.id,
      plate: v.plate,
      brand: v.brand,
      model: v.model,
      customerName: v.customerName,
      status: v.status,
      createdAt: v.createdAt.toISOString(),
      finishedAt: v.finishedAt?.toISOString() ?? null,
      pricedAt: v.pricedAt?.toISOString() ?? null,
    }));

  const tamamlananlar = usta.vehicles
    .filter((v) => v.paidAt != null)
    .map((v) => ({
      id: v.id,
      plate: v.plate,
      brand: v.brand,
      model: v.model,
      customerName: v.customerName,
      status: v.status,
      createdAt: v.createdAt.toISOString(),
      paidAt: v.paidAt!.toISOString(),
      labor: Number(v.labor ?? 0),
    }));

  const ozetler = [
    { baslik: "Toplam Araç", deger: String(usta.vehicles.length), alt: "kayıtlı servis", para: false },
    { baslik: "Tahakkuk Eden İşçilik", deger: formatPara(tahakkukEden), alt: "fiyatlandırılan araçlar", para: true },
    { baslik: "Tahsil Edilen İşçilik", deger: formatPara(tahsilEdilen), alt: "ödemesi tamamlanan araçlar", para: true },
  ];

  return (
    <div
      className="mx-auto flex w-full max-w-4xl flex-col"
      data-density="compact"
      style={{ gap: "var(--ot-space-5)" }}
    >
      <Link
        href="/panel/ustalar"
        style={{ fontSize: "var(--ot-text-label-size)", fontWeight: 700, color: "var(--ot-brand)" }}
        className="hover:underline"
      >
        ← Ustalar
      </Link>

      {/* Başlık */}
      <div>
        <p style={{ fontSize: "var(--ot-text-label-size)", fontWeight: 700, letterSpacing: "var(--ot-text-label-spacing)", textTransform: "uppercase", color: "var(--ot-text-muted)" }}>
          Personel
        </p>
        <h1 style={{ fontSize: "var(--ot-text-display-size)", fontWeight: "var(--ot-text-display-weight)" as React.CSSProperties["fontWeight"], color: "var(--ot-text-primary)", lineHeight: "var(--ot-text-display-lh)" }}>
          {usta.name}
        </h1>
        <p style={{ marginTop: "2px", fontSize: "var(--ot-text-body-size)", fontFamily: "monospace", color: "var(--ot-text-muted)" }}>
          {usta.email}
        </p>
      </div>

      {/* Kazanç özeti şeridi */}
      <div
        className="grid grid-cols-3 overflow-hidden rounded-2xl"
        style={{ border: "1px solid var(--ot-border-subtle)", background: "var(--ot-surface-raised)", boxShadow: "var(--ot-shadow-sm)" }}
      >
        {ozetler.map((k, i) => (
          <div
            key={k.baslik}
            className="flex flex-col gap-1 px-4 py-3"
            style={{ borderRight: i < 2 ? "1px solid var(--ot-border-subtle)" : undefined }}
          >
            <p style={{ fontSize: "10px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--ot-text-muted)" }}>
              {k.baslik}
            </p>
            <p style={{ fontSize: "var(--ot-text-heading-size)", fontWeight: 900, fontVariantNumeric: "tabular-nums", color: k.para && Number(k.deger.replace(/\D/g, "")) > 0 ? "var(--ot-brand)" : "var(--ot-text-primary)" }}>
              {k.deger}
            </p>
            <p style={{ fontSize: "10px", color: "var(--ot-text-muted)" }}>
              {k.alt}
            </p>
          </div>
        ))}
      </div>

      {/* Alt ızgara: Araçlar + Düzenleme formu */}
      <div className="grid gap-5 md:grid-cols-[1fr_320px] md:items-start">
        <UstaAracSekmeleri aktifAraclar={aktifAraclar} tamamlananlar={tamamlananlar} />

        <div
          className="rounded-2xl p-4"
          style={{ background: "var(--ot-surface-raised)", border: "1px solid var(--ot-border-subtle)", boxShadow: "var(--ot-shadow-sm)" }}
        >
          <p
            className="mb-3"
            style={{ fontSize: "var(--ot-text-label-size)", fontWeight: 700, letterSpacing: "var(--ot-text-label-spacing)", textTransform: "uppercase", color: "var(--ot-text-muted)" }}
          >
            Usta Bilgileri
          </p>
          <UstaGuncelleForm ustaId={usta.id} name={usta.name} email={usta.email} />

          {/* Tehlikeli bölge — usta sil */}
          <div
            className="mt-4 rounded-lg px-3 py-3 flex flex-col gap-2"
            style={{
              border: "1px solid color-mix(in srgb, var(--ot-danger) 30%, transparent)",
              background: "var(--ot-danger-subtle)",
            }}
          >
            <p style={{ fontSize: "var(--ot-text-label-size)", fontWeight: 800, color: "var(--ot-danger)", textTransform: "uppercase", letterSpacing: "var(--ot-text-label-spacing)" }}>
              Tehlikeli Bölge
            </p>
            <p style={{ fontSize: "var(--ot-text-caption-size)", color: "var(--ot-text-secondary)" }}>
              Usta silinince tüm araç ve işlem geçmişi korunur, ancak bu hesaba erişilemez.
            </p>
            <UstaSilButonu id={usta.id} ad={usta.name} />
          </div>
        </div>
      </div>
    </div>
  );
}