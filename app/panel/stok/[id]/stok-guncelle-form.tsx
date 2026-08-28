"use client";

import { useActionState } from "react";
import { stokGuncelle } from "@/app/actions/stok";

type Tedarikci = { id: string; name: string };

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

function Alan({
  id,
  label,
  defaultValue,
  type = "text",
  required,
}: {
  id: string;
  label: string;
  defaultValue: string;
  type?: string;
  required?: boolean;
}) {
  return (
    <div className="flex flex-col">
      <label htmlFor={id} style={LBL_S}>
        {label}{required && <span style={{ color: "var(--ot-danger)", marginLeft: "2px" }}>*</span>}
      </label>
      <input
        id={id}
        name={id}
        type={type}
        min={type === "number" ? 0 : undefined}
        step={type === "number" ? "0.01" : undefined}
        defaultValue={defaultValue}
        required={required}
        style={INP_S}
        className={type !== "number" ? "uppercase-input" : ""}
      />
    </div>
  );
}

export default function StokGuncelleForm({
  stokId,
  name,
  brand,
  partNo,
  buyPrice,
  sellPrice,
  quantity,
  supplierId,
  note,
  tedarikciler,
}: {
  stokId: string;
  name: string;
  brand: string;
  partNo: string;
  buyPrice: number;
  sellPrice: number;
  quantity: number;
  supplierId: string;
  note: string;
  tedarikciler: Tedarikci[];
}) {
  const action = stokGuncelle.bind(null, stokId);
  const [state, formAction, beklemede] = useActionState(action, undefined);

  return (
    <form action={formAction} className="flex flex-col" style={{ gap: "var(--ot-space-3)" }}>
      {/* Ürün bilgileri */}
      <div className="grid gap-3 sm:grid-cols-3">
        <Alan id="name" label="Ürün adı" defaultValue={name} required />
        <Alan id="brand" label="Marka" defaultValue={brand} />
        <Alan id="partNo" label="Parça no" defaultValue={partNo} />
      </div>

      {/* Fiyat + adet */}
      <div className="grid gap-3 sm:grid-cols-3">
        <Alan id="buyPrice" label="Alım fiyatı (₺)" type="number" defaultValue={String(buyPrice)} required />
        <Alan id="sellPrice" label="Satış fiyatı (₺)" type="number" defaultValue={String(sellPrice)} required />
        <Alan id="quantity" label="Stok adedi" type="number" defaultValue={String(quantity)} required />
      </div>

      {/* Tedarikçi */}
      <div className="flex flex-col">
        <label htmlFor="supplierId" style={LBL_S}>Tedarikçi</label>
        <select
          id="supplierId"
          name="supplierId"
          defaultValue={supplierId}
          style={INP_S}
        >
          <option value="">— Seçilmedi —</option>
          {tedarikciler.map((t) => (
            <option key={t.id} value={t.id}>{t.name}</option>
          ))}
        </select>
      </div>

      {/* Not */}
      <div className="flex flex-col">
        <label htmlFor="note" style={LBL_S}>Not <span style={{ fontWeight: 400, color: "var(--ot-text-muted)" }}>(isteğe bağlı)</span></label>
        <textarea
          id="note"
          name="note"
          rows={2}
          defaultValue={note}
          style={{ ...INP_S, resize: "none" }}
          className="uppercase-input"
        />
      </div>

      {/* Geri bildirim */}
      {state?.hata && (
        <p
          style={{
            borderRadius: "var(--ot-radius-sm)",
            padding: "10px 14px",
            fontSize: "var(--ot-text-body-size)",
            fontWeight: 600,
            background: "var(--ot-danger-subtle)",
            color: "var(--ot-danger)",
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
            fontSize: "var(--ot-text-body-size)",
            fontWeight: 600,
            background: "var(--ot-success-subtle)",
            color: "var(--ot-success)",
          }}
        >
          ✓ Stok bilgileri güncellendi.
        </p>
      )}

      <button
        type="submit"
        disabled={beklemede}
        style={{
          borderRadius: "var(--ot-radius-sm)",
          background: "var(--ot-brand)",
          color: "var(--ot-brand-text)",
          padding: "10px 20px",
          fontSize: "var(--ot-text-body-size)",
          fontWeight: 800,
          opacity: beklemede ? 0.6 : 1,
          cursor: beklemede ? "not-allowed" : "pointer",
          transition: "opacity 0.15s",
        }}
      >
        {beklemede ? "Kaydediliyor..." : "Değişiklikleri Kaydet"}
      </button>
    </form>
  );
}