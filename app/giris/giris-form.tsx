"use client";

import { useActionState } from "react";
import { girisYap } from "@/app/actions/auth";

export default function GirisForm() {
  const [state, formAction, beklemede] = useActionState(girisYap, undefined);

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <label htmlFor="email" className="text-lg font-semibold text-zinc-800">
          Kullanıcı Adı
        </label>
        <input
          id="email"
          name="email"
          type="text"
          autoComplete="username"
          autoFocus
          required
          placeholder="Örn: admin"
          className="rounded-xl border-2 border-zinc-300 px-4 py-3 text-lg focus:border-blue-500 focus:outline-none"
        />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="password" className="text-lg font-semibold text-zinc-800">
          Şifre
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          placeholder="Şifrenizi yazın"
          className="rounded-xl border-2 border-zinc-300 px-4 py-3 text-lg focus:border-blue-500 focus:outline-none"
        />
      </div>

      {state?.hata && (
        <p className="rounded-lg bg-red-50 px-4 py-3 text-base font-medium text-red-700">
          {state.hata}
        </p>
      )}

      <button
        type="submit"
        disabled={beklemede}
        className="mt-2 rounded-xl bg-blue-600 px-4 py-4 text-xl font-bold text-white transition-colors hover:bg-blue-700 disabled:opacity-60"
      >
        {beklemede ? "Giriş yapılıyor..." : "Giriş Yap"}
      </button>
    </form>
  );
}
