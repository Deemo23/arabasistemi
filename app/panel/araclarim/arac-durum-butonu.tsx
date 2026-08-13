"use client";

import { useTransition } from "react";
import { aracDurumDegistir } from "@/app/actions/araclar";
import { ARAC_DURUMLARI, ARAC_DURUM_ETIKET, type AracDurum } from "@/lib/arac-durum";

export function AracDurumButonu({
  id,
  durum,
}: {
  id: string;
  durum: AracDurum | string;
}) {
  const [beklemede, startTransition] = useTransition();
  const index = ARAC_DURUMLARI.indexOf(durum as AracDurum);
  const sonraki =
    index >= 0 && index < ARAC_DURUMLARI.length - 1
      ? ARAC_DURUMLARI[index + 1]
      : null;

  if (!sonraki) {
    return (
      <span className="text-[11px] font-semibold text-zinc-400">Teslim edildi</span>
    );
  }

  return (
    <button
      type="button"
      disabled={beklemede}
      onClick={() => {
        startTransition(async () => {
          await aracDurumDegistir(id);
        });
      }}
      className="rounded-lg border border-zinc-200 px-2.5 py-1 text-[11px] font-bold text-zinc-700 hover:bg-zinc-50 disabled:opacity-60"
    >
      {beklemede ? "..." : `İleri → ${ARAC_DURUM_ETIKET[sonraki]}`}
    </button>
  );
}
