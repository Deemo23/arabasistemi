"use client";

import { useState, useMemo } from "react";
import Link from "next/link";

const para = new Intl.NumberFormat("tr-TR", {
  style: "currency",
  currency: "TRY",
  maximumFractionDigits: 0,
});

type Arac = {
  id: string;
  plate: string;
  customerName: string;
  brand: string;
  model: string;
  labor: number;
  collectedAmount: number;
  discount: number;
  stokParcaKari: number;
  stokDisiParcaKari: number;
  paidAt: string | null;
  paymentMethod: string | null;
  ustAdi: string;
};

type KasaSatis = {
  amount: number;
  paymentMethod: string;
  createdAt: string;
};

type FaturaGider = {
  date: string;
  tutar: number;
};

const ODEME_YONTEMLERI: { key: string; label: string; renk: string }[] = [
  { key: "NAKIT",       label: "Nakit",       renk: "var(--theme-accent)" },
  { key: "HAVALE",      label: "Havale",      renk: "#63b3ed" },
  { key: "KREDI_KARTI", label: "Kredi Kartı", renk: "#b794f4" },
  { key: "FATURA",      label: "Fatura",      renk: "#fc8181" },
  { key: "ACIK_HESAP",  label: "Açık Hesap",  renk: "#f6ad55" },
];

function donemFiltrele<T extends { paidAt?: string | null; createdAt?: string }>(
  liste: T[],
  bas: Date | null,
  bit: Date | null
): T[] {
  if (!bas && !bit) return liste;
  return liste.filter((item) => {
    const tarihStr = item.paidAt !== undefined ? item.paidAt : item.createdAt;
    if (!tarihStr) return false;
    const t = new Date(tarihStr);
    if (bas && t < bas) return false;
    if (bit && t > bit) return false;
    return true;
  });
}

function KpiKart({
  baslik, deger, aciklama, renk, cerceve, ustCizgi, soluk, href, donemQuery,
}: {
  baslik: string;
  deger: string;
  aciklama?: string;
  renk?: string;
  cerceve?: string;
  ustCizgi?: string;
  soluk?: boolean;
  href?: string;
  donemQuery?: string;
}) {
  const icerik = (
    <div
      className="flex flex-col gap-1.5 rounded-2xl p-5 transition-opacity"
      style={{
        background: "var(--theme-surface)",
        border: cerceve ?? "1px solid var(--theme-border)",
        borderTop: ustCizgi ? `3px solid ${ustCizgi}` : cerceve ? undefined : "1px solid var(--theme-border)",
        opacity: soluk ? 0.55 : 1,
        cursor: href ? "pointer" : undefined,
      }}
    >
      <p className="text-[10px] font-black uppercase tracking-widest" style={{ color: "var(--theme-muted)" }}>
        {baslik}
        {href && <span className="ml-1 opacity-50">›</span>}
      </p>
      <p
        className="font-black leading-none"
        style={{
          color: soluk ? "var(--theme-muted)" : (renk ?? "var(--theme-text)"),
          fontSize: "clamp(1.25rem, 2.5vw, 1.75rem)",
          letterSpacing: "-0.02em",
        }}
      >
        {deger}
      </p>
      {aciklama && (
        <p className="text-[11px] leading-snug" style={{ color: "var(--theme-muted)" }}>
          {aciklama}
        </p>
      )}
    </div>
  );

  if (href) {
    const url = donemQuery ? `${href}?${donemQuery}` : href;
    return <Link href={url} style={{ color: "inherit", textDecoration: "none" }}>{icerik}</Link>;
  }
  return icerik;
}

