"use client";

import { useActionState, useState } from "react";
import { kasaKaydet } from "@/app/actions/kasa";

export default function KasaForm() {
  const [state, formAction, beklemede] = useActionState(kasaKaydet, undefined);
  const [yontem, setYontem] = useState<"NAKIT" | "HAVALE" | "">("");

  const INP =
    "w-full rounded-xl px-3 py-2.5 text-sm outline-none uppercase-input";
  const INP_STYLE = {
    border: "1px solid var(--theme-border)",
    background: "var(--theme-surface-soft)",
    color: "var(--theme-text)",
  };

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <label className="text-xs font-semibold" style={{ color: "var(--theme-muted)" }}>
            Ad Soyad <span style={{ color: "var(--theme-muted)", fontWeight: 400 }}>(isteğe bağlı)</span>
          </label>
          <input
            name="customerName"
            type="text"
            placeholder="Müşteri adı"
            className={INP}
            style={INP_STYLE}
            autoComplete="off"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs font-semibold" style={{ color: "var(--theme-muted)" }}>
            Alınan Miktar (₺) <span style={{ color: "#ef4444" }}>*</span>
          </label>
          <input
            name="amount"
            type="text"
            inputMode="decimal"
            placeholder="0"
            required
            className={INP}
            style={INP_STYLE}
          />
        </div>
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-xs font-semibold" style={{ color: "var(--theme-muted)" }}>
          Yapılan İşlem <span style={{ color: "var(--theme-muted)", fontWeight: 400 }}>(isteğe bağlı)</span>
        </label>
        <input
          name="description"
          type="text"
          placeholder="İşlem açıklaması"
          className={INP}
          style={INP_STYLE}
          autoComplete="off"
        />
      </div>

      <div className="flex flex-col gap-2">
        <label className="text-xs font-semibold" style={{ color: "var(--theme-muted)" }}>
          Ödeme Yöntemi <span style={{ color: "#ef4444" }}>*</span>
        </label>
        <input type="hidden" name="paymentMethod" value={yontem} />
        <div className="flex gap-3">
          {(["NAKIT", "HAVALE"] as const).map((y) => (
            <button
              key={y}
              type="button"
              onClick={() => setYontem(y)}
              className="flex-1 rounded-xl py-3 text-sm font-bold transition-all"
              style={{
                border: yontem === y ? "2px solid var(--theme-accent)" : "1px solid var(--theme-border)",
                background: yontem === y ? "rgba(245,197,24,0.13)" : "var(--theme-surface-soft)",
                color: yontem === y ? "var(--theme-accent)" : "var(--theme-muted)",
              }}
            >
              {y === "NAKIT" ? "💵 Nakit" : "🏦 Havale"}
            </button>
          ))}
        </div>
      </div>

      {state?.hata && (
        <p className="rounded-xl px-3 py-2 text-sm font-semibold text-red-700" style={{ background: "var(--theme-surface-soft)", border: "1px solid #ef4444" }}>
          {state.hata}
        </p>
      )}

      {state?.basarili && (
        <p className="rounded-xl px-3 py-2 text-sm font-semibold" style={{ background: "var(--theme-surface-soft)", border: "1px solid var(--theme-accent)", color: "var(--theme-accent)" }}>
          ✓ Kaydedildi.
        </p>
      )}

      <button
        type="submit"
        disabled={beklemede || !yontem}
        className="w-full rounded-xl py-3 text-sm font-black transition-all active:scale-[0.98] disabled:opacity-50"
        style={{ background: "var(--theme-accent)", color: "#0d0d0d" }}
      >
        {beklemede ? "Kaydediliyor..." : "Kaydet"}
      </button>
    </form>
  );
}