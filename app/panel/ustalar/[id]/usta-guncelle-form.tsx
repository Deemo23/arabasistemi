"use client";

import { useActionState } from "react";
import { ustaGuncelle } from "@/app/actions/ustalar";

export default function UstaGuncelleForm({
  ustaId,
  name,
  email,
}: {
  ustaId: string;
  name: string;
  email: string;
}) {
  const action = ustaGuncelle.bind(null, ustaId);
  const [state, formAction, beklemede] = useActionState(action, undefined);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <label htmlFor="name" className="text-base font-semibold text-zinc-800">
          Ustanın Adı
        </label>
        <input
          id="name"
          name="name"
          type="text"
          defaultValue={name}
          required
          className="rounded-xl border-2 border-zinc-300 px-4 py-3 text-lg focus:border-blue-500 focus:outline-none"
        />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="email" className="text-base font-semibold text-zinc-800">
          Giriş Adı
        </label>
        <input
          id="email"
          name="email"
          type="text"
          defaultValue={email}
          required
          className="rounded-xl border-2 border-zinc-300 px-4 py-3 text-lg focus:border-blue-500 focus:outline-none"
        />
      </div>

      <div className="rounded-xl bg-amber-50 p-4 text-base text-amber-900">
        Mevcut şifre güvenlik için gösterilmez. Yeni şifre yazarsanız eski
        şifre değişir; boş bırakırsanız aynı kalır.
      </div>

      <div className="flex flex-col gap-2">
        <label
          htmlFor="password"
          className="text-base font-semibold text-zinc-800"
        >
          Yeni Şifre
        </label>
        <input
          id="password"
          name="password"
          type="text"
          placeholder="Boş = değişmez; doluysa en az 8 karakter, harf ve rakam"
          className="rounded-xl border-2 border-zinc-300 px-4 py-3 text-lg focus:border-blue-500 focus:outline-none"
        />
      </div>

      {state?.hata && (
        <p className="rounded-lg bg-red-50 px-4 py-3 text-base font-medium text-red-700">
          {state.hata}
        </p>
      )}
      {state?.basarili && (
        <p className="rounded-lg bg-green-50 px-4 py-3 text-base font-medium text-green-700">
          Usta bilgileri güncellendi.
        </p>
      )}

      <button
        type="submit"
        disabled={beklemede}
        className="rounded-xl bg-blue-600 px-4 py-3 text-lg font-bold text-white transition-colors hover:bg-blue-700 disabled:opacity-60"
      >
        {beklemede ? "Kaydediliyor..." : "Bilgileri Kaydet"}
      </button>
    </form>
  );
}
