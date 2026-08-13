"use client";

import { useActionState, useRef, useEffect } from "react";
import { ustaEkle } from "@/app/actions/ustalar";

export default function UstaEkleForm() {
  const [state, formAction, beklemede] = useActionState(ustaEkle, undefined);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state === undefined) {
      formRef.current?.reset();
    }
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <label htmlFor="name" className="text-base font-semibold text-zinc-800">
          Ustanın Adı Soyadı
        </label>
        <input
          id="name"
          name="name"
          type="text"
          required
          placeholder="Örn: Mehmet Yılmaz"
          className="rounded-xl border-2 border-zinc-300 px-4 py-3 text-lg focus:border-blue-500 focus:outline-none"
        />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="email" className="text-base font-semibold text-zinc-800">
          Kullanıcı Adı
        </label>
        <input
          id="email"
          name="email"
          type="text"
          required
          placeholder="Örn: mehmet"
          className="rounded-xl border-2 border-zinc-300 px-4 py-3 text-lg focus:border-blue-500 focus:outline-none"
        />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="password" className="text-base font-semibold text-zinc-800">
          Şifre
        </label>
        <input
          id="password"
          name="password"
          type="text"
          required
          placeholder="En az 8 karakter, harf ve rakam"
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
        className="rounded-xl bg-blue-600 px-4 py-3 text-lg font-bold text-white transition-colors hover:bg-blue-700 disabled:opacity-60"
      >
        {beklemede ? "Ekleniyor..." : "+ Usta Ekle"}
      </button>
    </form>
  );
}
