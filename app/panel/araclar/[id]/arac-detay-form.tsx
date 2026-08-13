"use client";

import { useActionState, useTransition } from "react";
import {
  aracGuncelle,
  aracSil,
  parcaSil,
} from "@/app/actions/araclar";
import { ARAC_DURUMLARI, ARAC_DURUM_ETIKET, type AracDurum } from "@/lib/arac-durum";
import { guvenliParcaFotoUrl } from "@/lib/parca-yukleme";

type Usta = { id: string; name: string; email: string };
type Parca = {
  id: string;
  name: string;
  number: string | null;
  brand?: string | null;
  partType?: string | null;
  buyPrice?: number | null;
  sellPrice?: number | null;
  stockItemId?: string | null;
  photoUrl?: string | null;
  createdAt?: string | null;
};

export default function AracDetayForm({
  arac,
  ustalar,
  kullaniciRolu,
}: {
  arac: {
    id: string;
    plate: string;
    brand: string;
    model: string;
    customerName: string;
    mileage: number;
    status: AracDurum | string;
    price: string;
    labor: string;
    createdById: string;
  };
  ustalar: Usta[];
  kullaniciRolu: "ADMIN" | "MECHANIC";
}) {
  const action = aracGuncelle.bind(null, arac.id);
  const [state, formAction, beklemede] = useActionState(action, undefined);

  return (
    <form action={formAction} className="flex flex-col gap-3">
      {kullaniciRolu === "ADMIN" && (
        <div className="flex flex-col gap-1">
          <label htmlFor="mechanicId" className="text-xs font-semibold text-zinc-600">
            Sorumlu usta
          </label>
          <select
            id="mechanicId"
            name="mechanicId"
            defaultValue={arac.createdById}
            required
            className="rounded-lg border border-zinc-200 bg-zinc-50/60 px-3 py-2 text-sm outline-none"
          >
            {ustalar.map((usta) => (
              <option key={usta.id} value={usta.id}>
                {usta.name} ({usta.email})
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <Alan id="plate" label="Plaka" defaultValue={arac.plate} />
        <Alan id="customerName" label="Müşteri" defaultValue={arac.customerName} />
        <Alan id="brand" label="Marka" defaultValue={arac.brand} />
        <Alan id="model" label="Model" defaultValue={arac.model} />
        <Alan
          id="mileage"
          label="Kilometre"
          defaultValue={String(arac.mileage)}
          type="number"
        />
        <div className="flex flex-col gap-1">
          <label htmlFor="status" className="text-xs font-semibold text-zinc-600">
            Durum
          </label>
          <select
            id="status"
            name="status"
            defaultValue={arac.status}
            className="rounded-lg border border-zinc-200 bg-zinc-50/60 px-3 py-2 text-sm outline-none"
          >
            {ARAC_DURUMLARI.map((durum) => (
              <option key={durum} value={durum}>
                {ARAC_DURUM_ETIKET[durum]}
              </option>
            ))}
          </select>
        </div>
        <Alan id="price" label="Fiyat" defaultValue={arac.price} />
        <Alan id="labor" label="İşçilik" defaultValue={arac.labor} />
      </div>

      {state?.hata && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.hata}</p>
      )}
      {state?.basarili && (
        <p className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">
          Kaydedildi.
        </p>
      )}

      <button
        type="submit"
        disabled={beklemede}
        className="rounded-lg bg-zinc-900 px-3 py-2 text-sm font-semibold text-white disabled:opacity-60"
      >
        {beklemede ? "Kaydediliyor..." : "Kaydet"}
      </button>
    </form>
  );
}

// ParcaEkleForm artık ayrı dosyada: parca-ekle-form.tsx

export function ParcaListesi({
  aracId,
  parcalar,
}: {
  aracId: string;
  parcalar: Parca[];
}) {
  if (parcalar.length === 0) {
    return <p className="text-xs text-zinc-500">Henüz parça yok.</p>;
  }

  return (
    <ul className="flex flex-col gap-1.5">
      {parcalar.map((parca) => (
        <li
          key={parca.id}
          className="flex items-center justify-between gap-2 rounded-lg border border-zinc-100 bg-zinc-50/50 px-3 py-2"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <ParcaFoto url={parca.photoUrl} alt={parca.name} />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-zinc-800">
                {parca.name}
                {parca.number ? (
                  <span className="ml-1.5 text-[11px] font-medium text-zinc-500">
                    #{parca.number}
                  </span>
                ) : null}
              </p>
              <p className="text-[11px] text-zinc-500">
                {[
                  parca.brand,
                  parca.partType,
                  parca.stockItemId ? "Stoktan" : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
              <p className="text-[11px] text-zinc-400">
                {parca.buyPrice != null || parca.sellPrice != null
                  ? `${parca.buyPrice != null ? `Alış ${Number(parca.buyPrice).toLocaleString("tr-TR")}` : ""}${
                      parca.buyPrice != null && parca.sellPrice != null ? " / " : ""
                    }${parca.sellPrice != null ? `Satış ${Number(parca.sellPrice).toLocaleString("tr-TR")}` : ""} TL`
                  : "Fiyat yok"}
              </p>
            </div>
          </div>
          <ParcaSilButonu aracId={aracId} parcaId={parca.id} />
        </li>
      ))}
    </ul>
  );
}

function ParcaFoto({ url, alt }: { url?: string | null; alt: string }) {
  const foto = guvenliParcaFotoUrl(url);
  if (!foto) return null;
  return (
    <a
      href={foto}
      target="_blank"
      rel="noopener noreferrer"
      className="shrink-0"
    >
      <img
        src={foto}
        alt={alt}
        className="h-10 w-10 rounded-md border border-zinc-200 object-cover transition-opacity hover:opacity-80"
      />
    </a>
  );
}

export function AracSilButonu({ aracId }: { aracId: string }) {
  const [beklemede, startTransition] = useTransition();

  return (
    <button
      type="button"
      onClick={() => {
        if (!window.confirm("Bu aracı silmek istediğinize emin misiniz?")) return;
        startTransition(async () => {
          await aracSil(aracId);
        });
      }}
      disabled={beklemede}
      className="rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60"
    >
      {beklemede ? "Siliniyor..." : "Aracı Sil"}
    </button>
  );
}

function ParcaSilButonu({
  aracId,
  parcaId,
}: {
  aracId: string;
  parcaId: string;
}) {
  const [beklemede, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={beklemede}
      onClick={() => {
        startTransition(async () => {
          await parcaSil(aracId, parcaId);
        });
      }}
      className="shrink-0 rounded-md px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60"
    >
      Sil
    </button>
  );
}

function Alan({
  id,
  label,
  defaultValue = "",
  type = "text",
  placeholder,
  required,
}: {
  id: string;
  label: string;
  defaultValue?: string;
  type?: string;
  placeholder?: string;
  required?: boolean;
}) {
  const zorunlu =
    required ?? ["plate", "customerName", "brand", "model", "mileage"].includes(id);

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-xs font-semibold text-zinc-600">
        {label}
      </label>
      <input
        id={id}
        name={id}
        type={type}
        min={type === "number" ? 0 : undefined}
        defaultValue={defaultValue}
        placeholder={placeholder}
        required={zorunlu}
        className="rounded-lg border border-zinc-200 bg-zinc-50/60 px-3 py-2 text-sm outline-none focus:bg-white"
      />
    </div>
  );
}
