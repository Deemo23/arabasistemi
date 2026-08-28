"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { tedarikciEkle } from "@/app/actions/tedarikciler";

const INP_S: React.CSSProperties = {
  border: "1px solid var(--ot-border-subtle)",
  background: "var(--ot-surface-sunken)",
  color: "var(--ot-text-primary)",
  borderRadius: "var(--ot-radius-sm)",
  padding: "8px 12px",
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

function Alan({ name, label, type = "text", required }: { name: string; label: string; type?: string; required?: boolean }) {
  return (
    <div className="flex flex-col">
      <label htmlFor={name} style={LBL_S}>{label}{required && <span style={{ color: "var(--ot-danger)", marginLeft: "2px" }}>*</span>}</label>
      <input id={name} name={name} type={type} required={required} style={INP_S} className={type !== "email" ? "uppercase-input" : ""} />
    </div>
  );
}

export default function TedarikciEkleForm() {
  const [state, formAction, beklemede] = useActionState(tedarikciEkle, undefined);
  const formRef = useRef<HTMLFormElement>(null);
  const [acik, setAcik] = useState(false);

  useEffect(() => {
    if (state?.basarili) {
      formRef.current?.reset();
      setAcik(false);
    }
  }, [state]);

  if (!acik) {
    return (
      <button
        onClick={() => setAcik(true)}
        style={{
          borderRadius: "var(--ot-radius-sm)",
          background: "var(--ot-brand)",
          color: "var(--ot-brand-text)",
          padding: "8px 18px",
          fontSize: "var(--ot-text-label-size)",
          fontWeight: 800,
        }}
        className="self-start transition hover:opacity-90"
      >
        + Tedarikçi Ekle
      </button>
    );
  }

  return (
    <form
      ref={formRef}
      action={formAction}
      className="flex flex-col rounded-2xl p-4"
      style={{
        gap: "var(--ot-space-3)",
        background: "var(--ot-surface-raised)",
        border: "1px solid var(--ot-border-subtle)",
        boxShadow: "var(--ot-shadow-sm)",
      }}
    >
      <div className="flex items-center justify-between">
        <p style={{ fontSize: "var(--ot-text-body-size)", fontWeight: 800, color: "var(--ot-text-primary)" }}>
          Yeni Tedarikçi
        </p>
        <button
          type="button"
          onClick={() => setAcik(false)}
          style={{ fontSize: "var(--ot-text-label-size)", color: "var(--ot-text-muted)", background: "transparent", border: "none", cursor: "pointer" }}
          className="hover:opacity-70"
        >
          İptal
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Alan name="name" label="Firma / Ad" required />
        <Alan name="phone" label="Telefon" />
        <Alan name="email" label="E-posta" type="email" />
        <Alan name="address" label="Adres" />
      </div>

      <div className="flex flex-col">
        <label htmlFor="note" style={LBL_S}>Not</label>
        <textarea
          id="note"
          name="note"
          rows={2}
          style={{ ...INP_S, resize: "none" }}
          className="uppercase-input"
          placeholder="İsteğe bağlı"
        />
      </div>

      {state?.hata && (
        <p style={{ borderRadius: "var(--ot-radius-sm)", padding: "8px 12px", background: "var(--ot-danger-subtle)", color: "var(--ot-danger)", fontSize: "var(--ot-text-label-size)", fontWeight: 600 }}>
          {state.hata}
        </p>
      )}

      <button
        disabled={beklemede}
        style={{
          borderRadius: "var(--ot-radius-sm)",
          background: "var(--ot-brand)",
          color: "var(--ot-brand-text)",
          padding: "8px 0",
          fontSize: "var(--ot-text-body-size)",
          fontWeight: 900,
          opacity: beklemede ? 0.6 : 1,
        }}
        className="w-full transition hover:opacity-90 disabled:cursor-not-allowed"
      >
        {beklemede ? "Kaydediliyor..." : "Kaydet"}
      </button>
    </form>
  );
}