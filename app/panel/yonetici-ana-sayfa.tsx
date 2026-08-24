import Link from "next/link";
import { verifySession } from "@/lib/dal";
import { prisma } from "@/lib/prisma";

const para = (n: number) =>
  new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 0 }).format(n);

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
  const stokDisiParçaGider = buAyTamamlananlar.reduce((t, a) =>
    t + a.parts.reduce((s, p) => {
      if (p.stockItemId) return s;
      return s + Number(p.buyPrice ?? 0) * p.quantity;
    }, 0), 0);
  const toplamGider = faturaGider + stokDisiParçaGider;
  const netKar = buAyBrutKar - toplamGider;
  const toplamAlacak = bekleyenOdemeler.reduce((t, a) => t + Number(a.paidAmount ?? 0) - Number(a.collectedAmount ?? 0), 0);

  const tarihYaz = (d: Date) =>
    `${d.getDate().toString().padStart(2, "0")}.${(d.getMonth() + 1).toString().padStart(2, "0")}`;

  // Bölüm başlığı bileşeni
  const BolumBaslik = ({ children }: { children: string }) => (
    <p className="text-[11px] font-black uppercase tracking-[0.12em]" style={{ color: "var(--theme-text)", opacity: 0.5 }}>
      {children}
    </p>
  );

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5">

      {/* ── Başlık ── */}
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-xs font-black uppercase tracking-widest" style={{ color: "var(--theme-accent)" }}>
            Yönetici Paneli
          </p>
          <h1 className="mt-0.5 text-2xl font-black" style={{ color: "var(--theme-text)" }}>Ana Sayfa</h1>
        </div>
        {/* Tarih — aynı taban çizgisi, rozet içinde */}
        <div
          className="mb-0.5 rounded-lg px-3 py-1.5"
          style={{ background: "var(--theme-surface-soft)", border: "1px solid var(--theme-border)" }}
        >
          <p className="text-[11px] font-bold" style={{ color: "var(--theme-muted)" }}>
            {new Date().toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" })}
          </p>
        </div>
      </div>

      {/* ── Bu Ay Finansal Şerit ── */}
      <div className="overflow-hidden rounded-2xl" style={{ border: "1px solid var(--theme-border)" }}>
        <div className="px-5 py-2.5" style={{ background: "var(--theme-surface-soft)", borderBottom: "1px solid var(--theme-border)" }}>
          <p className="text-[10px] font-black uppercase tracking-widest" style={{ color: "var(--theme-muted)" }}>
            Bu Ay · {bugun.toLocaleDateString("tr-TR", { month: "long", year: "numeric" })}
          </p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4" style={{ background: "var(--theme-surface)" }}>
          {/* Tamamlanan — nötr */}
          <Link href="/panel/tamamlanan-araclar" className="flex flex-col gap-1 p-5 transition hover:opacity-75"
            style={{ borderRight: "1px solid var(--theme-border)" }}>
            <p className="text-[10px] font-black uppercase tracking-widest" style={{ color: "var(--theme-muted)" }}>Tamamlanan</p>
            <p className="font-black leading-none" style={{ color: "var(--theme-text)", fontSize: "clamp(1.1rem,2.5vw,1.4rem)", letterSpacing: "-0.02em" }}>
              {buAyTamamlananlar.length}
            </p>
            <p className="text-[11px]" style={{ color: "var(--theme-muted)" }}>araç</p>
          </Link>
          {/* Brüt Kâr — ara değer, orta ağırlık */}
          <Link href="/panel/ciro" className="flex flex-col gap-1 p-5 transition hover:opacity-75"
            style={{ borderRight: "1px solid var(--theme-border)" }}>
            <p className="text-[10px] font-black uppercase tracking-widest" style={{ color: "var(--theme-muted)" }}>Brüt Kâr</p>
            <p className="font-black leading-none" style={{ color: buAyBrutKar > 0 ? "var(--theme-accent)" : "var(--theme-muted)", fontSize: "clamp(1.1rem,2.5vw,1.4rem)", letterSpacing: "-0.02em" }}>
              {para(buAyBrutKar)}
            </p>
            <p className="text-[11px]" style={{ color: "var(--theme-muted)" }}>tahsilat + kasa</p>
          </Link>
          {/* Gider — 0'da nötr, >0'da kırmızı */}
          <Link href="/panel/faturalar" className="flex flex-col gap-1 p-5 transition hover:opacity-75"
            style={{ borderRight: "1px solid var(--theme-border)" }}>
            <p className="text-[10px] font-black uppercase tracking-widest" style={{ color: "var(--theme-muted)" }}>Gider</p>
            <p className="font-black leading-none" style={{ color: toplamGider > 0 ? "#ef4444" : "var(--theme-muted)", fontSize: "clamp(1.1rem,2.5vw,1.4rem)", letterSpacing: "-0.02em" }}>
              {para(toplamGider)}
            </p>
            <p className="text-[11px]" style={{ color: "var(--theme-muted)" }}>faturalar toplamı</p>
          </Link>
          {/* Net Kâr — odak noktası, en büyük */}
          <Link href="/panel/ciro" className="flex flex-col gap-1 p-5 transition hover:opacity-75"
            style={{ background: netKar > 0 ? "rgba(245,197,24,0.05)" : netKar < 0 ? "rgba(239,68,68,0.05)" : "var(--theme-surface)" }}>
            <p className="text-[10px] font-black uppercase tracking-widest" style={{ color: "var(--theme-muted)" }}>Net Kâr</p>
            <p className="font-black leading-none" style={{
              color: netKar > 0 ? "var(--theme-accent)" : netKar < 0 ? "#ef4444" : "var(--theme-muted)",
              fontSize: "clamp(1.6rem,3.5vw,2.1rem)",
              letterSpacing: "-0.03em",
            }}>
              {para(netKar)}
            </p>
            <p className="text-[11px]" style={{ color: "var(--theme-muted)" }}>brüt − gider</p>
          </Link>
        </div>
      </div>

      {/* ── Araç Akışı + Genel Durum ── */}
      <div className="grid gap-4 md:grid-cols-3 md:items-stretch">

        {/* Araç Akışı — yatay süreç çizgisi */}
        <div className="md:col-span-2 flex flex-col gap-3">
          <BolumBaslik>Araç Akışı</BolumBaslik>
          {/* Tek sıra 4 kart + ok işaretleri */}
          <div className="grid grid-cols-4 items-stretch gap-0 overflow-hidden rounded-2xl" style={{ border: "1px solid var(--theme-border)" }}>
            {[
              { href: "/panel/araclar", baslik: "Beklemede", deger: beklemedeSayisi, aciklama: "Usta çalışıyor", vurguRenk: "var(--theme-text)", vurguBg: "var(--theme-surface)" },
              { href: "/panel/araclar", baslik: "Fiyatlandırma", deger: fiyatlandirmaSayisi, aciklama: "Fiyat girilecek", vurguRenk: "var(--theme-accent)", vurguBg: "rgba(245,197,24,0.07)" },
              { href: "/panel/araclar", baslik: "Ödeme", deger: odemeSayisi, aciklama: "Tahsilat bekliyor", vurguRenk: "#60a5fa", vurguBg: "rgba(96,165,250,0.07)" },
              { href: "/panel/tamamlanan-araclar", baslik: "Tamamlanan", deger: tamamlananSayisi, aciklama: "Kapanmış işler", vurguRenk: "#4ade80", vurguBg: "rgba(74,222,128,0.06)" },
            ].map((k, i) => {
              const sonKart = i === 3;
              // Tamamlanan kart: değerden bağımsız, her zaman hafif yeşil (başarı hissi)
              const tamamlananKart = i === 3;
              const aktif = tamamlananKart ? true : k.deger > 0;
              return (
                <div key={k.baslik} className="relative flex" style={{ borderRight: !sonKart ? "1px solid var(--theme-border)" : "none" }}>
                  <Link
                    href={k.href}
                    className="flex flex-1 flex-col gap-1.5 p-3 sm:p-4 transition hover:opacity-75"
                    style={{
                      background: aktif ? k.vurguBg : "var(--theme-surface)",
                      borderTop: tamamlananKart ? "2px solid rgba(74,222,128,0.5)" : "none",
                    }}
                  >
                    <p className="text-[9px] font-black uppercase tracking-widest truncate" style={{ color: aktif ? k.vurguRenk : "var(--theme-muted)", opacity: tamamlananKart ? 0.8 : 1 }}>
                      {k.baslik}
                    </p>
                    <p className="text-2xl font-black tabular-nums leading-none" style={{ color: aktif ? k.vurguRenk : "var(--theme-muted)" }}>
                      {k.deger}
                    </p>
                    <p className="text-[10px] truncate" style={{ color: "var(--theme-muted)" }}>{k.aciklama}</p>
                  </Link>
                  {/* Ok işareti araya */}
                  {!sonKart && (
                    <div className="absolute -right-3 top-1/2 z-10 -translate-y-1/2 flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-black"
                      style={{ background: "var(--theme-surface-soft)", border: "1px solid var(--theme-border)", color: "var(--theme-muted)" }}>
                      →
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Genel Durum — sağ sütun, h-full hizalama */}
        <div className="flex flex-col gap-3">
          <BolumBaslik>Genel Durum</BolumBaslik>
          <div className="flex flex-1 flex-col gap-2 justify-between">
            {/* Ustalar */}
            <Link href="/panel/ustalar"
              className="flex items-center justify-between rounded-xl px-4 py-3 transition hover:opacity-75"
              style={{ background: "var(--theme-surface)", border: "1px solid var(--theme-border)" }}>
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest" style={{ color: "var(--theme-muted)" }}>Ustalar</p>
                <p className="text-[11px] mt-0.5" style={{ color: "var(--theme-muted)" }}>Aktif usta hesabı</p>
              </div>
              <p className="font-black tabular-nums" style={{ color: "var(--theme-text)", fontSize: "clamp(1rem,2vw,1.2rem)", letterSpacing: "-0.02em" }}>
                {ustaSayisi}
              </p>
            </Link>
            {/* Stok Değeri */}
            <Link href="/panel/stok"
              className="flex items-center justify-between rounded-xl px-4 py-3 transition hover:opacity-75"
              style={{ background: "var(--theme-surface)", border: "1px solid var(--theme-border)" }}>
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest" style={{ color: "var(--theme-muted)" }}>Stok Değeri</p>
                <p className="text-[11px] mt-0.5" style={{ color: "var(--theme-muted)" }}>Depodaki maliyet</p>
              </div>
              <p className="font-black tabular-nums" style={{ color: stokDegeri > 0 ? "var(--theme-accent)" : "var(--theme-muted)", fontSize: "clamp(0.85rem,1.5vw,1rem)", letterSpacing: "-0.02em" }}>
                {para(stokDegeri)}
              </p>
            </Link>
            {/* Düşük Stok — alarm */}
            <Link href="/panel/uyarilar"
              className="flex items-center justify-between rounded-xl px-4 py-3 transition hover:opacity-75"
              style={{
                background: dusukStokSayisi > 0 ? "rgba(239,68,68,0.07)" : "var(--theme-surface)",
                border: dusukStokSayisi > 0 ? "1px solid rgba(239,68,68,0.35)" : "1px solid var(--theme-border)",
              }}>
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest" style={{ color: dusukStokSayisi > 0 ? "#ef4444" : "var(--theme-muted)" }}>
                  Düşük Stok {dusukStokSayisi > 0 ? "⚠" : ""}
                </p>
                <p className="text-[11px] mt-0.5" style={{ color: "var(--theme-muted)" }}>Ürün kritik seviyede</p>
              </div>
              <p className="font-black tabular-nums" style={{ color: dusukStokSayisi > 0 ? "#ef4444" : "var(--theme-muted)", fontSize: "clamp(1rem,2vw,1.2rem)", letterSpacing: "-0.02em" }}>
                {dusukStokSayisi}
              </p>
            </Link>
          </div>
        </div>
      </div>

      {/* ── Ödeme Bekleyen Araçlar ── */}
      {bekleyenOdemeler.length > 0 && (
        <div className="overflow-hidden rounded-2xl" style={{ border: "1px solid rgba(96,165,250,0.3)", background: "rgba(96,165,250,0.04)" }}>
          <div className="flex items-center justify-between px-5 py-3" style={{ borderBottom: "1px solid rgba(96,165,250,0.2)" }}>
            <p className="text-[10px] font-black uppercase tracking-widest" style={{ color: "#60a5fa" }}>
              Ödeme Bekleyen · {odemeSayisi} araç
            </p>
            {toplamAlacak > 0 && (
              <p className="text-sm font-black" style={{ color: "#60a5fa" }}>
                Toplam: {para(Math.abs(toplamAlacak))} alacak
              </p>
            )}
          </div>
          {bekleyenOdemeler.map((a, i) => {
            const kalan = Number(a.paidAmount ?? 0) - Number(a.collectedAmount ?? 0);
            return (
              <Link key={a.id} href={`/panel/araclar/${a.id}`}
                className="flex items-center justify-between px-5 py-3 transition hover:opacity-80"
                style={{ borderBottom: i < bekleyenOdemeler.length - 1 ? "1px solid rgba(96,165,250,0.15)" : "none" }}>
                <div>
                  <p className="font-bold text-sm" style={{ color: "var(--theme-text)" }}>{a.plate}</p>
                  <p className="text-xs" style={{ color: "var(--theme-muted)" }}>
                    {a.customerName} · {a.pricedAt ? tarihYaz(a.pricedAt) : "—"}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-black" style={{ color: kalan > 0 ? "var(--theme-accent)" : "#ef4444" }}>
                    {para(Number(a.paidAmount ?? 0))}
                  </p>
                  {kalan < 0 && (
                    <p className="text-[10px]" style={{ color: "#ef4444" }}>{para(Math.abs(kalan))} kalan</p>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {/* ── Hızlı İşlemler ── */}
      <div>
        <BolumBaslik>Hızlı İşlemler</BolumBaslik>
        <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2 md:grid-cols-4">
          {[
            { href: "/panel/araclar/yeni", etiket: "Araç İşleri", baslik: "Araç Ekle", aciklama: "Yeni kayıt oluştur" },
            { href: "/panel/stok-alim", etiket: "Stok", baslik: "Stok Alımı", aciklama: "Yeni alım kaydet" },
            { href: "/panel/kasa-musteri", etiket: "Finans", baslik: "Kasa Müşterisi", aciklama: "Hızlı gelir gir" },
            { href: "/panel/faturalar", etiket: "Finans", baslik: "Fatura Ekle", aciklama: "Gider faturası" },
          ].map((k) => (
            <Link
              key={k.href}
              href={k.href}
              className="group flex items-center justify-between rounded-xl px-4 py-3 transition-all hover:-translate-y-0.5"
              style={{
                background: "var(--theme-surface)",
                border: "1px solid var(--theme-border)",
                cursor: "pointer",
              }}
            >
              <div>
                <p className="text-[9px] font-black uppercase tracking-widest" style={{ color: "var(--theme-muted)" }}>{k.etiket}</p>
                <h2 className="mt-0.5 text-sm font-black" style={{ color: "var(--theme-text)" }}>{k.baslik}</h2>
                <p className="mt-0.5 text-[11px]" style={{ color: "var(--theme-muted)" }}>{k.aciklama}</p>
              </div>
              <span className="ml-3 text-base font-black transition-transform group-hover:translate-x-0.5" style={{ color: "var(--theme-accent)" }}>→</span>
            </Link>
          ))}
        </div>
      </div>

    </div>
  );
}