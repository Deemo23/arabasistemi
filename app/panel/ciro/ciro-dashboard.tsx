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
  parcaSatisi: number;
  paidAt: string | null;
  ustAdi: string;
};

function donemFiltrele<T extends { paidAt?: string | null }>(
  liste: T[],
  bas: Date | null,
  bit: Date | null
): T[] {
  if (!bas && !bit) return liste;
  return liste.filter((item) => {
    const tarihStr = item.paidAt;
    if (!tarihStr) return false;
    const t = new Date(tarihStr);
    if (bas && t < bas) return false;
    if (bit && t > bit) return false;
    return true;
  });
}

function tarihYaz(iso: string) {
  const d = new Date(iso);
  return `${d.getDate().toString().padStart(2, "0")}.${(d.getMonth() + 1)
    .toString()
    .padStart(2, "0")}.${d.getFullYear()}`;
}

export default function CiroDashboard({ araclar }: { araclar: Arac[] }) {
  const bugun = new Date();
  const buAyBaslangic = new Date(bugun.getFullYear(), bugun.getMonth(), 1)
    .toISOString()
    .slice(0, 10);

  const [donemBaslangic, setDonemBaslangic] = useState(buAyBaslangic);
  const [donemBitis, setDonemBitis] = useState("");
  const [giderInput, setGiderInput] = useState("");

  const bas = donemBaslangic ? new Date(donemBaslangic) : null;
  const bit = donemBitis ? new Date(donemBitis + "T23:59:59") : null;

  const filtreliAraclar = useMemo(
    () => donemFiltrele(araclar, bas, bit),
    [araclar, bas, bit]
  );

  // Brüt kâr = her araçtan alınan para toplamı (collectedAmount)
  const brutKar = useMemo(
    () => filtreliAraclar.reduce((t, v) => t + v.collectedAmount, 0),
    [filtreliAraclar]
  );

  const gider = giderInput ? parseFloat(giderInput.replace(",", ".")) || 0 : 0;
  const netKar = brutKar - gider;

  const hizliDonem = (ay: number) => {
    const simdi = new Date();
    const b = new Date(simdi.getFullYear(), simdi.getMonth() - ay, 1);
    setDonemBaslangic(b.toISOString().slice(0, 10));
    setDonemBitis(simdi.toISOString().slice(0, 10));
  };

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5">
      {/* Başlık */}
      <div>
        <p className="text-xs font-bold" style={{ color: "var(--theme-muted)" }}>Finans</p>
        <h1 className="text-xl font-black" style={{ color: "var(--theme-text)" }}>Cari Ekstre</h1>
        <p className="mt-0.5 text-xs" style={{ color: "var(--theme-muted)" }}>
          Tamamlanan araçların brüt kâr ve net kâr özeti
        </p>
      </div>

      {/* Dönem filtresi */}
      <div
        className="flex flex-wrap items-end gap-3 rounded-2xl p-4"
        style={{ background: "var(--theme-surface)", border: "1px solid var(--theme-border)" }}
      >
        <div className="flex flex-col gap-1">
          <label className="text-xs font-semibold" style={{ color: "var(--theme-muted)" }}>Başlangıç</label>
          <input
            type="date"
            value={donemBaslangic}
            onChange={(e) => setDonemBaslangic(e.target.value)}
            className="rounded-lg px-3 py-2 text-sm outline-none"
            style={{ border: "1px solid var(--theme-border)", background: "var(--theme-surface-soft)", color: "var(--theme-text)" }}
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs font-semibold" style={{ color: "var(--theme-muted)" }}>Bitiş</label>
          <input
            type="date"
            value={donemBitis}
            onChange={(e) => setDonemBitis(e.target.value)}
            className="rounded-lg px-3 py-2 text-sm outline-none"
            style={{ border: "1px solid var(--theme-border)", background: "var(--theme-surface-soft)", color: "var(--theme-text)" }}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {[
            { label: "Bu ay", fn: () => hizliDonem(0) },
            { label: "3 ay", fn: () => hizliDonem(3) },
            { label: "6 ay", fn: () => hizliDonem(6) },
            { label: "1 yıl", fn: () => hizliDonem(12) },
          ].map((b) => (
            <button
              key={b.label}
              onClick={b.fn}
              className="rounded-lg px-3 py-2 text-xs font-semibold transition hover:opacity-80"
              style={{ border: "1px solid var(--theme-border)", color: "var(--theme-muted)", background: "var(--theme-surface-soft)" }}
            >
              {b.label}
            </button>
          ))}
          <button
            onClick={() => { setDonemBaslangic(""); setDonemBitis(""); }}
            className="rounded-lg px-3 py-2 text-xs font-semibold transition hover:opacity-80"
            style={{ border: "1px solid var(--theme-border)", color: "var(--theme-muted)", background: "var(--theme-surface-soft)" }}
          >
            Tümü
          </button>
        </div>
      </div>

      {/* ── 3 büyük KPI ── */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {/* Brüt Kâr */}
        <div
          className="flex flex-col gap-1 rounded-2xl p-5"
          style={{ background: "var(--theme-surface)", border: "1px solid var(--theme-border)" }}
        >
          <p className="text-[11px] font-black uppercase tracking-widest" style={{ color: "var(--theme-muted)" }}>
            Brüt Kâr
          </p>
          <p className="text-3xl font-black" style={{ color: "var(--theme-accent)" }}>
            {para.format(brutKar)}
          </p>
          <p className="text-xs" style={{ color: "var(--theme-muted)" }}>
            {filtreliAraclar.length} araçtan alınan toplam
          </p>
        </div>

        {/* Gider */}
        <div
          className="flex flex-col gap-1 rounded-2xl p-5"
          style={{ background: "var(--theme-surface)", border: "1px solid var(--theme-border)" }}
        >
          <p className="text-[11px] font-black uppercase tracking-widest" style={{ color: "var(--theme-muted)" }}>
            Gider
          </p>
          <input
            type="text"
            inputMode="decimal"
            placeholder="0"
            value={giderInput}
            onChange={(e) => setGiderInput(e.target.value.replace(/[^0-9.,]/g, ""))}
            className="w-full rounded-lg px-3 py-2 text-2xl font-black outline-none"
            style={{
              background: "var(--theme-surface-soft)",
              border: "1px solid var(--theme-border)",
              color: "#ef4444",
            }}
          />
          <p className="text-xs" style={{ color: "var(--theme-muted)" }}>
            Fatura ve diğer giderler
          </p>
        </div>

        {/* Net Kâr */}
        <div
          className="flex flex-col gap-1 rounded-2xl p-5"
          style={{
            background: "var(--theme-surface)",
            border: `2px solid ${netKar >= 0 ? "var(--theme-accent)" : "#ef4444"}`,
          }}
        >
          <p className="text-[11px] font-black uppercase tracking-widest" style={{ color: "var(--theme-muted)" }}>
            Net Kâr
          </p>
          <p
            className="text-3xl font-black"
            style={{ color: netKar >= 0 ? "var(--theme-accent)" : "#ef4444" }}
          >
            {para.format(netKar)}
          </p>
          <p className="text-xs" style={{ color: "var(--theme-muted)" }}>
            Brüt Kâr − Gider
          </p>
        </div>
      </div>

      {/* ── Araç tablosu ── */}
      <div
        className="overflow-hidden rounded-2xl"
        style={{ background: "var(--theme-surface)", border: "1px solid var(--theme-border)" }}
      >
        <div
          className="flex items-center justify-between px-5 py-3"
          style={{ borderBottom: "1px solid var(--theme-border)" }}
        >
          <h2 className="text-sm font-black" style={{ color: "var(--theme-text)" }}>
            Araç Gelirleri ({filtreliAraclar.length})
          </h2>
          <span className="text-xs font-bold" style={{ color: "var(--theme-accent)" }}>
            {para.format(brutKar)}
          </span>
        </div>

        {filtreliAraclar.length === 0 ? (
          <p className="p-8 text-center text-sm" style={{ color: "var(--theme-muted)" }}>
            Seçilen dönemde tamamlanmış araç yok.
          </p>
        ) : (
          <div>
            {/* Tablo başlığı */}
            <div
              className="grid px-5 py-2 text-[10px] font-black uppercase tracking-widest"
              style={{
                gridTemplateColumns: "1fr 1fr 1fr 1fr 1fr",
                color: "var(--theme-muted)",
                borderBottom: "1px solid var(--theme-border)",
              }}
            >
              <span>Plaka / Müşteri</span>
              <span>Usta</span>
              <span>İşçilik</span>
              <span>Brüt Kâr</span>
              <span>Tarih</span>
            </div>

            {[...filtreliAraclar]
              .sort((a, b) => b.collectedAmount - a.collectedAmount)
              .map((v, i) => (
                <Link
                  key={v.id}
                  href={`/panel/araclar/${v.id}`}
                  className="grid px-5 py-3 text-sm transition-colors"
                  style={{
                    gridTemplateColumns: "1fr 1fr 1fr 1fr 1fr",
                    borderBottom: i < filtreliAraclar.length - 1 ? "1px solid var(--theme-border)" : "none",
                    color: "var(--theme-text)",
                  }}
                  onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = "var(--theme-surface-soft)"; }}
                  onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = "transparent"; }}
                >
                  <div>
                    <p className="font-bold">{v.plate}</p>
                    <p className="text-xs" style={{ color: "var(--theme-muted)" }}>
                      {v.customerName} · {v.brand} {v.model}
                    </p>
                  </div>
                  <p className="text-xs self-center" style={{ color: "var(--theme-muted)" }}>{v.ustAdi}</p>
                  <p className="text-xs self-center font-semibold" style={{ color: "var(--theme-text)" }}>
                    {para.format(v.labor)}
                  </p>
                  <p className="font-black self-center" style={{ color: "var(--theme-accent)" }}>
                    {para.format(v.collectedAmount)}
                  </p>
                  <p className="text-xs self-center" style={{ color: "var(--theme-muted)" }}>
                    {v.paidAt ? tarihYaz(v.paidAt) : "—"}
                  </p>
                </Link>
              ))}

            {/* Toplam satırı */}
            <div
              className="grid px-5 py-3 font-black text-sm"
              style={{
                gridTemplateColumns: "1fr 1fr 1fr 1fr 1fr",
                borderTop: "2px solid var(--theme-border)",
                background: "var(--theme-surface-soft)",
              }}
            >
              <span style={{ color: "var(--theme-text)" }}>TOPLAM</span>
              <span />
              <span style={{ color: "var(--theme-text)" }}>
                {para.format(filtreliAraclar.reduce((t, v) => t + v.labor, 0))}
              </span>
              <span style={{ color: "var(--theme-accent)" }}>{para.format(brutKar)}</span>
              <span />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}