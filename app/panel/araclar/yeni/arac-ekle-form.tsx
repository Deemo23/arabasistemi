"use client";

import { useActionState } from "react";
import { aracEkle } from "@/app/actions/araclar";

export default function AracEkleForm({
  kullaniciRolu,
  ustalar,
}: {
  kullaniciRolu: "ADMIN" | "MECHANIC";
  ustalar: { id: string; name: string; email: string }[];
}) {
  const [state, formAction, beklemede] = useActionState(aracEkle, undefined);

  return (
    <form action={formAction} className="flex flex-col gap-5">
      {kullaniciRolu === "ADMIN" && (
        <div className="flex flex-col gap-2">
          <label htmlFor="mechanicId" className="text-base font-semibold text-zinc-800">
            Aracı Kaydedecek Usta
          </label>
          <select
            id="mechanicId"
            name="mechanicId"
            required
            className="rounded-xl border-2 border-zinc-300 px-4 py-3 text-lg focus:border-blue-500 focus:outline-none"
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
        <div className="flex flex-col gap-2">
          <label htmlFor="plate" className="text-base font-semibold text-zinc-800">
            Plaka3
          </label>
          <input
            id="plate"
            name="plate"
            type="text"
            required
            autoFocus
            placeholder="34 ABC 123"
            className="rounded-xl border-2 border-zinc-300 px-4 py-3 text-lg uppercase focus:border-blue-500 focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="customerName" className="text-base font-semibold text-zinc-800">
            Müşteri Adı
          </label>
          <input
            id="customerName"
            name="customerName"
            type="text"
            required
            placeholder="Örn: Ahmet Kara"
            className="rounded-xl border-2 border-zinc-300 px-4 py-3 text-lg focus:border-blue-500 focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="brand" className="text-base font-semibold text-zinc-800">
            Marka
          </label>
          <input
            id="brand"
            name="brand"
            type="text"
            required
            placeholder="Örn: Fiat"
            className="rounded-xl border-2 border-zinc-300 px-4 py-3 text-lg focus:border-blue-500 focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="model" className="text-base font-semibold text-zinc-800">
            Model
          </label>
          <input
            id="model"
            name="model"
            type="text"
            required
            placeholder="Örn: Egea"
            className="rounded-xl border-2 border-zinc-300 px-4 py-3 text-lg focus:border-blue-500 focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="mileage" className="text-base font-semibold text-zinc-800">
            Kilometre
          </label>
          <input
            id="mileage"
            name="mileage"
            type="number"
            min={0}
            required
            placeholder="Örn: 125000"
            className="rounded-xl border-2 border-zinc-300 px-4 py-3 text-lg focus:border-blue-500 focus:outline-none"
          />
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <label htmlFor="price" className="text-base font-semibold text-zinc-800">
            Fiyat
          </label>
          <input
            id="price"
            name="price"
            type="text"
            inputMode="decimal"
            placeholder="Örn: 1500"
            className="rounded-xl border-2 border-zinc-300 px-4 py-3 text-lg focus:border-blue-500 focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="labor" className="text-base font-semibold text-zinc-800">
            İşçilik
          </label>
          <input
            id="labor"
            name="labor"
            type="text"
            inputMode="decimal"
            placeholder="Örn: 500"
            className="rounded-xl border-2 border-zinc-300 px-4 py-3 text-lg focus:border-blue-500 focus:outline-none"
          />
        </div>
      </div>

      {state?.hata && (
        <p className="rounded-lg bg-red-50 px-4 py-3 text-base font-medium text-red-700">
          {state.hata}
        </p>
      )}

      <button
        type="submit"
        disabled={beklemede}
        className="rounded-xl bg-blue-600 px-4 py-4 text-xl font-bold text-white transition-colors hover:bg-blue-700 disabled:opacity-60"
      >
        {beklemede ? "Kaydediliyor..." : "Aracı Kaydet"}
      </button>
    </form>
  );
}