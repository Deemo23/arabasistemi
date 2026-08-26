"use client";

import { useActionState, useState, useRef } from "react";
import { aracEkle } from "@/app/actions/araclar";
import { formatPlaka } from "@/lib/plaka-format";
import { formatTelefon } from "@/lib/telefon-format";

const T  = "var(--ot-text-primary)";
const M  = "var(--ot-text-muted)";
const B  = "var(--ot-border-subtle)";
const SR = "var(--ot-surface-raised)";
const SS = "var(--ot-surface-sunken)";

const inpStyle: React.CSSProperties = {
  border: `1px solid ${B}`,
  background: SS,
  color: T,
  height: "60px",
  fontSize: "1.05rem",
  borderRadius: "var(--ot-radius-sm)",
  padding: "0 16px",
  width: "100%",
  outline: "none",
};

const selectStyle: React.CSSProperties = { ...inpStyle, cursor: "pointer" };

const labelStyle: React.CSSProperties = {
  color: T,
  fontSize: "0.95rem",
  fontWeight: 700,
  display: "flex",
  alignItems: "center",
  gap: "6px",
  marginBottom: "6px",
};

// Basit tek renkli SVG ikonlar
function IkonUsta()    { return <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/></svg>; }
function IkonPlaka()   { return <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><rect x="2" y="7" width="20" height="10" rx="2"/><path d="M7 11h2m6 0h2"/></svg>; }
function IkonTelefon() { return <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M22 16.92v3a2 2 0 0 1-2.18 2A19.79 19.79 0 0 1 2.09 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>; }
function IkonArac()    { return <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M5 17H3a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1l3-4h10l3 4h1a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-2"/><circle cx="7.5" cy="17" r="2.5"/><circle cx="16.5" cy="17" r="2.5"/></svg>; }
function IkonKm()      { return <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M12 8v4l3 3"/></svg>; }

const Yildiz = () => <span style={{ color: "var(--ot-danger)", fontSize: "1rem", lineHeight: 1 }}>*</span>;
const Ops    = () => <span style={{ color: M, fontWeight: 400, fontSize: "0.82rem" }}>(isteğe bağlı)</span>;

export default function AracEkleForm({
  kullaniciRolu,
  ustalar,
}: {
  kullaniciRolu: "ADMIN" | "MECHANIC";
  ustalar: { id: string; name: string; email: string }[];
}) {
  const [state, formAction, pending] = useActionState(aracEkle, undefined);
  const [plaka, setPlaka]     = useState("");
  const [telefon, setTelefon] = useState("");
  const formRef = useRef<HTMLFormElement>(null);

  return (
    <form
      ref={formRef}
      action={formAction}
      style={{ display: "flex", flexDirection: "column", gap: "var(--ot-space-4)", paddingBottom: "96px" }}
      onKeyDown={(e) => {
        if (e.key === "Enter" && (e.target as HTMLElement).tagName !== "TEXTAREA" && (e.target as HTMLElement).tagName !== "SELECT") {
          e.preventDefault();
          formRef.current?.requestSubmit();
        }
      }}
    >
      {/* Usta seçimi (sadece admin) */}
      {kullaniciRolu === "ADMIN" && (
        <div style={{ display: "flex", flexDirection: "column" }}>
          <label htmlFor="mechanicId" style={labelStyle}>
            <IkonUsta /> Aracı Kaydedecek Usta <Yildiz />
          </label>
          {ustalar.length > 0 ? (
            <select id="mechanicId" name="mechanicId" required style={selectStyle}>
              <option value="">— Usta seçin —</option>
              {ustalar.map((u) => (
                <option key={u.id} value={u.id}>{u.name}</option>
              ))}
            </select>
          ) : (
            <p style={{ borderRadius: "var(--ot-radius-sm)", padding: "var(--ot-space-3) var(--ot-space-4)", background: "color-mix(in srgb, var(--ot-danger) 10%, transparent)", color: "var(--ot-danger)", fontSize: "0.95rem", fontWeight: 600 }}>
              Önce yönetici panelinden en az bir usta ekleyin.
            </p>
          )}
        </div>
      )}

      {/* Plaka */}
      <div style={{ display: "flex", flexDirection: "column" }}>
        <label htmlFor="plate" style={labelStyle}>
          <IkonPlaka /> Plaka <Yildiz />
        </label>
        <input
          id="plate" name="plate" type="text"
          required autoFocus autoComplete="off"
          placeholder="Plaka giriniz"
          value={plaka}
          onChange={(e) => setPlaka(formatPlaka(e.target.value))}
          className="uppercase-input"
          style={{ ...inpStyle, fontFamily: "monospace", letterSpacing: "0.12em", fontSize: "1.1rem" }}
        />
      </div>

      {/* Müşteri Adı */}
      <div style={{ display: "flex", flexDirection: "column" }}>
        <label htmlFor="customerName" style={labelStyle}>
          <IkonUsta /> Müşteri Adı <Yildiz />
        </label>
        <input
          id="customerName" name="customerName" type="text"
          required placeholder="Ad ve Soyad"
          className="uppercase-input"
          style={inpStyle}
        />
      </div>

      {/* Telefon */}
      <div style={{ display: "flex", flexDirection: "column" }}>
        <label htmlFor="customerPhone" style={labelStyle}>
          <IkonTelefon /> Telefon <Ops />
        </label>
        <input
          id="customerPhone" name="customerPhone" type="text"
          inputMode="numeric"
          placeholder="(5XX) XXX XX XX"
          value={telefon}
          onChange={(e) => setTelefon(formatTelefon(e.target.value))}
          style={{ ...inpStyle, fontFamily: "monospace", letterSpacing: "0.05em" }}
        />
      </div>

      {/* Marka */}
      <div style={{ display: "flex", flexDirection: "column" }}>
        <label htmlFor="brand" style={labelStyle}>
          <IkonArac /> Marka <Yildiz />
        </label>
        <input
          id="brand" name="brand" type="text"
          required placeholder="Örn: FIAT"
          className="uppercase-input"
          style={inpStyle}
        />
      </div>

      {/* Model */}
      <div style={{ display: "flex", flexDirection: "column" }}>
        <label htmlFor="model" style={labelStyle}>
          <IkonArac /> Model <Yildiz />
        </label>
        <input
          id="model" name="model" type="text"
          required placeholder="Örn: EGEA"
          className="uppercase-input"
          style={inpStyle}
        />
      </div>

      {/* Kilometre */}
      <div style={{ display: "flex", flexDirection: "column" }}>
        <label htmlFor="mileage" style={labelStyle}>
          <IkonKm /> Kilometre <Yildiz />
        </label>
        <input
          id="mileage" name="mileage" type="number"
          min={0} required placeholder="Örn: 125000"
          style={inpStyle}
        />
      </div>

      {/* Hata */}
      {state?.hata && (
        <p style={{ borderRadius: "var(--ot-radius-sm)", padding: "var(--ot-space-3) var(--ot-space-4)", background: "color-mix(in srgb, var(--ot-danger) 10%, transparent)", color: "var(--ot-danger)", fontSize: "0.95rem", fontWeight: 600 }}>
          {state.hata}
        </p>
      )}

      {/* Kaydet — mobilde sticky */}
      <div
        className="fixed bottom-0 left-0 right-0 z-50 px-4 pb-4 pt-3 sm:static sm:p-0 sm:shadow-none sm:border-0"
        style={{ background: SR, borderTop: `1px solid ${B}` }}
      >
        <button
          type="submit"
          disabled={pending}
          style={{
            width: "100%",
            height: "64px",
            borderRadius: "var(--ot-radius-sm)",
            background: "var(--ot-brand)",
            color: "#0d0d0d",
            fontSize: "1.15rem",
            fontWeight: 900,
            letterSpacing: "0.02em",
            opacity: pending ? 0.6 : 1,
            cursor: pending ? "not-allowed" : "pointer",
            transition: "opacity 0.15s, transform 0.1s",
          }}
        >
          {pending ? "Kaydediliyor..." : "✓  Aracı Kaydet"}
        </button>
      </div>
    </form>
  );
}