"use client";

import { useActionState, useState, useRef } from "react";
import { aracEkle } from "@/app/actions/araclar";
import { formatPlaka } from "@/lib/plaka-format";
import { formatTelefon } from "@/lib/telefon-format";

const IKONLAR: Record<string, string> = {
  usta: "👤",
  plaka: "🚗",
  musteri: "👤",
  telefon: "📞",
  marka: "🔧",
  model: "🔩",
  km: "📍",
};

export default function AracEkleForm({
  kullaniciRolu,
  ustalar,
}: {
  kullaniciRolu: "ADMIN" | "MECHANIC";
  ustalar: { id: string; name: string; email: string }[];
}) {
  const [state, formAction, beklemede] = useActionState(aracEkle, undefined);
  const [plaka, setPlaka] = useState("");
  const [telefon, setTelefon] = useState("");
  const formRef = useRef<HTMLFormElement>(null);

  const inpStyle = {
    border: "2px solid var(--theme-border)",
    background: "var(--theme-surface-soft)",
    color: "var(--theme-text)",
    height: "60px",
    fontSize: "1.1rem",
    borderRadius: "14px",
    padding: "0 18px",
    width: "100%",
    outline: "none",
    transition: "border-color 0.15s",
  } as React.CSSProperties;

  const selectStyle = {
    ...inpStyle,
    cursor: "pointer",
  } as React.CSSProperties;

  const labelStyle = {
    color: "var(--theme-text)",
    fontSize: "1rem",
    fontWeight: 700,
    display: "flex",
    alignItems: "center",
    gap: "8px",
    marginBottom: "6px",
  } as React.CSSProperties;

  const fieldWrap = "flex flex-col";

  const zorunluYildiz = <span style={{ color: "#ef4444", fontSize: "1.1rem", lineHeight: 1 }}>*</span>;
  const opsiyonelEtiket = <span style={{ color: "var(--theme-muted)", fontWeight: 400, fontSize: "0.85rem" }}>(isteğe bağlı)</span>;

  function handlePlaka(e: React.ChangeEvent<HTMLInputElement>) {
    setPlaka(formatPlaka(e.target.value));
  }

  function handleTelefon(e: React.ChangeEvent<HTMLInputElement>) {
    setTelefon(formatTelefon(e.target.value));
  }

  return (
    <form
      ref={formRef}
      action={formAction}
      className="flex flex-col gap-5 pb-24"
      onKeyDown={(e) => {
        if (e.key === "Enter" && (e.target as HTMLElement).tagName !== "TEXTAREA" && (e.target as HTMLElement).tagName !== "SELECT") {
          e.preventDefault();
          formRef.current?.requestSubmit();
        }
      }}
    >
      {/* ── Usta Seçimi (sadece admin) ── */}
      {kullaniciRolu === "ADMIN" && (
        <div className={fieldWrap}>
          <label htmlFor="mechanicId" style={labelStyle}>
            <span>{IKONLAR.usta}</span> Aracı Kaydedecek Usta {zorunluYildiz}
          </label>
          {ustalar.length > 0 ? (
            <select id="mechanicId" name="mechanicId" required style={selectStyle}>
              <option value="">— Usta seçin —</option>
              {ustalar.map((usta) => (
                <option key={usta.id} value={usta.id}>
                  {usta.name}
                </option>
              ))}
            </select>
          ) : (
            <p className="rounded-xl px-4 py-4 text-base font-semibold" style={{ background: "rgba(239,68,68,0.1)", color: "#ef4444" }}>
              Önce yönetici panelinden en az bir usta ekleyin.
            </p>
          )}
        </div>
      )}

      {/* ── Plaka ── */}
      <div className={fieldWrap}>
        <label htmlFor="plate" style={labelStyle}>
          <span>{IKONLAR.plaka}</span> Plaka {zorunluYildiz}
        </label>
        <input
          id="plate"
          name="plate"
          type="text"
          required
          autoFocus
          autoComplete="off"
          placeholder="Plaka giriniz"
          value={plaka}
          onChange={handlePlaka}
          className="font-mono tracking-widest uppercase-input"
          style={{ ...inpStyle, letterSpacing: "0.12em", fontSize: "1.2rem" }}
        />
      </div>

      {/* ── Müşteri Adı ── */}
      <div className={fieldWrap}>
        <label htmlFor="customerName" style={labelStyle}>
          <span>{IKONLAR.musteri}</span> Müşteri Adı {zorunluYildiz}
        </label>
        <input
          id="customerName"
          name="customerName"
          type="text"
          required
          placeholder="Ad ve Soyad"
          className="uppercase-input"
          style={inpStyle}
        />
      </div>

      {/* ── Telefon ── */}
      <div className={fieldWrap}>
        <label htmlFor="customerPhone" style={labelStyle}>
          <span>{IKONLAR.telefon}</span> Telefon {opsiyonelEtiket}
        </label>
        <input
          id="customerPhone"
          name="customerPhone"
          type="text"
          inputMode="numeric"
          placeholder="(5XX) XXX XX XX"
          value={telefon}
          onChange={handleTelefon}
          className="font-mono"
          style={{ ...inpStyle, letterSpacing: "0.05em" }}
        />
      </div>

      {/* ── Marka ── */}
      <div className={fieldWrap}>
        <label htmlFor="brand" style={labelStyle}>
          <span>{IKONLAR.marka}</span> Marka {zorunluYildiz}
        </label>
        <input
          id="brand"
          name="brand"
          type="text"
          required
          placeholder="Örn: FIAT"
          className="uppercase-input"
          style={inpStyle}
        />
      </div>

      {/* ── Model ── */}
      <div className={fieldWrap}>
        <label htmlFor="model" style={labelStyle}>
          <span>{IKONLAR.model}</span> Model {zorunluYildiz}
        </label>
        <input
          id="model"
          name="model"
          type="text"
          required
          placeholder="Örn: EGEA"
          className="uppercase-input"
          style={inpStyle}
        />
      </div>

      {/* ── Kilometre ── */}
      <div className={fieldWrap}>
        <label htmlFor="mileage" style={labelStyle}>
          <span>{IKONLAR.km}</span> Kilometre {zorunluYildiz}
        </label>
        <input
          id="mileage"
          name="mileage"
          type="number"
          min={0}
          required
          placeholder="Örn: 125000"
          style={inpStyle}
        />
      </div>

      {/* ── Hata mesajı ── */}
      {state?.hata && (
        <p className="rounded-xl px-5 py-4 text-base font-semibold"
          style={{ background: "rgba(239,68,68,0.1)", color: "#ef4444" }}>
          {state.hata}
        </p>
      )}

      {/* ── Kaydet butonu — mobilde sabit altta ── */}
      <div
        className="fixed bottom-0 left-0 right-0 z-50 px-4 pb-4 pt-3 sm:static sm:p-0 sm:shadow-none sm:bg-transparent sm:border-0"
        style={{
          background: "var(--theme-background)",
          borderTop: "1px solid var(--theme-border)",
        }}
      >
        <button
          type="submit"
          disabled={beklemede}
          className="w-full rounded-2xl font-black transition-all hover:opacity-90 active:scale-[0.98] disabled:opacity-60"
          style={{
            background: "var(--theme-accent)",
            color: "#0d0d0d",
            height: "64px",
            fontSize: "1.25rem",
            letterSpacing: "0.02em",
          }}
        >
          {beklemede ? "Kaydediliyor..." : "✓  Aracı Kaydet"}
        </button>
      </div>
    </form>
  );
}