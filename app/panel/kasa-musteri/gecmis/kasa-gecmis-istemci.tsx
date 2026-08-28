"use client";

import { useState, useTransition } from "react";
import { kasaSil } from "@/app/actions/kasa";
import { formatPara } from "@/lib/para-format";

function tarihSaatYaz(iso: string) {
  const d = new Date(iso);
  return `${d.getDate().toString().padStart(2, "0")}.${(d.getMonth() + 1).toString().padStart(2, "0")}.${d.getFullYear()} ${d.getHours().toString().padStart(2, "0")}:${d.getMinutes().toString().padStart(2, "0")}`;
}

type Satis = {
  id: string;
  customerName: string | null;
  description: string | null;
  amount: number;
  paymentMethod: string;
  createdAt: string;
};

function OdemeRozeti({ yontem }: { yontem: string }) {
  const nakit = yontem === "NAKIT";
  return (
    <span
      style={{
        borderRadius: "var(--ot-radius-sm)",
        padding: "2px 8px",
        fontSize: "10px",
        fontWeight: 800,
        background: nakit ? "var(--ot-brand-subtle)" : "var(--ot-info-subtle)",
        color: nakit ? "var(--ot-brand)" : "var(--ot-info)",
        border: `1px solid ${nakit ? "var(--ot-brand)" : "var(--ot-info)"}`,
        whiteSpace: "nowrap" as const,
      }}
    >
      {nakit ? "Nakit" : "Havale"}
    </span>
  );
}

export default function KasaGecmisIstemci({
  satislar,
  initialQ,
}: {
  satislar: Satis[];
  initialQ: string;
}) {
  const [q, setQ] = useState(initialQ);
  const [silPending, startSil] = useTransition();

  const aramaKelimesi = q.trim().toLocaleLowerCase("tr-TR");
  const filtrelenmis = aramaKelimesi
    ? satislar.filter((s) =>
        [s.customerName ?? "", s.description ?? ""]
          .join(" ")
          .toLocaleLowerCase("tr-TR")
          .includes(aramaKelimesi)
      )
    : satislar;

  const filtreliToplam = filtrelenmis.reduce((t, s) => t + s.amount, 0);

  return (
    <div className="flex flex-col" style={{ gap: "var(--ot-space-3)" }}>
      {/* Arama */}
      <div
        className="flex gap-2"
        style={{
          background: "var(--ot-surface-raised)",
          border: "1px solid var(--ot-border-subtle)",
          borderRadius: "var(--ot-radius-sm)",
          padding: "var(--ot-space-2) var(--ot-space-3)",
        }}
      >
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Ad veya işlem açıklaması ara..."
          style={{
            flex: 1,
            border: "none",
            background: "transparent",
            color: "var(--ot-text-primary)",
            fontSize: "var(--ot-text-body-size)",
            outline: "none",
          }}
        />
        {q && (
          <button
            onClick={() => setQ("")}
            style={{
              fontSize: "var(--ot-text-label-size)",
              fontWeight: 700,
              color: "var(--ot-text-muted)",
              background: "transparent",
              border: "none",
              cursor: "pointer",
            }}
          >
            ✕
          </button>
        )}
      </div>

      {/* Filtrelenmiş toplam */}
      {aramaKelimesi && (
        <p style={{ fontSize: "var(--ot-text-caption-size)", color: "var(--ot-text-muted)", fontVariantNumeric: "tabular-nums" }}>
          {filtrelenmis.length} sonuç · Toplam:{" "}
          <span style={{ fontWeight: 700, color: "var(--ot-text-primary)" }}>{formatPara(filtreliToplam)}</span>
        </p>
      )}

      {/* Liste */}
      {filtrelenmis.length === 0 ? (
        <div
          className="rounded-2xl p-8 text-center"
          style={{
            border: "1px solid var(--ot-border-subtle)",
            background: "var(--ot-surface-raised)",
            fontSize: "var(--ot-text-body-size)",
            color: "var(--ot-text-muted)",
          }}
        >
          {q ? "Aramanıza uygun kayıt bulunamadı." : "Henüz kasa işlemi yok."}
        </div>
      ) : (
        <ul className="flex flex-col" style={{ gap: "var(--ot-space-2)" }}>
          {filtrelenmis.map((s) => (
            <li
              key={s.id}
              className="flex items-center justify-between gap-3 rounded-2xl px-4 py-3"
              style={{
                background: "var(--ot-surface-raised)",
                border: "1px solid var(--ot-border-subtle)",
                boxShadow: "var(--ot-shadow-sm)",
              }}
            >
              {/* Sol: müşteri + yöntem + açıklama + tarih */}
              <div className="min-w-0 flex-1" style={{ gap: "2px", display: "flex", flexDirection: "column" }}>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    style={{
                      fontSize: "var(--ot-text-body-size)",
                      fontWeight: 600,
                      color: s.customerName ? "var(--ot-text-primary)" : "var(--ot-text-muted)",
                    }}
                  >
                    {s.customerName || "—"}
                  </span>
                  <OdemeRozeti yontem={s.paymentMethod} />
                </div>
                {s.description && (
                  <p style={{ fontSize: "var(--ot-text-caption-size)", color: "var(--ot-text-secondary)" }}>
                    {s.description}
                  </p>
                )}
                <p style={{ fontSize: "var(--ot-text-caption-size)", color: "var(--ot-text-muted)", fontVariantNumeric: "tabular-nums" }}>
                  {tarihSaatYaz(s.createdAt)}
                </p>
              </div>

              {/* Sağ: tutar + sil */}
              <div className="flex items-center gap-3 shrink-0">
                <span
                  style={{
                    fontSize: "var(--ot-text-body-size)",
                    fontWeight: 800,
                    color: "var(--ot-success)",
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  {formatPara(s.amount)}
                </span>
                <button
                  disabled={silPending}
                  onClick={() => {
                    if (!window.confirm("Bu kaydı silmek istediğinize emin misiniz?")) return;
                    startSil(() => kasaSil(s.id));
                  }}
                  style={{
                    fontSize: "var(--ot-text-label-size)",
                    fontWeight: 600,
                    color: "var(--ot-danger)",
                    background: "transparent",
                    border: "none",
                    cursor: silPending ? "not-allowed" : "pointer",
                    opacity: silPending ? 0.5 : 1,
                  }}
                >
                  Sil
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}