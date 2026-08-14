"use client";

import { useActionState, useState } from "react";
import { aracEkle } from "@/app/actions/araclar";
import { formatPlaka } from "@/lib/plaka-format";

export default function AracEkleForm({
  kullaniciRolu,
  ustalar,
}: {
  kullaniciRolu: "ADMIN" | "MECHANIC";
  ustalar: { id: string; name: string; email: string }[];
}) {
  const [state, formAction, beklemede] = useActionState(aracEkle, undefined);
  const [plaka, setPlaka] = useState("");

  const inp = "rounded-xl px-4 py-3 text-lg outline-none w-full transition-colors";
  const inpStyle = {
    border: "2px solid var(--theme-border)",
    background: "var(--theme-surface-soft)",
    color: "var(--theme-text)",
  } as React.CSSProperties;
  const labelStyle = { color: "var(--theme-text)" } as React.CSSProperties;

  function handlePlaka(e: React.ChangeEvent<HTMLInputElement>) {
    const formatted = formatPlaka(e.target.value);
    setPlaka(formatted);
  }


  return (
    <form action={formAction} className="flex flex-col gap-5">
      {kullaniciRolu === "ADMIN" && (
        <div className="flex flex-col gap-2">
          <label htmlFor="mechanicId" className="text-base font-semibold" style={labelStyle}>
            Aracı Kaydedecek Usta
          </label>
          <select
            id="mechanicId"
            name="mechanicId"
            required
            className={inp}
            style={inpStyle}
          >
            <option value="">Usta seçin</option>
            {ustalar.map((usta) => (
              <option key={usta.id} value={usta.id}>
                {usta.name} ({usta.email})
              </option>
            ))}
          </select>
          {ustalar.length === 0 && (
            <p className="text-sm font-semibold text-red-700">
              Önce yönetici panelinden en az bir usta ekleyin.
            </p>
          )}
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        {/* Plaka */}
        <div className="flex flex-col gap-2">
          <label htmlFor="plate" className="text-base font-semibold" style={labelStyle}>
            Plaka
          </label>
          <input
            id="plate"
            name="plate"
            type="text"
            required
            autoFocus
            autoComplete="off"
            placeholder="34 ABC 123"
            value={plaka}
            onChange={handlePlaka}
            maxLength={12}
            className={`${inp} font-mono tracking-widest uppercase`}
            style={inpStyle}
          />
        </div>

        {/* Müşteri */}
        <div className="flex flex-col gap-2">
          <label htmlFor="customerName" className="text-base font-semibold" style={labelStyle}>
            Müşteri Adı
          </label>
          <input
            id="customerName"
            name="customerName"
            type="text"
            required
            placeholder="Örn: Ahmet Kara"
            className={inp}
            style={inpStyle}
          />
        </div>

        {/* Marka */}
        <div className="flex flex-col gap-2">
          <label htmlFor="brand" className="text-base font-semibold" style={labelStyle}>
            Marka
          </label>
          <input
            id="brand"
            name="brand"
            type="text"
            required
            placeholder="Örn: Fiat"
            className={inp}
            style={inpStyle}
          />
        </div>

        {/* Model */}
        <div className="flex flex-col gap-2">
          <label htmlFor="model" className="text-base font-semibold" style={labelStyle}>
            Model
          </label>
          <input
            id="model"
            name="model"
            type="text"
            required
            placeholder="Örn: Egea"
            className={inp}
            style={inpStyle}
          />
        </div>

        {/* Kilometre */}
        <div className="flex flex-col gap-2">
          <label htmlFor="mileage" className="text-base font-semibold" style={labelStyle}>
            Kilometre
          </label>
          <input
            id="mileage"
            name="mileage"
            type="number"
            min={0}
            required
            placeholder="Örn: 125000"
            className={inp}
            style={inpStyle}
          />
        </div>
      </div>

      {state?.hata && (
        <p
          className="rounded-lg px-4 py-3 text-base font-medium"
          style={{ background: "rgba(239,68,68,0.1)", color: "#ef4444" }}
        >
          {state.hata}
        </p>
      )}

      <button
        type="submit"
        disabled={beklemede}
        className="rounded-xl px-4 py-4 text-xl font-black transition-all hover:opacity-90 hover:shadow-md active:scale-[0.98] disabled:opacity-60"
        style={{ background: "var(--theme-accent)", color: "#0d0d0d" }}
      >
        {beklemede ? "Kaydediliyor..." : "Aracı Kaydet"}
      </button>
    </form>
  );
}