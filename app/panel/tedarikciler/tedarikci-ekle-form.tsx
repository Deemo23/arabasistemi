"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { tedarikciEkle } from "@/app/actions/tedarikciler";

export default function TedarikciEkleForm() {
  const [state, formAction, beklemede] = useActionState(tedarikciEkle, undefined);
  const formRef = useRef<HTMLFormElement>(null);
  const [acik, setAcik] = useState(false);

  useEffect(() => {
    if (state?.basarili) {
      formRef.current?.reset();
      setAcik(false);
    }
  }, [state]);

  if (!acik) {
    return (
      <button
        onClick={() => setAcik(true)}
        className="self-start rounded-xl bg-[var(--theme-accent-soft)] px-4 py-2 text-sm font-bold text-[var(--theme-text)]"
      >
        + Tedarikçi Ekle
      </button>
    );
  }

  return (
    <form
      ref={formRef}
      action={formAction}
      className="flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-sm"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-zinc-800">Yeni Tedarikçi</h2>
        <button
          type="button"
          onClick={() => setAcik(false)}
          className="text-xs text-zinc-400 hover:text-zinc-700"
        >
          İptal
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Alan name="name" label="Firma / Ad" required />
        <Alan name="phone" label="Telefon" />
        <Alan name="email" label="E-posta" type="email" />
        <Alan name="address" label="Adres" />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="note" className="text-xs font-semibold text-zinc-700">
          Not
        </label>
        <textarea
          id="note"
          name="note"
          rows={2}
          className="rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none uppercase-input"
          placeholder="İsteğe bağlı"
        />
      </div>

      {state?.hata && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700">
          {state.hata}
        </p>
      )}

      <button
        disabled={beklemede}
        className="rounded-xl bg-[var(--theme-accent-soft)] px-4 py-2 text-sm font-black text-[var(--theme-text)] disabled:opacity-60"
      >
        {beklemede ? "Kaydediliyor..." : "Kaydet"}
      </button>
    </form>
  );
}

function Alan({
  name,
  label,
  type = "text",
  required,
}: {
  name: string;
  label: string;
  type?: string;
  required?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={name} className="text-xs font-semibold text-zinc-700">
        {label}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        required={required}
        className={`rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none${type !== "email" ? " uppercase-input" : ""}`}
      />
    </div>
  );
}