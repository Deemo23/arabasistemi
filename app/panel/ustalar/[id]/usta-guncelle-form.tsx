"use client";

import { useActionState } from "react";
import { ustaGuncelle } from "@/app/actions/ustalar";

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

export default function UstaGuncelleForm({
  ustaId,
  name,
  email,
}: {
  ustaId: string;
  name: string;
  email: string;
}) {
  const action = ustaGuncelle.bind(null, ustaId);
  const [state, formAction, beklemede] = useActionState(action, undefined);

  return (
    <form action={formAction} className="flex flex-col" style={{ gap: "var(--ot-space-3)" }}>
      <div className="flex flex-col">
        <label htmlFor="ug-name" style={LBL_S}>Ad Soyad</label>
        <input id="ug-name" name="name" type="text" defaultValue={name} required style={INP_S} />
      </div>

      <div className="flex flex-col">
        <label htmlFor="ug-email" style={LBL_S}>Giriş Adı</label>
        <input id="ug-email" name="email" type="text" defaultValue={email} required style={{ ...INP_S, fontFamily: "monospace" }} />
      </div>

      <div
        className="rounded-lg px-3 py-2 text-xs"
        style={{
          background: "var(--ot-warning-subtle)",
          color: "var(--ot-text-secondary)",
          border: "1px solid color-mix(in srgb, var(--ot-warning) 40%, transparent)",
        }}
      >
        Mevcut şifre güvenlik için gösterilmez. Yeni şifre yazarsanız eski şifre değişir; boş bırakırsanız aynı kalır.
      </div>

      <div className="flex flex-col">
        <label htmlFor="ug-password" style={LBL_S}>
          Yeni Şifre{" "}
          <span style={{ fontWeight: 400, color: "var(--ot-text-muted)" }}>(isteğe bağlı)</span>
        </label>
        <input
          id="ug-password"
          name="password"
          type="text"
          placeholder="Boş = değişmez; en az 8 karakter"
          style={INP_S}
        />
      </div>

      {state?.hata && (
        <p style={{ borderRadius: "var(--ot-radius-sm)", padding: "8px 12px", background: "var(--ot-danger-subtle)", color: "var(--ot-danger)", fontSize: "var(--ot-text-label-size)", fontWeight: 600 }}>
          {state.hata}
        </p>
      )}
      {state?.basarili && (
        <p style={{ borderRadius: "var(--ot-radius-sm)", padding: "8px 12px", background: "var(--ot-success-subtle)", color: "var(--ot-success)", fontSize: "var(--ot-text-label-size)", fontWeight: 600 }}>
          ✓ Kaydedildi.
        </p>
      )}

      <button
        type="submit"
        disabled={beklemede}
        className="rounded-lg py-2.5 text-sm font-bold transition-opacity hover:opacity-90 disabled:opacity-60"
        style={{ background: "var(--ot-brand)", color: "var(--ot-brand-text)" }}
      >
        {beklemede ? "Kaydediliyor..." : "Bilgileri Kaydet"}
      </button>
    </form>
  );
}