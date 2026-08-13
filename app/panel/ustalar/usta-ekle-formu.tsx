"use client";

import { useActionState, useRef, useEffect } from "react";
import { ustaEkle } from "@/lib/actions/mechanics";

export function UstaEkleFormu() {
  const [durum, formAction, gonderiliyor] = useActionState(ustaEkle, undefined);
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
      <h2 className="text-xl font-bold text-slate-800">Yeni Usta Ekle</h2>

      <div className="flex flex-col gap-2">
        <label htmlFor="ad" className="text-base font-semibold text-slate-700">
          Adı Soyadı
        </label>
        <input
          id="ad"
          name="ad"
          type="text"
          required
          placeholder="örn: Mehmet Yılmaz"
          className="rounded-xl border-2 border-slate-300 px-4 py-3 text-lg outline-none focus:border-blue-500"
        />
      </div>

      <div className="flex flex-col gap-2">
        <label
          htmlFor="kullaniciAdi"
          className="text-base font-semibold text-slate-700"
        >
          Kullanıcı Adı
        </label>
        <input
          id="kullaniciAdi"
          name="kullaniciAdi"
          type="text"
          required
          placeholder="örn: mehmet"
          className="rounded-xl border-2 border-slate-300 px-4 py-3 text-lg outline-none focus:border-blue-500"
        />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="sifre" className="text-base font-semibold text-slate-700">
          Şifre
        </label>
        <input
          id="sifre"
          name="sifre"
          type="text"
          required
          placeholder="en az 8 karakter, harf ve rakam"
          className="rounded-xl border-2 border-slate-300 px-4 py-3 text-lg outline-none focus:border-blue-500"
        />
      </div>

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
        {gonderiliyor ? "Ekleniyor..." : "Ustayı Ekle"}
      </button>
    </form>
  );
}
