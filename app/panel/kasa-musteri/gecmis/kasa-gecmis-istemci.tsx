"use client";

import { useState, useTransition } from "react";
import { kasaSil } from "@/app/actions/kasa";

const para = new Intl.NumberFormat("tr-TR", {
  style: "currency",
  currency: "TRY",
  maximumFractionDigits: 0,
});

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
    <div className="flex flex-col gap-4">
      {/* Arama */}
      <div className="flex items-center gap-2">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Ad veya işlem açıklaması ara..."
          className="flex-1 rounded-xl px-3 py-2 text-sm outline-none"
          style={{ border: "1px solid var(--theme-border)", background: "var(--theme-surface-soft)", color: "var(--theme-text)" }}
        />
        {q && (
          <button
            onClick={() => setQ("")}
            className="rounded-xl px-3 py-2 text-sm font-bold"
            style={{ border: "1px solid var(--theme-border)", background: "var(--theme-surface-soft)", color: "var(--theme-muted)" }}
          >
            ✕
          </button>
        )}
      </div>

      {/* Filtrelenmiş toplam */}
      {aramaKelimesi && (
        <p className="text-xs" style={{ color: "var(--theme-muted)" }}>
          {filtrelenmis.length} sonuç · Toplam:{" "}
          <span style={{ color: "var(--theme-accent)", fontWeight: 700 }}>{para.format(filtreliToplam)}</span>
        </p>
      )}

      {/* Liste */}
      {filtrelenmis.length === 0 ? (
        <div
          className="rounded-2xl p-10 text-center text-sm"
          style={{ background: "var(--theme-surface)", border: "1px solid var(--theme-border)", color: "var(--theme-muted)" }}
        >
          {q ? "Aramanıza uygun kayıt bulunamadı." : "Henüz kasa işlemi yok."}
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {filtrelenmis.map((s) => (
            <div
              key={s.id}
              className="flex items-center justify-between gap-3 rounded-2xl px-4 py-3"
              style={{ background: "var(--theme-surface)", border: "1px solid var(--theme-border)" }}
            >
              <div className="flex flex-1 flex-col gap-0.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold truncate" style={{ color: "var(--theme-text)" }}>
                    {s.customerName || "—"}
                  </span>
                  <span
                    className="rounded-full px-2 py-0.5 text-[10px] font-black"
                    style={{
                      background: s.paymentMethod === "NAKIT" ? "rgba(245,197,24,0.15)" : "rgba(99,179,237,0.15)",
                      color: s.paymentMethod === "NAKIT" ? "var(--theme-accent)" : "#63b3ed",
                      border: `1px solid ${s.paymentMethod === "NAKIT" ? "var(--theme-accent)" : "#63b3ed"}`,
                    }}
                  >
                    {s.paymentMethod === "NAKIT" ? "Nakit" : "Havale"}
                  </span>
                </div>
                {s.description && (
                  <p className="text-xs truncate" style={{ color: "var(--theme-muted)" }}>{s.description}</p>
                )}
                <p className="text-xs" style={{ color: "var(--theme-muted)" }}>{tarihSaatYaz(s.createdAt)}</p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <span className="text-lg font-black" style={{ color: "var(--theme-accent)" }}>
                  {para.format(s.amount)}
                </span>
                <button
                  disabled={silPending}
                  onClick={() => {
                    if (!window.confirm("Bu kaydı silmek istediğinize emin misiniz?")) return;
                    startSil(() => kasaSil(s.id));
                  }}
                  className="text-xs font-semibold text-red-500 hover:text-red-700 disabled:opacity-50"
                >
                  Sil
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}