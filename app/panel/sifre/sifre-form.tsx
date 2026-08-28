"use client";

import { useActionState, useEffect, useRef } from "react";
import { sifreDegistir } from "@/app/actions/auth";

const INP_S: React.CSSProperties = {
  border: "1px solid var(--ot-border-subtle)",
  background: "var(--ot-surface-sunken)",
  color: "var(--ot-text-primary)",
  borderRadius: "var(--ot-radius-sm)",
  padding: "10px 14px",
  fontSize: "var(--ot-text-body-size)",
  fontWeight: 600,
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

export default function SifreForm() {
  const [state, formAction, beklemede] = useActionState(sifreDegistir, undefined);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.basarili) formRef.current?.reset();
  }, [state]);

  return (
    <form
      ref={formRef}
      action={formAction}
      className="flex flex-col rounded-2xl p-5"
      style={{
        gap: "var(--ot-space-4)",
        background: "var(--ot-surface-raised)",
        border: "1px solid var(--ot-border-subtle)",
        boxShadow: "var(--ot-shadow-sm)",
      }}
    >
      <div className="flex flex-col">
        <label htmlFor="eskiSifre" style={LBL_S}>Eski Şifre</label>
        <input id="eskiSifre" name="eskiSifre" type="password" required style={INP_S} />
      </div>

      <div className="flex flex-col">
        <label htmlFor="yeniSifre" style={LBL_S}>Yeni Şifre</label>
        <input id="yeniSifre" name="yeniSifre" type="password" required style={INP_S} />
      </div>

      {state?.hata && (
        <p style={{ borderRadius: "var(--ot-radius-sm)", padding: "10px 14px", background: "var(--ot-danger-subtle)", color: "var(--ot-danger)", fontSize: "var(--ot-text-body-size)", fontWeight: 600 }}>
          {state.hata}
        </p>
      )}
      {state?.basarili && (
        <p style={{ borderRadius: "var(--ot-radius-sm)", padding: "10px 14px", background: "var(--ot-success-subtle)", color: "var(--ot-success)", fontSize: "var(--ot-text-body-size)", fontWeight: 600 }}>
          ✓ Şifreniz değiştirildi.
        </p>
      )}

      <button
        disabled={beklemede}
        style={{
          borderRadius: "var(--ot-radius-sm)",
          background: "var(--ot-brand)",
          color: "var(--ot-brand-text)",
          padding: "10px 0",
          fontSize: "var(--ot-text-body-size)",
          fontWeight: 900,
          opacity: beklemede ? 0.6 : 1,
          cursor: beklemede ? "not-allowed" : "pointer",
        }}
        className="w-full transition-opacity hover:opacity-90"
      >
        {beklemede ? "Kaydediliyor..." : "Şifreyi Değiştir"}
      </button>
    </form>
  );
}