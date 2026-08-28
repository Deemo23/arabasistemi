"use client";

import { useActionState, useState, useRef, useTransition } from "react";
import { aracEkle, plateSorgula } from "@/app/actions/araclar";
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
  height: "42px",
  fontSize: "var(--ot-text-body-size)",
  borderRadius: "var(--ot-radius-sm)",
  padding: "0 12px",
  width: "100%",
  outline: "none",
};

const selectStyle: React.CSSProperties = { ...inpStyle, cursor: "pointer" };

const labelStyle: React.CSSProperties = {
  color: "var(--ot-text-secondary)",
  fontSize: "var(--ot-text-label-size)",
  fontWeight: 700,
  display: "block",
  marginBottom: "4px",
};

const Yildiz = () => <span style={{ color: "var(--ot-danger)", lineHeight: 1 }}>*</span>;
const Ops    = () => <span style={{ color: M, fontWeight: 400, fontSize: "var(--ot-text-caption-size)" }}>(isteğe bağlı)</span>;

// Alan grubu sarmalayıcı
const Alan = ({ children }: { children: React.ReactNode }) => (
  <div style={{ display: "flex", flexDirection: "column" }}>{children}</div>
);

export default function AracEkleForm({
  kullaniciRolu,
  ustalar,
}: {
  kullaniciRolu: "ADMIN" | "MECHANIC";
  ustalar: { id: string; name: string; email: string }[];
}) {
  const [state, formAction, pending] = useActionState(aracEkle, undefined);
  const [plaka, setPlaka]         = useState("");
  const [telefon, setTelefon]     = useState("");
  const [marka, setMarka]         = useState("");
  const [model, setModel]         = useState("");
  const [musteriAdi, setMusteriAdi] = useState("");
  const [oncekiKayit, setOncekiKayit] = useState<{
    brand: string; model: string; customerName: string; customerPhone: string | null;
  } | null>(null);
  const [sorgulaniyor, startSorguTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);

  function plakaBlur() {
    const temizPlaka = plaka.trim();
    if (!temizPlaka || temizPlaka.length < 2) return;
    startSorguTransition(async () => {
      const sonuc = await plateSorgula(temizPlaka);
      if (sonuc) {
        setOncekiKayit(sonuc);
        setMarka(sonuc.brand);
        setModel(sonuc.model);
        setMusteriAdi(sonuc.customerName);
        setTelefon(sonuc.customerPhone ?? "");
      } else {
        setOncekiKayit(null);
      }
    });
  }

  return (
    <form
      ref={formRef}
      action={formAction}
      style={{ display: "flex", flexDirection: "column", gap: "var(--ot-space-3)", paddingBottom: "80px" }}
      onKeyDown={(e) => {
        if (e.key === "Enter" && (e.target as HTMLElement).tagName !== "TEXTAREA" && (e.target as HTMLElement).tagName !== "SELECT") {
          e.preventDefault();
          formRef.current?.requestSubmit();
        }
      }}
    >
      {/* Usta seçimi (sadece admin) */}
      {kullaniciRolu === "ADMIN" && (
        <Alan>
          <label htmlFor="mechanicId" style={labelStyle}>
            Usta <Yildiz />
          </label>
          {ustalar.length > 0 ? (
            <select id="mechanicId" name="mechanicId" required style={selectStyle}>
              <option value="">— Usta seçin —</option>
              {ustalar.map((u) => (
                <option key={u.id} value={u.id}>{u.name}</option>
              ))}
            </select>
          ) : (
            <p style={{ borderRadius: "var(--ot-radius-sm)", padding: "var(--ot-space-2) var(--ot-space-3)", background: "color-mix(in srgb, var(--ot-danger) 10%, transparent)", color: "var(--ot-danger)", fontSize: "var(--ot-text-body-size)", fontWeight: 600 }}>
              Önce en az bir usta ekleyin.
            </p>
          )}
        </Alan>
      )}

      {/* Ayraç */}
      {kullaniciRolu === "ADMIN" && (
        <div style={{ borderTop: `1px solid ${B}`, margin: "2px 0" }} />
      )}

      {/* Plaka */}
      <Alan>
        <label htmlFor="plate" style={labelStyle}>Plaka <Yildiz /></label>
        <input
          id="plate" name="plate" type="text"
          required autoFocus autoComplete="off"
          placeholder="Plaka giriniz"
          value={plaka}
          onChange={(e) => { setPlaka(formatPlaka(e.target.value)); setOncekiKayit(null); }}
          onBlur={plakaBlur}
          className="uppercase-input"
          style={{ ...inpStyle, fontFamily: "monospace", letterSpacing: "0.12em" }}
        />
        {sorgulaniyor && (
          <p style={{ marginTop: 4, fontSize: "var(--ot-text-caption-size)", color: M }}>Sorgulanıyor...</p>
        )}
        {oncekiKayit && !sorgulaniyor && (
          <div style={{
            marginTop: 6,
            borderRadius: "var(--ot-radius-sm)",
            padding: "8px 12px",
            background: "color-mix(in srgb, var(--ot-warning, #f59e0b) 12%, transparent)",
            border: "1px solid color-mix(in srgb, var(--ot-warning, #f59e0b) 40%, transparent)",
            fontSize: "var(--ot-text-caption-size)",
            color: T,
            lineHeight: 1.5,
          }}>
            <span style={{ fontWeight: 700 }}>Bu plaka daha önce kaydedildi.</span>
            {" "}Son kayıt: <span style={{ fontWeight: 600 }}>{oncekiKayit.brand} {oncekiKayit.model}</span>
            {" · "}{oncekiKayit.customerName}
            {oncekiKayit.customerPhone && <span style={{ color: M }}> · {oncekiKayit.customerPhone}</span>}
            <br />
            <span style={{ color: M }}>Alanlar otomatik dolduruldu.</span>
          </div>
        )}
      </Alan>

      {/* Müşteri Adı + Telefon — yan yana */}
      <div className="grid gap-3 sm:grid-cols-2">
        <Alan>
          <label htmlFor="customerName" style={labelStyle}>Müşteri Adı <Yildiz /></label>
          <input
            id="customerName" name="customerName" type="text"
            required placeholder="Ad ve Soyad"
            value={musteriAdi}
            onChange={(e) => setMusteriAdi(e.target.value.toUpperCase())}
            className="uppercase-input"
            style={inpStyle}
          />
        </Alan>
        <Alan>
          <label htmlFor="customerPhone" style={labelStyle}>Telefon <Ops /></label>
          <input
            id="customerPhone" name="customerPhone" type="text"
            inputMode="numeric"
            placeholder="(5XX) XXX XX XX"
            value={telefon}
            onChange={(e) => setTelefon(formatTelefon(e.target.value))}
            style={{ ...inpStyle, fontFamily: "monospace", letterSpacing: "0.05em" }}
          />
        </Alan>
      </div>

      {/* Marka + Model — yan yana */}
      <div className="grid gap-3 sm:grid-cols-2">
        <Alan>
          <label htmlFor="brand" style={labelStyle}>Marka <Yildiz /></label>
          <input
            id="brand" name="brand" type="text"
            required placeholder="Örn: FIAT"
            value={marka}
            onChange={(e) => setMarka(e.target.value.toUpperCase())}
            className="uppercase-input"
            style={inpStyle}
          />
        </Alan>
        <Alan>
          <label htmlFor="model" style={labelStyle}>Model <Yildiz /></label>
          <input
            id="model" name="model" type="text"
            required placeholder="Örn: EGEA"
            value={model}
            onChange={(e) => setModel(e.target.value.toUpperCase())}
            className="uppercase-input"
            style={inpStyle}
          />
        </Alan>
      </div>

      {/* Kilometre */}
      <Alan>
        <label htmlFor="mileage" style={labelStyle}>Kilometre <Yildiz /></label>
        <input
          id="mileage" name="mileage" type="number"
          min={0} required placeholder="Örn: 125000"
          style={inpStyle}
        />
      </Alan>

      {/* Hata */}
      {state?.hata && (
        <p style={{ borderRadius: "var(--ot-radius-sm)", padding: "var(--ot-space-2) var(--ot-space-3)", background: "color-mix(in srgb, var(--ot-danger) 10%, transparent)", color: "var(--ot-danger)", fontSize: "var(--ot-text-body-size)", fontWeight: 600 }}>
          {state.hata}
        </p>
      )}

      {/* Kaydet — mobilde sticky */}
      <div
        className="fixed bottom-0 left-0 right-0 z-50 px-4 pb-4 pt-2 sm:static sm:p-0 sm:border-0"
        style={{ background: SR, borderTop: `1px solid ${B}` }}
      >
        <button
          type="submit"
          disabled={pending}
          style={{
            width: "100%",
            height: "48px",
            borderRadius: "var(--ot-radius-sm)",
            background: "var(--ot-brand)",
            color: "#0d0d0d",
            fontSize: "var(--ot-text-body-size)",
            fontWeight: 800,
            letterSpacing: "0.01em",
            opacity: pending ? 0.6 : 1,
            cursor: pending ? "not-allowed" : "pointer",
            transition: "opacity 0.15s",
          }}
        >
          {pending ? "Kaydediliyor..." : "✓  Aracı Kaydet"}
        </button>
      </div>
    </form>
  );
}