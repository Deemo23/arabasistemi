"use client";

import { useActionState, useEffect, useRef, useState, useMemo } from "react";
import { stokAlimiKaydet } from "@/app/actions/stok";

type MevcutStok = { id: string; name: string; brand: string | null; partNo: string | null; quantity: number };
type Tedarikci = { id: string; name: string; phone: string | null };

export default function StokAlimForm({
  mevcutStoklar,
  tedarikciler,
}: {
  mevcutStoklar: MevcutStok[];
  tedarikciler: Tedarikci[];
}) {
  const [state, formAction, beklemede] = useActionState(stokAlimiKaydet, undefined);
  const formRef = useRef<HTMLFormElement>(null);
  const [stokArama, setStokArama] = useState("");
  const [stokAramaAcik, setStokAramaAcik] = useState(false);
  const [seciliStok, setSeciliStok] = useState<MevcutStok | null>(null);
  const stokInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (state?.basarili) {
      formRef.current?.reset();
      setSeciliStok(null);
      setStokArama("");
    }
  }, [state]);

  const simdi = new Date();
  const yerel = `${simdi.getFullYear()}-${String(simdi.getMonth() + 1).padStart(2, "0")}-${String(simdi.getDate()).padStart(2, "0")}T${String(simdi.getHours()).padStart(2, "0")}:${String(simdi.getMinutes()).padStart(2, "0")}`;

  const filtrelenmisStoklar = useMemo(() => {
    const q = stokArama.toLowerCase().trim();
    if (!q) return mevcutStoklar.slice(0, 8);
    return mevcutStoklar
      .filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          (s.brand ?? "").toLowerCase().includes(q) ||
          (s.partNo ?? "").toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [stokArama, mevcutStoklar]);

  return (
    <form ref={formRef} action={formAction} className="flex flex-col gap-4 rounded-2xl bg-white p-4 shadow-sm">

      {/* Mevcut stok arama */}
      <div className="flex flex-col gap-1">
        <label className="text-xs font-semibold text-zinc-700">
          Mevcut stoğa ekle <span className="font-normal text-zinc-400">(isteğe bağlı)</span>
        </label>
        <div className="relative">
          <input
            ref={stokInputRef}
            type="text"
            value={seciliStok ? `${seciliStok.name}${seciliStok.brand ? ` · ${seciliStok.brand}` : ""}` : stokArama}
            onChange={(e) => {
              setSeciliStok(null);
              setStokArama(e.target.value);
              setStokAramaAcik(true);
            }}
            onFocus={() => setStokAramaAcik(true)}
            onBlur={() => setTimeout(() => setStokAramaAcik(false), 150)}
            placeholder="Ürün adı veya marka ile ara..."
            className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none"
          />
          {seciliStok && (
            <button
              type="button"
              onClick={() => { setSeciliStok(null); setStokArama(""); stokInputRef.current?.focus(); }}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700"
            >
              ✕
            </button>
          )}
          {stokAramaAcik && !seciliStok && filtrelenmisStoklar.length > 0 && (
            <div className="absolute z-20 mt-1 w-full overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-lg">
              {filtrelenmisStoklar.map((stok) => (
                <button
                  key={stok.id}
                  type="button"
                  onMouseDown={() => {
                    setSeciliStok(stok);
                    setStokArama("");
                    setStokAramaAcik(false);
                  }}
                  className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-zinc-50"
                >
                  <div>
                    <span className="font-medium text-zinc-800">{stok.name}</span>
                    {stok.brand && <span className="ml-2 text-xs text-zinc-400">{stok.brand}</span>}
                    {stok.partNo && <span className="ml-2 text-xs text-zinc-300">#{stok.partNo}</span>}
                  </div>
                  <span className="text-xs text-zinc-500">{stok.quantity} adet</span>
                </button>
              ))}
            </div>
          )}
        </div>
        <input type="hidden" name="existingStockId" value={seciliStok?.id ?? ""} />
        {seciliStok && (
          <p className="text-xs text-zinc-500">
            Seçildi: <span className="font-semibold">{seciliStok.name}</span>
            {seciliStok.brand && <span className="text-zinc-400"> · {seciliStok.brand}</span>}
            {" "}· mevcut {seciliStok.quantity} adet
          </p>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Alan name="name" label="Ürün adı" required defaultValue={seciliStok?.name} />
        <Alan name="brand" label="Marka" defaultValue={seciliStok?.brand ?? undefined} />
        <Alan name="partNo" label="Parça no" defaultValue={seciliStok?.partNo ?? undefined} />
        <Alan name="buyPrice" label="Alım fiyatı" type="number" required />
        <Alan name="sellPrice" label="Satış fiyatı" type="number" required />
        <Alan name="quantity" label="Alınan adet" type="number" required />
        <Alan name="purchasedAt" label="Alım tarihi / saati" type="datetime-local" defaultValue={yerel} />
        <Alan name="invoiceNo" label="Fatura / fiş no" />
      </div>

      {/* Tedarikçi seçimi */}
      <div className="flex flex-col gap-1">
        <label htmlFor="supplierId" className="text-xs font-semibold text-zinc-700">
          Tedarikçi <span className="font-normal text-zinc-400">(isteğe bağlı)</span>
        </label>
        <select
          id="supplierId"
          name="supplierId"
          className="rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none"
        >
          <option value="">— Seçilmedi —</option>
          {tedarikciler.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}{t.phone ? ` · ${t.phone}` : ""}
            </option>
          ))}
        </select>
        <p className="text-[11px] text-zinc-400">
          Tedarikçi listesini{" "}
          <a href="/panel/tedarikciler" className="underline hover:text-zinc-700" target="_blank">
            buradan
          </a>{" "}
          yönetebilirsiniz.
        </p>
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="note" className="text-xs font-semibold text-zinc-700">Not</label>
        <textarea
          id="note"
          name="note"
          rows={2}
          className="rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none"
          placeholder="İsteğe bağlı"
        />
      </div>

      {state?.hata && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700">{state.hata}</p>
      )}
      {state?.basarili && (
        <p className="rounded-lg bg-green-50 px-3 py-2 text-sm font-medium text-green-700">Stok alımı kaydedildi.</p>
      )}

      <button
        disabled={beklemede}
        className="rounded-xl bg-[var(--theme-accent-soft)] px-4 py-2 text-sm font-black text-[var(--theme-text)] disabled:opacity-60"
      >
        {beklemede ? "Kaydediliyor..." : "Alımı Kaydet"}
      </button>
    </form>
  );
}

function Alan({
  name,
  label,
  type = "text",
  required,
  defaultValue,
}: {
  name: string;
  label: string;
  type?: string;
  required?: boolean;
  defaultValue?: string;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={name} className="text-xs font-semibold text-zinc-700">{label}</label>
      <input
        id={name}
        name={name}
        type={type}
        required={required}
        min={type === "number" ? 0 : undefined}
        step={type === "number" ? "0.01" : undefined}
        defaultValue={defaultValue}
        className="rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none"
      />
    </div>
  );
}