"use client";

import { useState, useTransition } from "react";
import { faturaSil } from "@/app/actions/fatura";
import { formatPara } from "@/lib/para-format";
import MoneyValue from "@/components/ui/MoneyValue";
import EmptyState from "@/components/ui/EmptyState";
import Button from "@/components/ui/Button";
import SectionHeader from "@/components/ui/SectionHeader";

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

const TH: React.CSSProperties = {
  fontSize: "var(--ot-text-caption-size)",
  fontWeight: 700,
  textTransform: "uppercase",
  letterSpacing: "var(--ot-text-label-spacing)",
  color: "var(--ot-text-muted)",
  padding: "var(--ot-space-2) var(--ot-space-3)",
};

function FaturaKart({ fatura }: { fatura: Fatura }) {
  const [acik, setAcik] = useState(false);
  const [silBeklemede, startSilTransition] = useTransition();

  const toplam = fatura.items.reduce((t, i) => t + i.amount, 0);

  return (
    <div
      style={{
        overflow: "hidden",
        borderRadius: "var(--ot-radius-md)",
        background: "var(--ot-surface-raised)",
        border: "1px solid var(--ot-border-subtle)",
        boxShadow: "var(--ot-shadow-sm)",
      }}
    >
      {/* Başlık satırı */}
      <button
        type="button"
        onClick={() => setAcik((v) => !v)}
        className="fatura-kart-btn"
        style={{
          width: "100%",
          textAlign: "left",
          background: "transparent",
          border: "none",
          cursor: "pointer",
          transition: "background 0.15s",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "var(--ot-space-4)",
            padding: "var(--ot-space-3) var(--ot-space-4)",
          }}
        >
          <div style={{ minWidth: 0, flex: 1 }}>
            <p style={{ fontWeight: 700, fontSize: "var(--ot-text-body-size)", color: "var(--ot-text-primary)", lineHeight: 1.3 }}>
              {fatura.issuer}
            </p>
            <p style={{ fontSize: "var(--ot-text-caption-size)", color: "var(--ot-text-muted)", marginTop: "2px" }}>
              {tarihYaz(fatura.date)}
              {fatura.invoiceNo && <span> · #{fatura.invoiceNo}</span>}
              <span> · {fatura.items.length} kalem</span>
            </p>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "var(--ot-space-3)", flexShrink: 0 }}>
            <MoneyValue amount={toplam} semantics="expense" size="md" bold />
            <span
              style={{
                color: "var(--ot-text-muted)",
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
        <div style={{ borderTop: "1px solid var(--ot-border-subtle)" }}>
          {/* Kalemler tablosu */}
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ background: "var(--ot-surface-sunken)", borderBottom: "1px solid var(--ot-border-strong)" }}>
                <th style={{ ...TH, textAlign: "left" }}>Kalem</th>
                <th style={{ ...TH, textAlign: "right" }}>Tutar</th>
              </tr>
            </thead>
            <tbody>
              {fatura.items.map((item, i) => (
                <tr
                  key={item.id}
                  style={{
                    borderBottom: i < fatura.items.length - 1 ? `1px solid var(--ot-border-subtle)` : "none",
                    background: i % 2 === 1 ? "var(--ot-surface-overlay)" : "var(--ot-surface-raised)",
                  }}
                >
                  <td style={{ padding: "var(--ot-space-2) var(--ot-space-3)", fontSize: "var(--ot-text-body-size)", color: "var(--ot-text-primary)" }}>
                    {item.description}
                  </td>
                  <td style={{ padding: "var(--ot-space-2) var(--ot-space-3)", textAlign: "right" }}>
                    <MoneyValue amount={item.amount} semantics="expense" size="sm" />
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr style={{ background: "var(--ot-surface-sunken)", borderTop: "2px solid var(--ot-border-strong)" }}>
                <td style={{ padding: "var(--ot-space-2) var(--ot-space-3)", fontSize: "var(--ot-text-label-size)", fontWeight: 800, textTransform: "uppercase", letterSpacing: "var(--ot-text-label-spacing)", color: "var(--ot-text-muted)" }}>
                  Toplam
                </td>
                <td style={{ padding: "var(--ot-space-2) var(--ot-space-3)", textAlign: "right" }}>
                  <MoneyValue amount={toplam} semantics="expense" size="sm" bold />
                </td>
              </tr>
            </tfoot>
          </table>

          {/* Not + sil */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "var(--ot-space-4)",
              padding: "var(--ot-space-2) var(--ot-space-4)",
              borderTop: "1px solid var(--ot-border-subtle)",
              background: "var(--ot-surface-sunken)",
            }}
          >
            <div style={{ flex: 1 }}>
              {fatura.note && (
                <p style={{ fontSize: "var(--ot-text-caption-size)", fontStyle: "italic", color: "var(--ot-text-muted)" }}>
                  {fatura.note}
                </p>
              )}
            </div>
            <Button
              variant="danger"
              size="sm"
              loading={silBeklemede}
              onClick={() => {
                if (!window.confirm("Bu fatura silinecek. Emin misiniz?")) return;
                startSilTransition(async () => { await faturaSil(fatura.id); });
              }}
            >
              {silBeklemede ? "Siliniyor..." : "Faturayı Sil"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function FaturaListesi({ faturalar }: { faturalar: Fatura[] }) {
  if (faturalar.length === 0) {
    return (
      <EmptyState
        title="Henüz fatura kaydedilmemiş."
        description="Yukarıdaki formu doldurarak ilk faturanı ekle."
        icon={
          <svg width="40" height="40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
        }
      />
    );
  }

  const genelToplam = faturalar.reduce((t, f) => t + f.items.reduce((ti, i) => ti + i.amount, 0), 0);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--ot-space-3)" }}>
      <SectionHeader
        title={`Fatura Geçmişi · ${faturalar.length} kayıt`}
        action={
          <span style={{ fontSize: "var(--ot-text-body-size)", fontWeight: 800, color: "var(--ot-danger)", fontVariantNumeric: "tabular-nums" }}>
            {formatPara(genelToplam)}
          </span>
        }
      />
      {faturalar.map((f) => (
        <FaturaKart key={f.id} fatura={f} />
      ))}
    </div>
  );
}