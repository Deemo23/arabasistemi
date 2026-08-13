"use client";

import { useActionState, useRef, useEffect } from "react";
import { aracEkle } from "@/lib/actions/vehicles";

export function AracEkleFormu() {
  const [durum, formAction, gonderiliyor] = useActionState(aracEkle, undefined);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (durum?.basari) {
      formRef.current?.reset();
    }
  }, [durum]);

  return (
    <form
      ref={formRef}
      action={formAction}
      className="flex flex-col gap-4 rounded-2xl bg-white p-6 shadow-sm"
    >
      <h2 className="text-xl font-bold text-slate-800">Yeni Araç Ekle</h2>

      <Alan id="plaka" ad="plaka" etiket="Plaka" ornek="34 ABC 123" gerekli />
      <Alan id="marka" ad="marka" etiket="Marka" ornek="örn: Fiat" gerekli />
      <Alan id="model" ad="model" etiket="Model" ornek="örn: Egea" gerekli />
      <Alan
        id="musteriAdi"
        ad="musteriAdi"
        etiket="Müşteri Adı"
        ornek="örn: Ahmet Kaya"
        gerekli
      />
      <Alan
        id="kilometre"
        ad="kilometre"
        etiket="Kilometre"
        ornek="örn: 125000"
        tip="number"
        gerekli
      />
      <Alan
        id="fiyat"
        ad="fiyat"
        etiket="Fiyat (₺) — isteğe bağlı"
        ornek="örn: 1500"
        tip="number"
      />
      <Alan
        id="iscilik"
        ad="iscilik"
        etiket="İşçilik (₺) — isteğe bağlı"
        ornek="örn: 500"
        tip="number"
      />

      {durum?.hata && (
        <p className="rounded-lg bg-red-50 px-4 py-3 text-base font-medium text-red-600">
          {durum.hata}
        </p>
      )}
      {durum?.basari && (
        <p className="rounded-lg bg-green-50 px-4 py-3 text-base font-medium text-green-700">
          {durum.basari}
        </p>
      )}

      <button
        type="submit"
        disabled={gonderiliyor}
        className="rounded-xl bg-blue-600 px-4 py-3 text-lg font-bold text-white transition-colors hover:bg-blue-700 disabled:opacity-60"
      >
        {gonderiliyor ? "Ekleniyor..." : "Aracı Ekle"}
      </button>
    </form>
  );
}

function Alan({
  id,
  ad,
  etiket,
  ornek,
  tip = "text",
  gerekli = false,
}: {
  id: string;
  ad: string;
  etiket: string;
  ornek?: string;
  tip?: string;
  gerekli?: boolean;
}) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-base font-semibold text-slate-700">
        {etiket}
      </label>
      <input
        id={id}
        name={ad}
        type={tip}
        required={gerekli}
        placeholder={ornek}
        min={tip === "number" ? 0 : undefined}
        className="rounded-xl border-2 border-slate-300 px-4 py-3 text-lg outline-none focus:border-blue-500"
      />
    </div>
  );
}
