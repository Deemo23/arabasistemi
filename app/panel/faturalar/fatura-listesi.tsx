"use client";

import { useState, useTransition } from "react";
import { faturaSil } from "@/app/actions/fatura";

const para = new Intl.NumberFormat("tr-TR", {
  style: "currency",
  currency: "TRY",
  maximumFractionDigits: 2,
});

function tarihYaz(iso: string) {
  const d = new Date(iso);
  return `${d.getDate().toString().padStart(2, "0")}.${(d.getMonth() + 1).toString().padStart(2, "0")}.${d.getFullYear()}`;
}

type FaturaItem = { id: string; description: string; amount: number };
type Fatura = {
  id: string;
  invoiceNo: string | null;
  issuer: string;
  date: string;
  note: string | null;
  items: FaturaItem[];
};

function FaturaKart({ fatura }: { fatura: Fatura }) {
  const [acik, setAcik] = useState(false);
  const [silBeklemede, startSilTransition] = useTransition();

  const toplam = fatura.items.reduce((t, i) => t + i.amount, 0);

  return (
    <div
      className="overflow-hidden rounded-2xl"
      style={{ background: "var(--theme-surface)", border: "1px solid var(--theme-border)" }}
    >
      {/* Başlık satırı — her zaman görünür */}
      <button
        type="button"
        onClick={() => setAcik((v) => !v)}
        className="w-full text-left"
        style={{ background: "transparent" }}
        onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = "var(--theme-surface-soft)"; }}
        onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = "transparent"; }}
      >
        <div className="flex items-center justify-between gap-4 px-5 py-4">
          <div className="flex flex-wrap items-center gap-3 min-w-0">
            <div>
              <p className="font-bold text-sm" style={{ color: "var(--theme-text)" }}>
                {fatura.issuer}
              </p>
              <p className="text-xs" style={{ color: "var(--theme-muted)" }}>
                {tarihYaz(fatura.date)}
                {fatura.invoiceNo && <span> · #{fatura.invoiceNo}</span>}
                <span> · {fatura.items.length} kalem</span>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4 shrink-0">
            <p className="text-lg font-black" style={{ color: "#ef4444" }}>
              {para.format(toplam)}
            </p>
            <span
              style={{
                color: "var(--theme-muted)",
                fontSize: 16,
                transition: "transform 0.2s",
                transform: acik ? "rotate(180deg)" : "rotate(0deg)",
                display: "inline-block",
              }}
            >
              ▾
            </span>
          </div>
        </div>
      </button>

      {/* Açılır detay */}
      {acik && (
        <div style={{ borderTop: "1px solid var(--theme-border)" }}>
          {/* Kalemler tablosu */}
          <div
            className="grid px-5 py-2 text-[10px] font-black uppercase tracking-widest"
            style={{
              gridTemplateColumns: "1fr 140px",
              background: "var(--theme-surface-soft)",
              borderBottom: "1px solid var(--theme-border)",
              color: "var(--theme-muted)",
            }}
          >
            <span>Kalem</span>
            <span className="text-right">Tutar</span>
          </div>

          {fatura.items.map((item, i) => (
            <div
              key={item.id}
              className="grid px-5 py-2.5 text-sm"
              style={{
                gridTemplateColumns: "1fr 140px",
                borderBottom: i < fatura.items.length - 1 ? "1px solid var(--theme-border)" : "none",
              }}
            >
              <span style={{ color: "var(--theme-text)" }}>{item.description}</span>
              <span className="text-right font-semibold" style={{ color: "var(--theme-text)" }}>
                {para.format(item.amount)}
              </span>
            </div>
          ))}

          {/* Toplam + sil */}
          <div
            className="flex items-center justify-between gap-4 px-5 py-3"
            style={{ borderTop: "2px solid var(--theme-border)", background: "var(--theme-surface-soft)" }}
          >
            <div className="flex items-center gap-4">
              <span className="text-xs font-black uppercase tracking-wide" style={{ color: "var(--theme-muted)" }}>Toplam</span>
              <span className="text-base font-black" style={{ color: "#ef4444" }}>{para.format(toplam)}</span>
            </div>

            <div className="flex items-center gap-3">
              {fatura.note && (
                <p className="text-xs italic" style={{ color: "var(--theme-muted)" }}>{fatura.note}</p>
              )}
              <button
                type="button"
                disabled={silBeklemede}
                onClick={() => {
                  if (!window.confirm("Bu fatura silinecek. Emin misiniz?")) return;
                  startSilTransition(async () => {
                    await faturaSil(fatura.id);
                  });
                }}
                className="rounded-lg px-3 py-1.5 text-xs font-bold transition hover:opacity-80 disabled:opacity-50"
                style={{ border: "1px solid rgba(239,68,68,0.3)", color: "#ef4444", background: "rgba(239,68,68,0.06)" }}
              >
                {silBeklemede ? "Siliniyor..." : "Faturayı Sil"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function FaturaListesi({ faturalar }: { faturalar: Fatura[] }) {
  if (faturalar.length === 0) {
    return (
      <div
        className="flex flex-col items-center justify-center gap-3 rounded-2xl py-10 text-center"
        style={{ background: "var(--theme-surface)", border: "1px solid var(--theme-border)" }}
      >
        <span style={{ fontSize: 32, opacity: 0.3 }}>🧾</span>
        <p className="text-sm font-semibold" style={{ color: "var(--theme-muted)" }}>Henüz fatura kaydedilmemiş.</p>
        <p className="text-xs" style={{ color: "var(--theme-muted)", opacity: 0.7 }}>Yukarıdaki formu doldurarak ilk faturanı ekle.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-[10px] font-black uppercase tracking-widest" style={{ color: "var(--theme-muted)" }}>
        Fatura Geçmişi · {faturalar.length} kayıt
      </h2>
      {faturalar.map((f) => (
        <FaturaKart key={f.id} fatura={f} />
      ))}
    </div>
  );
}