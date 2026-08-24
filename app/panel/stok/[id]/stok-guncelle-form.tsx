"use client";

import { useActionState } from "react";
import { stokGuncelle } from "@/app/actions/stok";

type Tedarikci = { id: string; name: string };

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
    <form action={formAction} className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Alan id="name" label="Ürün adı" defaultValue={name} required />
        <Alan id="brand" label="Marka" defaultValue={brand} />
        <Alan id="partNo" label="Parça no" defaultValue={partNo} />
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Alan id="buyPrice" label="Alım fiyatı" type="number" defaultValue={String(buyPrice)} required />
        <Alan id="sellPrice" label="Satış fiyatı" type="number" defaultValue={String(sellPrice)} required />
        <Alan id="quantity" label="Stok adedi" type="number" defaultValue={String(quantity)} required />
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="supplierId" className="text-xs font-semibold text-zinc-700">Tedarikçi</label>
        <select
          id="supplierId"
          name="supplierId"
          defaultValue={supplierId}
          className="rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none"
        >
          <option value="">— Seçilmedi —</option>
          {tedarikciler.map((t) => (
            <option key={t.id} value={t.id}>{t.name}</option>
          ))}
        </select>
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="note" className="text-xs font-semibold text-zinc-700">Not</label>
        <textarea
          id="note"
          name="note"
          rows={2}
          defaultValue={note}
          className="rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none"
        />
      </div>

      {state?.hata && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.hata}</p>
      )}
      {state?.basarili && (
        <p className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">Stok bilgileri güncellendi.</p>
      )}

      <button
        type="submit"
        disabled={beklemede}
        className="rounded-xl bg-[var(--theme-accent-soft)] px-3 py-2 text-sm font-black text-[var(--theme-text)] disabled:opacity-60"
      >
        {beklemede ? "Kaydediliyor..." : "Değişiklikleri Kaydet"}
      </button>
    </form>
  );
}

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
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-xs font-semibold text-zinc-700">{label}</label>
      <input
        id={id}
        name={id}
        type={type}
        min={type === "number" ? 0 : undefined}
        step={type === "number" ? "0.01" : undefined}
        defaultValue={defaultValue}
        required={required}
        className={`rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none${type !== "number" ? " uppercase-input" : ""}`}
      />
    </div>
  );
}