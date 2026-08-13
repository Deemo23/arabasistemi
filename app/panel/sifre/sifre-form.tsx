"use client";

import { useActionState, useEffect, useRef } from "react";
import { sifreDegistir } from "@/app/actions/auth";

export default function SifreForm() {
  const [state, formAction, beklemede] = useActionState(sifreDegistir, undefined);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.basarili) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="flex max-w-md flex-col gap-4 rounded-3xl bg-white p-5 shadow-sm">
      <div className="flex flex-col gap-2">
        <label htmlFor="eskiSifre" className="text-sm font-black text-zinc-900">
          Eski Şifre
        </label>
        <input id="eskiSifre" name="eskiSifre" type="password" required className="rounded-2xl border border-zinc-200 px-3 py-2 font-semibold outline-none" />
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor="yeniSifre" className="text-sm font-black text-zinc-900">
          Yeni Şifre
        </label>
        <input id="yeniSifre" name="yeniSifre" type="password" required className="rounded-2xl border border-zinc-200 px-3 py-2 font-semibold outline-none" />
      </div>
      {state?.hata && <p className="text-sm font-bold text-red-700">{state.hata}</p>}
      {state?.basarili && (
        <p className="text-sm font-bold text-green-700">Şifreniz değiştirildi.</p>
      )}
      <button disabled={beklemede} className="rounded-2xl bg-[var(--theme-accent-soft)] px-4 py-2 font-black text-[var(--theme-text)]">
        {beklemede ? "Kaydediliyor..." : "Şifreyi Değiştir"}
      </button>
    </form>
  );
}