export default function CiroDashboard({
  araclar,
  faturaGiderListesi = [],
  kasaSatislari = [],
}: {
  araclar: Arac[];
  faturaGiderListesi?: FaturaGider[];
  kasaSatislari?: KasaSatis[];
}) {
  const bugun = new Date();
  const buAyBaslangic = new Date(bugun.getFullYear(), bugun.getMonth(), 1).toISOString().slice(0, 10);
  const [donemBaslangic, setDonemBaslangic] = useState(buAyBaslangic);
  const [donemBitis, setDonemBitis] = useState("");

  const bas = donemBaslangic ? new Date(donemBaslangic) : null;
  // Bitiş gününü dahil etmek için günün sonunu yerel saatle değil UTC+3 (TR) ile hesapla
  // "2026-08-28" → o günün yerel gece 23:59:59'u — tarih string'ine T23:59:59 eklemek
  // tarayıcının yerel saatini kullanır; TR için UTC 20:59:59 = gece ödemeler kapsam dışı kalır.
  // Bunun yerine bir sonraki günün başı (exclusive) alınır — bu tüm timezone'larda doğru çalışır.
  const bit = donemBitis
    ? (() => { const d = new Date(donemBitis); d.setDate(d.getDate() + 1); return d; })()
    : null;

  const fa = useMemo(() => donemFiltrele(araclar, bas, bit), [araclar, bas, bit]);
  const fk = useMemo(
    () => kasaSatislari.filter((k) => {
      const t = new Date(k.createdAt);
      if (bas && t < bas) return false;
      if (bit && t > bit) return false;
      return true;
    }),
    [kasaSatislari, bas, bit]
  );

  // Dönem query string'i detay sayfalarına geçmek için
  const donemQuery = [
    donemBaslangic ? `bas=${donemBaslangic}` : "",
    donemBitis ? `bit=${donemBitis}` : "",
  ].filter(Boolean).join("&");

  // ── Tahsilat hesapları
  const iscilik = useMemo(() => fa.reduce((t, v) => t + Math.max(0, v.labor - v.discount), 0), [fa]);
  const stokParca = useMemo(() => fa.reduce((t, v) => t + v.stokParcaKari, 0), [fa]);
  const stokDisiParca = useMemo(() => fa.reduce((t, v) => t + v.stokDisiParcaKari, 0), [fa]);
  const kasaGelir = useMemo(() => fk.reduce((t, k) => t + k.amount, 0), [fk]);
  const brutKar = iscilik + stokParca + stokDisiParca + kasaGelir;

  // ── Gider: fatura tarihi seçili döneme göre filtrelenir
  const faturaGider = useMemo(
    () => faturaGiderListesi
      .filter((f) => {
        const t = new Date(f.date);
        if (bas && t < bas) return false;
        if (bit && t > bit) return false;
        return true;
      })
      .reduce((t, f) => t + f.tutar, 0),
    [faturaGiderListesi, bas, bit]
  );
  const netKar = brutKar - faturaGider;

  // ── Ödeme yöntemi
  const odemeMap = useMemo(() => {
    const map: Record<string, number> = {};
    for (const v of fa) {
      const y = v.paymentMethod ?? "DIGER";
      map[y] = (map[y] ?? 0) + v.collectedAmount;
    }
    for (const k of fk) {
      const y = k.paymentMethod ?? "NAKIT";
      map[y] = (map[y] ?? 0) + k.amount;
    }
    return map;
  }, [fa, fk]);

  const hizliDonem = (ay: number) => {
    const simdi = new Date();
    const b = new Date(simdi.getFullYear(), simdi.getMonth() - ay, 1);
    setDonemBaslangic(b.toISOString().slice(0, 10));
    setDonemBitis(simdi.toISOString().slice(0, 10));
  };

  const INP = "rounded-lg px-3 py-2 text-sm outline-none";
  const INP_STYLE = { border: "1px solid var(--theme-border)", background: "var(--theme-surface-soft)", color: "var(--theme-text)" };
  const BTN_STYLE = { border: "1px solid var(--theme-border)", color: "var(--theme-muted)", background: "var(--theme-surface-soft)" };

  const ODEME_IKONLAR: Record<string, string> = {
    NAKIT: "💵", HAVALE: "🏦", KREDI_KARTI: "💳", FATURA: "🧾", ACIK_HESAP: "📋",
  };
  const ODEME_BG: Record<string, string> = {
    NAKIT:       "rgba(245,197,24,0.08)",
    HAVALE:      "rgba(99,179,237,0.08)",
    KREDI_KARTI: "rgba(183,148,244,0.08)",
    FATURA:      "rgba(252,129,129,0.08)",
    ACIK_HESAP:  "rgba(246,173,85,0.08)",
  };

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-7">
      {/* Başlık */}
      <div>
        <p className="text-xs font-bold" style={{ color: "var(--theme-muted)" }}>Finans</p>
        <h1 className="text-xl font-black" style={{ color: "var(--theme-text)" }}>Cari Ekstre</h1>
        <p className="mt-0.5 text-xs" style={{ color: "var(--theme-muted)" }}>
          Tamamlanan araçların gelir ve kâr özeti — kutulara tıklayarak detay görün
        </p>
      </div>

      {/* Dönem filtresi */}
      <div
        className="flex flex-wrap items-end gap-3 rounded-2xl p-4"
        style={{
          background: "var(--theme-surface-soft)",
          border: "1px solid var(--theme-border)",
          borderBottom: "2px solid var(--theme-border)",
        }}
      >
        <div className="flex flex-col gap-1">
          <label className="text-xs font-semibold" style={{ color: "var(--theme-muted)" }}>Başlangıç</label>
          <input type="date" value={donemBaslangic} onChange={(e) => setDonemBaslangic(e.target.value)} className={INP} style={INP_STYLE} />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs font-semibold" style={{ color: "var(--theme-muted)" }}>Bitiş</label>
          <input type="date" value={donemBitis} onChange={(e) => setDonemBitis(e.target.value)} className={INP} style={INP_STYLE} />
        </div>
        <div className="flex flex-wrap gap-2">
          {[{ label: "Bu ay", ay: 0 }, { label: "3 ay", ay: 3 }, { label: "6 ay", ay: 6 }, { label: "1 yıl", ay: 12 }].map((b) => (
            <button key={b.label} onClick={() => hizliDonem(b.ay)} className="rounded-lg px-3 py-2 text-xs font-semibold transition hover:opacity-80" style={BTN_STYLE}>{b.label}</button>
          ))}
          <button onClick={() => { setDonemBaslangic(""); setDonemBitis(""); }} className="rounded-lg px-3 py-2 text-xs font-semibold transition hover:opacity-80" style={BTN_STYLE}>Tümü</button>
        </div>
      </div>

      {/* ── Tahsilat kırılımı — tıklanabilir ── */}
      <div>
        <h2 className="mb-3 text-[10px] font-black uppercase tracking-widest" style={{ color: "var(--theme-muted)" }}>
          Kâr Kırılımı (Net)
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <KpiKart
            baslik="İşçilik"
            deger={para.format(iscilik)}
            aciklama={`${fa.length} araçtan (iskonto düşülmüş)`}
            soluk={iscilik === 0}
            href="/panel/ciro/iscilik"
            donemQuery={donemQuery}
          />
          <KpiKart
            baslik="Stok Parça Kârı"
            deger={para.format(stokParca)}
            aciklama="Stoktan çekilen parçalar (satış − alış)"
            soluk={stokParca === 0}
            href="/panel/ciro/stok-parca"
            donemQuery={donemQuery}
          />
          <KpiKart
            baslik="Stok Dışı Parça Kârı"
            deger={para.format(stokDisiParca)}
            aciklama="Elle eklenen parçalar (satış − alış)"
            soluk={stokDisiParca === 0}
            href="/panel/ciro/stok-disi-parca"
            donemQuery={donemQuery}
          />
          <KpiKart
            baslik="Kasa Müşterisi"
            deger={para.format(kasaGelir)}
            aciklama={`${fk.length} işlemden`}
            soluk={kasaGelir === 0}
            href="/panel/ciro/kasa"
            donemQuery={donemQuery}
          />
        </div>
      </div>

      {/* ── Kâr/Gider özet grubu ── */}
      <div className="rounded-3xl p-4" style={{ background: "var(--theme-surface-soft)", border: "1px solid var(--theme-border)" }}>
        <h2 className="mb-3 text-[10px] font-black uppercase tracking-widest" style={{ color: "var(--theme-muted)" }}>Kâr Özeti</h2>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-stretch">
          {/* Brüt Kâr */}
          <div className="flex-1 flex flex-col gap-1.5 rounded-2xl p-5" style={{ background: "var(--theme-surface)", border: "1px solid var(--theme-border)" }}>
            <p className="text-[10px] font-black uppercase tracking-widest" style={{ color: "var(--theme-muted)" }}>Brüt Kâr</p>
            <p className="font-black leading-none" style={{ color: "var(--theme-text)", fontSize: "clamp(1.25rem,2.5vw,1.75rem)", letterSpacing: "-0.02em" }}>{para.format(brutKar)}</p>
            <p className="text-[11px]" style={{ color: "var(--theme-muted)" }}>İşçilik + Parça kârları + Kasa</p>
          </div>
          <div className="hidden sm:flex items-center justify-center text-2xl font-black shrink-0 w-8" style={{ color: "var(--theme-muted)" }}>−</div>
          {/* Gider */}
          <div className="flex-1 flex flex-col gap-1.5 rounded-2xl p-5" style={{ background: "var(--theme-surface)", border: "1px solid var(--theme-border)" }}>
            <p className="text-[10px] font-black uppercase tracking-widest" style={{ color: "var(--theme-muted)" }}>Gider</p>
            <p className="font-black leading-none" style={{ color: "#ef4444", fontSize: "clamp(1.25rem,2.5vw,1.75rem)", letterSpacing: "-0.02em" }}>{para.format(faturaGider)}</p>
            <p className="text-[11px]" style={{ color: "var(--theme-muted)" }}>Fatura giderleri (seçili dönem)</p>
          </div>
          <div className="hidden sm:flex items-center justify-center text-2xl font-black shrink-0 w-8" style={{ color: "var(--theme-muted)" }}>=</div>
          {/* Net Kâr */}
          <div
            className="flex-1 flex flex-col gap-1.5 rounded-2xl p-5"
            style={{
              background: "var(--theme-surface)",
              border: `2px solid ${netKar >= 0 ? "var(--theme-accent)" : "#ef4444"}`,
              boxShadow: netKar >= 0 ? "0 0 0 4px rgba(245,197,24,0.08)" : "0 0 0 4px rgba(239,68,68,0.08)",
            }}
          >
            <p className="text-[10px] font-black uppercase tracking-widest" style={{ color: "var(--theme-muted)" }}>Net Kâr</p>
            <p
              className="font-black leading-none"
              style={{
                color: netKar >= 0 ? "var(--theme-accent)" : "#ef4444",
                fontSize: "clamp(1.6rem,3.5vw,2.25rem)",
                letterSpacing: "-0.03em",
              }}
            >
              {para.format(netKar)}
            </p>
            <p className="text-[11px]" style={{ color: "var(--theme-muted)" }}>Brüt Kâr − Fatura Giderleri</p>
          </div>
        </div>
      </div>

      {/* ── Ödeme yöntemi kırılımı ── */}
      <div>
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="text-[10px] font-black uppercase tracking-widest" style={{ color: "var(--theme-muted)" }}>Ödeme Yöntemine Göre Tahsilat</h2>
          <span className="text-[10px]" style={{ color: "var(--theme-muted)" }}>
            Brüt Kâr dağılımı · <span style={{ color: "var(--theme-accent)", fontWeight: 800 }}>{para.format(brutKar)}</span>
          </span>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {ODEME_YONTEMLERI.map(({ key, label, renk }) => {
            const toplam = odemeMap[key] ?? 0;
            const aktif = toplam > 0;
            return (
              <div
                key={key}
                className="flex flex-col gap-2 rounded-2xl p-4"
                style={{
                  background: aktif ? ODEME_BG[key] : "var(--theme-surface)",
                  border: aktif ? `1px solid ${renk}40` : "1px solid var(--theme-border)",
                  opacity: aktif ? 1 : 0.45,
                }}
              >
                <div className="flex items-center gap-1.5">
                  <span className="text-base">{ODEME_IKONLAR[key]}</span>
                  <p className="text-[10px] font-black uppercase tracking-widest" style={{ color: aktif ? renk : "var(--theme-muted)" }}>{label}</p>
                </div>
                <p className="font-black leading-none" style={{ color: aktif ? renk : "var(--theme-muted)", fontSize: "clamp(1rem,2vw,1.25rem)", letterSpacing: "-0.02em" }}>
                  {para.format(toplam)}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}