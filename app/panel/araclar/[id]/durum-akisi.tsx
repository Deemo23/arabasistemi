"use client";

import { useTransition } from "react";
import { aracDurumAyarla } from "@/app/actions/araclar";
import { ARAC_DURUMLARI, ARAC_DURUM_ETIKET, type AracDurum } from "@/lib/arac-durum";

export default function DurumAkisi({
  aracId,
  durum,
}: {
  aracId: string;
  durum: AracDurum | string;
}) {
  const [beklemede, startTransition] = useTransition();
  const aktifIndex = ARAC_DURUMLARI.indexOf(durum as AracDurum);

  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm">
      <p className="mb-3 text-xs font-bold text-zinc-500">Durum akışı</p>
      <div className="flex flex-wrap gap-1.5">
        {ARAC_DURUMLARI.map((adim, index) => {
          const aktif = adim === durum;
          const gecmis = aktifIndex > index;
          return (
            <button
              key={adim}
              type="button"
              disabled={beklemede}
              onClick={() => {
                startTransition(async () => {
                  await aracDurumAyarla(aracId, adim);
                });
              }}
              className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition-colors disabled:opacity-60 ${
                aktif
                  ? "bg-[var(--theme-accent)] text-[var(--theme-text)]"
                  : gecmis
                    ? "bg-[var(--theme-accent-soft)] text-[var(--theme-text)]"
                    : "bg-zinc-100 text-zinc-500 hover:bg-zinc-200"
              }`}
            >
              {ARAC_DURUM_ETIKET[adim]}
            </button>
          );
        })}
      </div>
    </div>
  );
}
