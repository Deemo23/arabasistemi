"use client";

import { useState } from "react";
import Link from "next/link";
import { formatPara } from "@/lib/para-format";

type AktifArac = {
  id: string;
  plate: string;
  brand: string;
  model: string;
  customerName: string;
  status: string;
  createdAt: string;
  finishedAt: string | null;
  pricedAt: string | null;
};

type TamamlananArac = {
  id: string;
  plate: string;
  brand: string;
  model: string;
  customerName: string;
  status: string;
  createdAt: string;
  paidAt: string;
  labor: number;
};

const DURUM_RENK: Record<string, string> = {
  OPEN:          "var(--ot-text-muted)",
  WAITING_PARTS: "var(--ot-warning)",
  IN_REPAIR:     "var(--ot-info)",
  READY:         "var(--ot-brand)",
  CLOSED:        "var(--ot-success)",
};

const DURUM_ETIKET: Record<string, string> = {
  OPEN:          "Beklemede",
  WAITING_PARTS: "Parça bekliyor",
  IN_REPAIR:     "Tamirde",
  READY:         "Hazır",
  CLOSED:        "Teslim edildi",
};

function tarihYaz(iso: string) {
  const d = new Date(iso);
  return `${d.getDate().toString().padStart(2, "0")}.${(d.getMonth() + 1).toString().padStart(2, "0")}.${d.getFullYear()}`;
}

function asamaBelirle(arac: AktifArac) {
  if (arac.pricedAt) return "Ödeme bekliyor";
  if (arac.finishedAt) return "Fiyatlandırma";
  return DURUM_ETIKET[arac.status] ?? arac.status;
}

function asamaRenk(arac: AktifArac) {
  if (arac.pricedAt) return "var(--ot-brand)";
  if (arac.finishedAt) return "var(--ot-warning)";
  return DURUM_RENK[arac.status] ?? "var(--ot-text-muted)";
}

export default function UstaAracSekmeleri({
  aktifAraclar,
  tamamlananlar,
}: {
  aktifAraclar: AktifArac[];
  tamamlananlar: TamamlananArac[];
}) {
  const [sekme, setSekme] = useState<"aktif" | "tamamlanan">("aktif");

  return (
    <div
      className="flex flex-col overflow-hidden rounded-2xl"
      style={{ border: "1px solid var(--ot-border-subtle)", background: "var(--ot-surface-raised)", boxShadow: "var(--ot-shadow-sm)" }}
    >
      {/* Sekme başlıkları */}
      <div style={{ display: "flex", borderBottom: "1px solid var(--ot-border-subtle)" }}>
        {(["aktif", "tamamlanan"] as const).map((s) => {
          const sayi = s === "aktif" ? aktifAraclar.length : tamamlananlar.length;
          const aktif = sekme === s;
          return (
            <button
              key={s}
              type="button"
              onClick={() => setSekme(s)}
              className="flex items-center gap-2 px-4 py-3 text-sm font-bold transition-colors"
              style={{
                flex: 1,
                color: aktif ? "var(--ot-brand)" : "var(--ot-text-muted)",
                borderBottom: aktif ? "2px solid var(--ot-brand)" : "2px solid transparent",
                background: aktif ? "var(--ot-surface-overlay)" : "transparent",
              }}
            >
              {s === "aktif" ? "Aktif Araçlar" : "Tamamlanan Araçlar"}
              <span
                style={{
                  borderRadius: "999px",
                  padding: "1px 7px",
                  fontSize: "10px",
                  fontWeight: 800,
                  background: aktif ? "var(--ot-brand)" : "var(--ot-border-subtle)",
                  color: aktif ? "var(--ot-brand-text)" : "var(--ot-text-muted)",
                }}
              >
                {sayi}
              </span>
            </button>
          );
        })}
      </div>

      {/* Sekme içeriği */}
      <div>
        {sekme === "aktif" ? (
          aktifAraclar.length === 0 ? (
            <p
              className="px-4 py-8 text-center"
              style={{ fontSize: "var(--ot-text-body-size)", color: "var(--ot-text-muted)" }}
            >
              Aktif araç yok.
            </p>
          ) : (
            <div className="flex flex-col">
              {aktifAraclar.map((arac, i) => (
                <Link
                  key={arac.id}
                  href={`/panel/araclar/${arac.id}`}
                  className="flex items-center justify-between gap-3 px-4 py-3 transition-opacity hover:opacity-80"
                  style={{
                    borderBottom: i < aktifAraclar.length - 1 ? "1px solid var(--ot-border-subtle)" : undefined,
                    color: "inherit",
                  }}
                >
                  <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                    <div className="flex items-center gap-1.5">
                      <span style={{ fontSize: "var(--ot-text-body-size)", fontWeight: 700, fontVariantNumeric: "tabular-nums", color: "var(--ot-text-primary)" }}>
                        {arac.plate}
                      </span>
                      <span style={{ fontSize: "var(--ot-text-caption-size)", color: "var(--ot-text-secondary)" }}>
                        {arac.brand} {arac.model}
                      </span>
                    </div>
                    <p style={{ fontSize: "var(--ot-text-caption-size)", color: "var(--ot-text-muted)" }}>
                      {arac.customerName} · {tarihYaz(arac.createdAt)}
                    </p>
                  </div>
                  <span
                    style={{
                      borderRadius: "var(--ot-radius-sm)",
                      padding: "2px 8px",
                      fontSize: "10px",
                      fontWeight: 800,
                      background: `color-mix(in srgb, ${asamaRenk(arac)} 15%, transparent)`,
                      color: asamaRenk(arac),
                      whiteSpace: "nowrap",
                    }}
                  >
                    {asamaBelirle(arac)}
                  </span>
                </Link>
              ))}
            </div>
          )
        ) : (
          tamamlananlar.length === 0 ? (
            <p
              className="px-4 py-8 text-center"
              style={{ fontSize: "var(--ot-text-body-size)", color: "var(--ot-text-muted)" }}
            >
              Tamamlanan araç yok.
            </p>
          ) : (
            <div className="flex flex-col">
              {tamamlananlar.map((arac, i) => (
                <Link
                  key={arac.id}
                  href={`/panel/tamamlanan-araclar/${arac.id}`}
                  className="flex items-center justify-between gap-3 px-4 py-3 transition-opacity hover:opacity-80"
                  style={{
                    borderBottom: i < tamamlananlar.length - 1 ? "1px solid var(--ot-border-subtle)" : undefined,
                    color: "inherit",
                  }}
                >
                  <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                    <div className="flex items-center gap-1.5">
                      <span style={{ fontSize: "var(--ot-text-body-size)", fontWeight: 700, fontFamily: "monospace", letterSpacing: "0.04em", color: "var(--ot-text-primary)" }}>
                        {arac.plate}
                      </span>
                      <span style={{ fontSize: "var(--ot-text-caption-size)", color: "var(--ot-text-secondary)" }}>
                        {arac.brand} {arac.model}
                      </span>
                    </div>
                    <p style={{ fontSize: "var(--ot-text-caption-size)", color: "var(--ot-text-muted)" }}>
                      {arac.customerName} · Ödeme: {tarihYaz(arac.paidAt)}
                    </p>
                  </div>
                  {arac.labor > 0 && (
                    <span
                      style={{
                        fontSize: "var(--ot-text-body-size)",
                        fontWeight: 800,
                        fontVariantNumeric: "tabular-nums",
                        color: "var(--ot-success)",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {formatPara(arac.labor)}
                    </span>
                  )}
                </Link>
              ))}
            </div>
          )
        )}
      </div>
    </div>
  );
}