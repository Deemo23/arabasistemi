"use client";

import { useActionState } from "react";
import { girisYap } from "@/lib/actions/auth";
import ThemeToggle from "@/app/theme-toggle";

export default function GirisSayfasi() {
  const [durum, formAction, gonderiliyor] = useActionState(girisYap, undefined);

  return (
    <div className="auth-page relative flex flex-1 items-center justify-center px-4 py-12">
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>

      <div className="auth-card w-full max-w-sm rounded-3xl p-7 shadow-lg">
        <h1 className="mb-2 text-center text-2xl font-bold text-[var(--auth-text)]">
          🔧 Tamirci Paneli
        </h1>
        <p className="mb-7 text-center text-sm text-[var(--auth-muted)]">
          Devam etmek için giriş yapın
        </p>

        <form action={formAction} className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <label
              htmlFor="kullaniciAdi"
              className="text-sm font-bold text-[var(--auth-text)]"
            >
              Kullanıcı Adı
            </label>
            <input
              id="kullaniciAdi"
              name="kullaniciAdi"
              type="text"
              autoComplete="username"
              autoFocus
              required
              className="rounded-xl border-2 border-[var(--auth-border)] bg-[var(--auth-input)] px-4 py-3 text-sm font-semibold text-[var(--auth-text)] outline-none focus:border-[var(--auth-accent)]"
              placeholder="örn: admin"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="sifre" className="text-sm font-bold text-[var(--auth-text)]">
              Şifre
            </label>
            <input
              id="sifre"
              name="sifre"
              type="password"
              autoComplete="current-password"
              required
              className="rounded-xl border-2 border-[var(--auth-border)] bg-[var(--auth-input)] px-4 py-3 text-sm font-semibold text-[var(--auth-text)] outline-none focus:border-[var(--auth-accent)]"
              placeholder="••••••••"
            />
          </div>

          {durum?.hata && (
            <p className="rounded-lg bg-red-50 px-4 py-3 text-center text-base font-medium text-red-600">
              {durum.hata}
            </p>
          )}

          <button
            type="submit"
            disabled={gonderiliyor}
            className="mt-2 rounded-xl bg-[var(--auth-accent)] px-4 py-3 text-sm font-black text-[var(--auth-text)] transition-colors hover:opacity-90 disabled:opacity-60"
          >
            {gonderiliyor ? "Giriş yapılıyor..." : "Giriş Yap"}
          </button>
        </form>
      </div>
    </div>
  );
}
