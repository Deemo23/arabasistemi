"use client";

import { useActionState, useTransition } from "react";
import { tedarikciGuncelle, tedarikciSil } from "@/app/actions/tedarikciler";

type Tedarikci = {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  note: string | null;
};

export default function TedarikciDuzenleForm({ tedarikci }: { tedarikci: Tedarikci }) {
  const action = tedarikciGuncelle.bind(null, tedarikci.id);
  const [state, formAction, beklemede] = useActionState(action, undefined);
  const [silBekliyor, startSil] = useTransition();

  return (
    <div className="flex flex-col gap-4">
      <form action={formAction} className="flex flex-col gap-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <Alan name="name" label="Firma / Ad" defaultValue={tedarikci.name} required />
          <Alan name="phone" label="Telefon" defaultValue={tedarikci.phone ?? ""} />
          <Alan name="email" label="E-posta" type="email" defaultValue={tedarikci.email ?? ""} />
          <Alan name="address" label="Adres" defaultValue={tedarikci.address ?? ""} />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="note" className="text-xs font-semibold text-zinc-700">Not</label>
          <textarea
            id="note"
            name="note"
            rows={2}
            defaultValue={tedarikci.note ?? ""}
            className="rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none uppercase-input"
          />
        </div>

        {state?.hata && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.hata}</p>
        )}
        {state?.basarili && (
          <p className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">Kaydedildi.</p>
        )}

        <button
          disabled={beklemede}
          className="rounded-lg bg-zinc-900 px-3 py-2 text-sm font-semibold text-white disabled:opacity-60"
        >
          {beklemede ? "Kaydediliyor..." : "Kaydet"}
        </button>
      </form>

      <div className="border-t border-zinc-100 pt-4">
        <p className="mb-2 text-xs text-zinc-500">
          Tedarikçiyi silerseniz geçmiş alım kayıtlarındaki bağlantı kaldırılır, alımlar silinmez.
        </p>
        <button
          disabled={silBekliyor}
          onClick={() => {
            if (!window.confirm("Bu tedarikçiyi silmek istediğinize emin misiniz?")) return;
            startSil(async () => {
              await tedarikciSil(tedarikci.id);
            });
          }}
          className="rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60"
        >
          {silBekliyor ? "Siliniyor..." : "Tedarikçiyi Sil"}
        </button>
      </div>
    </div>
  );
}

function Alan({
  name,
  label,
  type = "text",
  defaultValue = "",
  required,
}: {
  name: string;
  label: string;
  type?: string;
  defaultValue?: string;
  required?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={name} className="text-xs font-semibold text-zinc-700">{label}</label>
      <input
        id={name}
        name={name}
        type={type}
        required={required}
        defaultValue={defaultValue}
        className={`rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none${type !== "email" ? " uppercase-input" : ""}`}
      />
    </div>
  );
}