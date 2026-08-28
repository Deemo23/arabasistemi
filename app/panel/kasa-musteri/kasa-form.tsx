"use client";

import { useActionState, useState } from "react";
import { kasaKaydet } from "@/app/actions/kasa";

const INP_S: React.CSSProperties = {
  border: "1px solid var(--ot-border-subtle)",
  background: "var(--ot-surface-sunken)",
  color: "var(--ot-text-primary)",
  borderRadius: "var(--ot-radius-sm)",
  padding: "10px 14px",
  fontSize: "var(--ot-text-body-size)",
  outline: "none",
  width: "100%",
};

const LBL_S: React.CSSProperties = {
  fontSize: "var(--ot-text-label-size)",
  fontWeight: 700,
  color: "var(--ot-text-secondary)",
  marginBottom: "4px",
  display: "block",
};

function NakitIkon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="1" y="4" width="22" height="16" rx="2" ry="2"/>
      <line x1="1" y1="10" x2="23" y2="10"/>
    </svg>
  );
}

function HavaleIkon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="17 1 21 5 17 9"/>
      <path d="M3 11V9a4 4 0 0 1 4-4h14"/>
      <polyline points="7 23 3 19 7 15"/>
      <path d="M21 13v2a4 4 0 0 1-4 4H3"/>
    </svg>
  );
}

export default function KasaForm() {
  const [state, formAction, beklemede] = useActionState(kasaKaydet, undefined);
  const [yontem, setYontem] = useState<"NAKIT" | "HAVALE" | "">(""); 

  return (
    <form action={formAction} className="flex flex-col" style={{ gap: "var(--ot-space-4)" }}>
      <div className="grid gap-3 sm:grid-cols-2">
        {/* Ad Soyad */}
        <div className="flex flex-col">
          <label style={LBL_S}>
            Ad Soyad <span style={{ fontWeight: 400, color: "var(--ot-text-muted)" }}>(isteğe bağlı)</span>
          </label>
          <input
            name="customerName"
            type="text"
            placeholder="Müşteri adı"
            style={INP_S}
            className="uppercase-input"
            autoComplete="off"
          />
        </div>

        {/* Tutar */}
        <div className="flex flex-col">
          <label style={LBL_S}>
            Alınan Miktar (₺) <span style={{ color: "var(--ot-danger)" }}>*</span>
          </label>
          <input
            name="amount"
            type="text"
            inputMode="decimal"
            placeholder="0"
            required
            style={{ ...INP_S, fontVariantNumeric: "tabular-nums", fontWeight: 600 }}
          />
        </div>
      </div>

      {/* Açıklama */}
      <div className="flex flex-col">
        <label style={LBL_S}>
          Yapılan İşlem <span style={{ fontWeight: 400, color: "var(--ot-text-muted)" }}>(isteğe bağlı)</span>
        </label>
        <input
          name="description"
          type="text"
          placeholder="İşlem açıklaması"
          style={INP_S}
          className="uppercase-input"
          autoComplete="off"
        />
      </div>

      {/* Ödeme yöntemi */}
      <div className="flex flex-col" style={{ gap: "var(--ot-space-2)" }}>
        <label style={LBL_S}>
          Ödeme Yöntemi <span style={{ color: "var(--ot-danger)" }}>*</span>
        </label>
        <input type="hidden" name="paymentMethod" value={yontem} />
        <div className="flex gap-3">
          {(["NAKIT", "HAVALE"] as const).map((y) => {
            const aktif = yontem === y;
            return (
              <button
                key={y}
                type="button"
                onClick={() => setYontem(y)}
                className="flex-1 rounded-xl py-3 transition-all"
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "8px",
                  border: aktif ? "2px solid var(--ot-brand)" : "1px solid var(--ot-border-subtle)",
                  background: aktif ? "var(--ot-brand-subtle)" : "var(--ot-surface-sunken)",
                  color: aktif ? "var(--ot-brand)" : "var(--ot-text-muted)",
                  fontSize: "var(--ot-text-body-size)",
                  fontWeight: 700,
                }}
              >
                {y === "NAKIT" ? <NakitIkon /> : <HavaleIkon />}
                {y === "NAKIT" ? "Nakit" : "Havale"}
              </button>
            );
          })}
        </div>
      </div>

      {/* Geri bildirim */}
      {state?.hata && (
        <p
          style={{
            borderRadius: "var(--ot-radius-sm)",
            padding: "10px 14px",
            background: "var(--ot-danger-subtle)",
            border: "1px solid var(--ot-danger)",
            color: "var(--ot-danger)",
            fontSize: "var(--ot-text-body-size)",
            fontWeight: 600,
          }}
        >
          {state.hata}
        </p>
      )}
      {state?.basarili && (
        <p
          style={{
            borderRadius: "var(--ot-radius-sm)",
            padding: "10px 14px",
            background: "var(--ot-success-subtle)",
            border: "1px solid var(--ot-success)",
            color: "var(--ot-success)",
            fontSize: "var(--ot-text-body-size)",
            fontWeight: 600,
          }}
        >
          ✓ Kaydedildi.
        </p>
      )}

      <button
        type="submit"
        disabled={beklemede || !yontem}
        className="w-full rounded-xl py-3 transition-all active:scale-[0.98]"
        style={{
          background: "var(--ot-brand)",
          color: "var(--ot-brand-text)",
          fontSize: "var(--ot-text-body-size)",
          fontWeight: 900,
          opacity: beklemede || !yontem ? 0.5 : 1,
          cursor: beklemede || !yontem ? "not-allowed" : "pointer",
        }}
      >
        {beklemede ? "Kaydediliyor..." : "Kaydet"}
      </button>
    </form>
  );
}