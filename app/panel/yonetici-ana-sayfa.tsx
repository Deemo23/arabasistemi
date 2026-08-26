import Link from "next/link";
import { verifySession } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import MoneyValue from "@/components/ui/MoneyValue";
import SectionHeader from "@/components/ui/SectionHeader";

export default async function YoneticiAnaSayfa() {
  const session = await verifySession();

  const bugun = new Date();
  bugun.setHours(0, 0, 0, 0);
  const buAyBaslangic = new Date(bugun.getFullYear(), bugun.getMonth(), 1);

  const [
    ustaSayisi,
    beklemedeSayisi,
    fiyatlandirmaSayisi,
    odemeSayisi,
    tamamlananSayisi,
    dusukStokSayisi,
    stoklar,
    buAyTamamlananlar,
    bekleyenOdemeler,
    kasaSatislari,
    faturalar,
  ] = await Promise.all([
    prisma.user.count({ where: { businessId: session.businessId, role: "MECHANIC" } }),
    prisma.vehicle.count({ where: { businessId: session.businessId, finishedAt: null, status: { not: "CLOSED" } } }),
    prisma.vehicle.count({ where: { businessId: session.businessId, finishedAt: { not: null }, pricedAt: null, status: { not: "CLOSED" } } }),
    prisma.vehicle.count({ where: { businessId: session.businessId, pricedAt: { not: null }, paidAt: null, status: { not: "CLOSED" } } }),
    prisma.vehicle.count({ where: { businessId: session.businessId, status: "CLOSED" } }),
    prisma.stockItem.count({ where: { businessId: session.businessId, quantity: { lte: 2 } } }),
    prisma.stockItem.findMany({ where: { businessId: session.businessId }, select: { buyPrice: true, quantity: true } }),
    prisma.vehicle.findMany({
      where: { businessId: session.businessId, status: "CLOSED", paidAt: { gte: buAyBaslangic } },
      select: { collectedAmount: true, labor: true, discount: true, parts: { select: { sellPrice: true, buyPrice: true, quantity: true, discount: true, stockItemId: true } } },
    }),
    prisma.vehicle.findMany({
      where: { businessId: session.businessId, pricedAt: { not: null }, paidAt: null, status: { not: "CLOSED" } },
      select: { id: true, plate: true, customerName: true, paidAmount: true, collectedAmount: true, pricedAt: true },
      orderBy: { pricedAt: "asc" },
      take: 5,
    }),
    prisma.cashSale.findMany({
      where: { businessId: session.businessId, createdAt: { gte: buAyBaslangic } },
      select: { amount: true },
    }),
    prisma.invoice.findMany({
      where: { businessId: session.businessId },
      select: { items: { select: { amount: true } } },
    }),
  ]);

  const stokDegeri = stoklar.reduce((t, s) => t + Number(s.buyPrice) * s.quantity, 0);
  const buAyTahsilat = buAyTamamlananlar.reduce((t, a) => t + Number(a.collectedAmount ?? 0), 0);
  const buAyKasaGeliri = kasaSatislari.reduce((t, k) => t + Number(k.amount), 0);
  const buAyBrutKar = buAyTahsilat + buAyKasaGeliri;
  const faturaGider = faturalar.reduce((t, f) => t + f.items.reduce((s, i) => s + Number(i.amount), 0), 0);
  const stokDisiParcaGider = buAyTamamlananlar.reduce((t, a) =>
    t + a.parts.reduce((s, p) => {
      if (p.stockItemId) return s;
      return s + Number(p.buyPrice ?? 0) * p.quantity;
    }, 0), 0);
  const toplamGider = faturaGider + stokDisiParcaGider;
  const netKar = buAyBrutKar - toplamGider;
  const toplamAlacak = bekleyenOdemeler.reduce((t, a) => t + Number(a.paidAmount ?? 0) - Number(a.collectedAmount ?? 0), 0);

  const tarihYaz = (d: Date) =>
    `${d.getDate().toString().padStart(2, "0")}.${(d.getMonth() + 1).toString().padStart(2, "0")}`;

  const S = "var(--ot-surface-raised)";
  const B = "var(--ot-border-subtle)";
  const M = "var(--ot-text-muted)";
  const T = "var(--ot-text-primary)";

  return (
    <div
      className="mx-auto flex w-full max-w-5xl flex-col"
      data-density="compact"
      style={{ gap: "var(--ot-space-4)" }}
    >
      {/* Başlık */}
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: "var(--ot-space-4)" }}>
        <div>
          <p style={{ fontSize: "var(--ot-text-caption-size)", fontWeight: 800, textTransform: "uppercase", letterSpacing: "var(--ot-text-label-spacing)", color: M }}>
            Yönetici Paneli
          </p>
          <h1 style={{ marginTop: "2px", fontSize: "var(--ot-text-heading-size)", fontWeight: 900, color: T }}>
            Ana Sayfa
          </h1>
        </div>
        <div style={{ borderRadius: "var(--ot-radius-sm)", padding: "var(--ot-space-1) var(--ot-space-3)", background: "var(--ot-surface-overlay)", border: `1px solid ${B}` }}>
          <p style={{ fontSize: "var(--ot-text-caption-size)", fontWeight: 600, color: M }}>
            {new Date().toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" })}
          </p>
        </div>
      </div>

      {/* Bu Ay Finansal Şerit */}
      <div style={{ overflow: "hidden", borderRadius: "var(--ot-radius-md)", border: `1px solid ${B}`, boxShadow: "var(--ot-shadow-sm)" }}>
        <div style={{ padding: "var(--ot-space-2) var(--ot-space-4)", background: "var(--ot-surface-sunken)", borderBottom: `1px solid ${B}` }}>
          <p style={{ fontSize: "var(--ot-text-caption-size)", fontWeight: 800, textTransform: "uppercase", letterSpacing: "var(--ot-text-label-spacing)", color: M }}>
            Bu Ay · {bugun.toLocaleDateString("tr-TR", { month: "long", year: "numeric" })}
          </p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4" style={{ background: S }}>
          <Link href="/panel/tamamlanan-araclar" className="yap-hover-dim"
            style={{ display: "flex", flexDirection: "column", gap: "var(--ot-space-1)", padding: "var(--ot-space-4)", borderRight: `1px solid ${B}` }}>
            <p style={{ fontSize: "var(--ot-text-caption-size)", fontWeight: 800, textTransform: "uppercase", letterSpacing: "var(--ot-text-label-spacing)", color: M }}>Tamamlanan</p>
            <p style={{ fontWeight: 900, lineHeight: 1, color: T, fontSize: "clamp(1.1rem,2.5vw,1.4rem)", letterSpacing: "-0.02em", fontVariantNumeric: "tabular-nums" }}>
              {buAyTamamlananlar.length}
            </p>
            <p style={{ fontSize: "var(--ot-text-caption-size)", color: M }}>araç</p>
          </Link>

          <Link href="/panel/ciro" className="yap-hover-dim"
            style={{ display: "flex", flexDirection: "column", gap: "var(--ot-space-1)", padding: "var(--ot-space-4)", borderRight: `1px solid ${B}` }}>
            <p style={{ fontSize: "var(--ot-text-caption-size)", fontWeight: 800, textTransform: "uppercase", letterSpacing: "var(--ot-text-label-spacing)", color: M }}>Brüt Kâr</p>
            <MoneyValue amount={buAyBrutKar} semantics={buAyBrutKar > 0 ? "income" : "neutral"} size="lg" bold dimZero />
            <p style={{ fontSize: "var(--ot-text-caption-size)", color: M }}>tahsilat + kasa</p>
          </Link>

          <Link href="/panel/faturalar" className="yap-hover-dim"
            style={{ display: "flex", flexDirection: "column", gap: "var(--ot-space-1)", padding: "var(--ot-space-4)", borderRight: `1px solid ${B}` }}>
            <p style={{ fontSize: "var(--ot-text-caption-size)", fontWeight: 800, textTransform: "uppercase", letterSpacing: "var(--ot-text-label-spacing)", color: M }}>Gider</p>
            <MoneyValue amount={toplamGider} semantics={toplamGider > 0 ? "expense" : "neutral"} size="lg" bold dimZero />
            <p style={{ fontSize: "var(--ot-text-caption-size)", color: M }}>faturalar toplamı</p>
          </Link>

          <Link href="/panel/ciro" className="yap-hover-dim"
            style={{
              display: "flex", flexDirection: "column", gap: "var(--ot-space-1)", padding: "var(--ot-space-4)",
              background: netKar > 0 ? "color-mix(in srgb, var(--ot-brand) 5%, transparent)" : netKar < 0 ? "color-mix(in srgb, var(--ot-danger) 5%, transparent)" : S,
            }}>
            <p style={{ fontSize: "var(--ot-text-caption-size)", fontWeight: 800, textTransform: "uppercase", letterSpacing: "var(--ot-text-label-spacing)", color: M }}>Net Kâr</p>
            <p style={{ fontWeight: 900, lineHeight: 1, fontSize: "clamp(1.6rem,3.5vw,2.1rem)", letterSpacing: "-0.03em", fontVariantNumeric: "tabular-nums", color: netKar > 0 ? "var(--ot-brand)" : netKar < 0 ? "var(--ot-danger)" : M }}>
              <MoneyValue amount={netKar} semantics={netKar > 0 ? "brand" : netKar < 0 ? "expense" : "neutral"} size="lg" bold />
            </p>
            <p style={{ fontSize: "var(--ot-text-caption-size)", color: M }}>brüt − gider</p>
          </Link>
        </div>
      </div>

      {/* Araç Akışı + Genel Durum */}
      <div className="grid gap-4 md:grid-cols-3 md:items-stretch">
        <div className="md:col-span-2 flex flex-col" style={{ gap: "var(--ot-space-3)" }}>
          <SectionHeader title="Araç Akışı" />
          <div className="grid grid-cols-4 items-stretch overflow-hidden" style={{ borderRadius: "var(--ot-radius-md)", border: `1px solid ${B}`, boxShadow: "var(--ot-shadow-sm)" }}>
            {[
              { href: "/panel/araclar", baslik: "Beklemede", deger: beklemedeSayisi, aciklama: "Usta çalışıyor", vurgu: T, bg: "transparent", tamamlanan: false },
              { href: "/panel/araclar", baslik: "Fiyatlandırma", deger: fiyatlandirmaSayisi, aciklama: "Fiyat girilecek", vurgu: "var(--ot-warning)", bg: "color-mix(in srgb, var(--ot-warning) 7%, transparent)", tamamlanan: false },
              { href: "/panel/araclar", baslik: "Ödeme", deger: odemeSayisi, aciklama: "Tahsilat bekliyor", vurgu: "var(--ot-info)", bg: "color-mix(in srgb, var(--ot-info) 7%, transparent)", tamamlanan: false },
              { href: "/panel/tamamlanan-araclar", baslik: "Tamamlanan", deger: tamamlananSayisi, aciklama: "Kapanmış işler", vurgu: "var(--ot-success)", bg: "color-mix(in srgb, var(--ot-success) 6%, transparent)", tamamlanan: true },
            ].map((k, i) => {
              const sonKart = i === 3;
              const aktif = k.tamamlanan || k.deger > 0;
              return (
                <div key={k.baslik} className="relative flex" style={{ borderRight: !sonKart ? `1px solid ${B}` : "none" }}>
                  <Link href={k.href} className="yap-hover-dim"
                    style={{
                      display: "flex", flex: 1, flexDirection: "column", gap: "var(--ot-space-1)",
                      padding: "var(--ot-space-3)",
                      background: aktif ? k.bg : S,
                      borderTop: k.tamamlanan ? "2px solid color-mix(in srgb, var(--ot-success) 50%, transparent)" : "none",
                    }}>
                    <p style={{ fontSize: "9px", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.08em", color: aktif ? k.vurgu : M, opacity: k.tamamlanan ? 0.8 : 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {k.baslik}
                    </p>
                    <p style={{ fontSize: "1.5rem", fontWeight: 900, lineHeight: 1, fontVariantNumeric: "tabular-nums", color: aktif ? k.vurgu : M }}>
                      {k.deger}
                    </p>
                    <p style={{ fontSize: "10px", color: M, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{k.aciklama}</p>
                  </Link>
                  {!sonKart && (
                    <div style={{ position: "absolute", right: "-10px", top: "50%", transform: "translateY(-50%)", zIndex: 10, display: "flex", alignItems: "center", justifyContent: "center", height: "20px", width: "20px", borderRadius: "50%", background: "var(--ot-surface-overlay)", border: `1px solid ${B}`, color: M, fontSize: "10px", fontWeight: 900 }}>
                      →
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Genel Durum */}
        <div style={{ display: "flex", flexDirection: "column", gap: "var(--ot-space-3)" }}>
          <SectionHeader title="Genel Durum" />
          <div style={{ display: "flex", flex: 1, flexDirection: "column", justifyContent: "space-between", gap: "var(--ot-space-2)" }}>
            <Link href="/panel/ustalar" className="yap-hover-dim"
              style={{ display: "flex", alignItems: "center", justifyContent: "space-between", borderRadius: "var(--ot-radius-sm)", padding: "var(--ot-space-2) var(--ot-space-3)", background: S, border: `1px solid ${B}` }}>
              <div>
                <p style={{ fontSize: "var(--ot-text-caption-size)", fontWeight: 800, textTransform: "uppercase", letterSpacing: "var(--ot-text-label-spacing)", color: M }}>Ustalar</p>
                <p style={{ fontSize: "var(--ot-text-caption-size)", marginTop: "2px", color: M }}>Aktif usta hesabı</p>
              </div>
              <p style={{ fontWeight: 900, fontVariantNumeric: "tabular-nums", color: T, fontSize: "clamp(1rem,2vw,1.2rem)", letterSpacing: "-0.02em" }}>
                {ustaSayisi}
              </p>
            </Link>

            <Link href="/panel/stok" className="yap-hover-dim"
              style={{ display: "flex", alignItems: "center", justifyContent: "space-between", borderRadius: "var(--ot-radius-sm)", padding: "var(--ot-space-2) var(--ot-space-3)", background: S, border: `1px solid ${B}` }}>
              <div>
                <p style={{ fontSize: "var(--ot-text-caption-size)", fontWeight: 800, textTransform: "uppercase", letterSpacing: "var(--ot-text-label-spacing)", color: M }}>Stok Değeri</p>
                <p style={{ fontSize: "var(--ot-text-caption-size)", marginTop: "2px", color: M }}>Depodaki maliyet</p>
              </div>
              <MoneyValue amount={stokDegeri} semantics="neutral" size="sm" bold dimZero />
            </Link>

            <Link href="/panel/uyarilar" className="yap-hover-dim"
              style={{
                display: "flex", alignItems: "center", justifyContent: "space-between",
                borderRadius: "var(--ot-radius-sm)", padding: "var(--ot-space-2) var(--ot-space-3)",
                background: dusukStokSayisi > 0 ? "color-mix(in srgb, var(--ot-danger) 7%, transparent)" : S,
                border: dusukStokSayisi > 0 ? "1px solid color-mix(in srgb, var(--ot-danger) 35%, transparent)" : `1px solid ${B}`,
              }}>
              <div>
                <p style={{ fontSize: "var(--ot-text-caption-size)", fontWeight: 800, textTransform: "uppercase", letterSpacing: "var(--ot-text-label-spacing)", color: dusukStokSayisi > 0 ? "var(--ot-danger)" : M }}>
                  Düşük Stok {dusukStokSayisi > 0 ? "⚠" : ""}
                </p>
                <p style={{ fontSize: "var(--ot-text-caption-size)", marginTop: "2px", color: M }}>Ürün kritik seviyede</p>
              </div>
              <p style={{ fontWeight: 900, fontVariantNumeric: "tabular-nums", color: dusukStokSayisi > 0 ? "var(--ot-danger)" : M, fontSize: "clamp(1rem,2vw,1.2rem)", letterSpacing: "-0.02em" }}>
                {dusukStokSayisi}
              </p>
            </Link>
          </div>
        </div>
      </div>

      {/* Ödeme Bekleyen Araçlar */}
      {bekleyenOdemeler.length > 0 && (
        <div style={{
          overflow: "hidden", borderRadius: "var(--ot-radius-md)",
          border: "1px solid color-mix(in srgb, var(--ot-info) 30%, transparent)",
          background: "color-mix(in srgb, var(--ot-info) 4%, transparent)",
          boxShadow: "var(--ot-shadow-sm)",
        }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "var(--ot-space-2) var(--ot-space-4)", borderBottom: "1px solid color-mix(in srgb, var(--ot-info) 20%, transparent)" }}>
            <p style={{ fontSize: "var(--ot-text-caption-size)", fontWeight: 800, textTransform: "uppercase", letterSpacing: "var(--ot-text-label-spacing)", color: "var(--ot-info)" }}>
              Ödeme Bekleyen · {odemeSayisi} araç
            </p>
            {toplamAlacak > 0 && (
              <p style={{ fontSize: "var(--ot-text-body-size)", fontWeight: 900, color: "var(--ot-info)" }}>
                Toplam: <MoneyValue amount={Math.abs(toplamAlacak)} semantics="neutral" size="sm" bold /> alacak
              </p>
            )}
          </div>
          {bekleyenOdemeler.map((a, i) => {
            const kalan = Number(a.paidAmount ?? 0) - Number(a.collectedAmount ?? 0);
            return (
              <Link key={a.id} href={`/panel/araclar/${a.id}`} className="yap-hover-dim"
                style={{
                  display: "flex", alignItems: "center", justifyContent: "space-between",
                  padding: "var(--ot-space-2) var(--ot-space-4)",
                  borderBottom: i < bekleyenOdemeler.length - 1 ? "1px solid color-mix(in srgb, var(--ot-info) 15%, transparent)" : "none",
                }}>
                <div>
                  <p style={{ fontWeight: 700, fontSize: "var(--ot-text-body-size)", color: T }}>{a.plate}</p>
                  <p style={{ fontSize: "var(--ot-text-caption-size)", color: M }}>
                    {a.customerName} · {a.pricedAt ? tarihYaz(a.pricedAt) : "—"}
                  </p>
                </div>
                <div style={{ textAlign: "right" }}>
                  <MoneyValue amount={Number(a.paidAmount ?? 0)} semantics={kalan > 0 ? "neutral" : "expense"} size="sm" bold />
                  {kalan < 0 && (
                    <p style={{ fontSize: "var(--ot-text-caption-size)", color: "var(--ot-danger)" }}>
                      <MoneyValue amount={Math.abs(kalan)} semantics="expense" size="sm" /> kalan
                    </p>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {/* Hızlı İşlemler */}
      <div>
        <SectionHeader title="Hızlı İşlemler" />
        <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2 md:grid-cols-4">
          {[
            { href: "/panel/araclar/yeni", etiket: "Araç İşleri", baslik: "Araç Ekle", aciklama: "Yeni kayıt oluştur" },
            { href: "/panel/stok-alim", etiket: "Stok", baslik: "Stok Alımı", aciklama: "Yeni alım kaydet" },
            { href: "/panel/kasa-musteri", etiket: "Finans", baslik: "Kasa Müşterisi", aciklama: "Hızlı gelir gir" },
            { href: "/panel/faturalar", etiket: "Finans", baslik: "Fatura Ekle", aciklama: "Gider faturası" },
          ].map((k) => (
            <Link key={k.href} href={k.href} className="yap-quicklink"
              style={{
                display: "flex", alignItems: "center", justifyContent: "space-between",
                borderRadius: "var(--ot-radius-sm)",
                padding: "var(--ot-space-2) var(--ot-space-3)",
                background: S,
                border: `1px solid ${B}`,
              }}>
              <div>
                <p style={{ fontSize: "9px", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.08em", color: M }}>{k.etiket}</p>
                <h2 style={{ marginTop: "2px", fontSize: "var(--ot-text-body-size)", fontWeight: 900, color: T }}>{k.baslik}</h2>
                <p style={{ marginTop: "2px", fontSize: "var(--ot-text-caption-size)", color: M }}>{k.aciklama}</p>
              </div>
              <span style={{ marginLeft: "var(--ot-space-3)", fontSize: "var(--ot-text-body-size)", fontWeight: 900, color: M }}>→</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}