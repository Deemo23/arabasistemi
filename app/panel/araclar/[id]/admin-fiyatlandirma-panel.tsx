"use client";

import { useActionState, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { fiyatlandirmaOnayla } from "@/app/actions/araclar";

const para = new Intl.NumberFormat("tr-TR", {
  style: "currency",
  currency: "TRY",
  maximumFractionDigits: 0,
});

export default function AdminFiyatlandirmaPanel({
  aracId,
  parcaMaliyeti,
  parcaSatisi,
  parcaSayisi,
}: {
  aracId: string;
  parcaMaliyeti: number;
  parcaSatisi: number;
  parcaSayisi: number;
}) {
  const action = fiyatlandirmaOnayla.bind(null, aracId);
  const [state, formAction, beklemede] = useActionState(action, undefined);
  const router = useRouter();

  useEffect(() => {
    if (state?.basarili) {
      router.push("/panel/araclar");
    }
  }, [state?.basarili, router]);

  const [iscilik, setIscilik] = useState("");
  const iscilikSayi = parseFloat(iscilik.replace(",", ".")) || 0;
  const toplam = iscilikSayi + parcaSatisi;

  return (
    <div
      className="rounded-2xl p-4 shadow-sm"
      style={{
        border: "2px solid var(--theme-accent)",
        background: "var(--theme-surface)",
      }}
    >
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p
            className="text-xs font-black uppercase tracking-wide"
            style={{ color: "var(--theme-accent)" }}
          >
            Fiyatlandırma
          </p>
          <p className="mt-0.5 text-sm" style={{ color: "var(--theme-muted)" }}>
            İşçilik ücretini girerek onaylayın.
          </p>
        </div>

        <div className="text-right">
          <p className="text-[11px]" style={{ color: "var(--theme-muted)" }}>
            Parça satış ({parcaSayisi})
          </p>
          <p className="text-sm font-bold" style={{ color: "var(--theme-accent)" }}>
            {para.format(parcaSatisi)}
          </p>
        </div>
      </div>

      <form action={formAction} className="flex flex-col gap-3">
        <div className="grid gap-3 sm:grid-cols-2">
          {/* İşçilik */}
          <div className="flex flex-col gap-1">
            <label
              htmlFor="fp-labor"
              className="text-xs font-semibold"
              style={{ color: "var(--theme-text)" }}
            >
              İşçilik (₺)
              <span className="ml-1 font-normal" style={{ color: "var(--theme-muted)" }}>
                (isteğe bağlı)
              </span>
            </label>
            <input
              id="fp-labor"
              name="labor"
              type="text"
              inputMode="decimal"
              placeholder="örn: 800"
              value={iscilik}
              onChange={(e) => setIscilik(e.target.value)}
              className="rounded-lg px-3 py-2 text-sm outline-none w-full"
              style={{
                border: "1px solid var(--theme-border)",
                background: "var(--theme-surface-soft)",
                color: "var(--theme-text)",
              }}
            />
          </div>

          {/* Parça satış toplamı — salt okunur */}
          <div className="flex flex-col gap-1">
            <p className="text-xs font-semibold" style={{ color: "var(--theme-text)" }}>
              Parça satış toplamı
              <span className="ml-1 font-normal" style={{ color: "var(--theme-muted)" }}>
                ({parcaSayisi} parça)
              </span>
            </p>
            <div
              className="flex items-center rounded-lg px-3 py-2 text-sm font-bold cursor-not-allowed select-none"
              style={{
                border: "1px solid var(--theme-border)",
                background: "var(--theme-surface-soft)",
                color: "var(--theme-muted)",
              }}
            >
              {para.format(parcaSatisi)}
            </div>
          </div>
        </div>

        {/* Canlı fiyat özeti */}
        <div
          className="flex items-center justify-between rounded-xl px-4 py-3"
          style={{
            background: "var(--theme-surface-soft)",
            border: "1px solid var(--theme-border)",
          }}
        >
          <p
            className="text-[11px] font-semibold uppercase tracking-wide"
            style={{ color: "var(--theme-muted)" }}
          >
            Müşteri Ödemesi
          </p>
          <p className="text-2xl font-black" style={{ color: "var(--theme-text)" }}>
            {para.format(toplam)}
          </p>
        </div>

        <input type="hidden" name="price" value="" />

        {state?.hata && (
          <p
            className="rounded-lg px-3 py-2 text-sm font-semibold"
            style={{ background: "rgba(239,68,68,0.1)", color: "#ef4444" }}
          >
            {state.hata}
          </p>
        )}

        <button
          type="submit"
          disabled={beklemede}
          className="w-full rounded-xl py-4 text-lg font-black tracking-wide shadow-md transition-all hover:opacity-90 hover:shadow-lg active:scale-[0.98] disabled:opacity-60"
          style={{ background: "var(--theme-accent)", color: "#0d0d0d" }}
        >
          {beklemede ? "Onaylanıyor..." : `✓ Fiyatlandırmayı Onayla — ${para.format(toplam)}`}
        </button>
      </form>
    </div>
  );
}