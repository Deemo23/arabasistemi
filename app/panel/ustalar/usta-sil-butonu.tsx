"use client";

import { useState, useTransition } from "react";
import { ustaSil } from "@/lib/actions/mechanics";

export function UstaSilButonu({ id, ad }: { id: string; ad: string }) {
  const [isPending, startTransition] = useTransition();
  const [hata, setHata] = useState<string | null>(null);

  function tiklandi() {
    const eminMi = window.confirm(
      `${ad} adlı ustayı silmek istediğinize emin misiniz?`
    );
    if (!eminMi) return;

    setHata(null);
    startTransition(async () => {
      const sonuc = await ustaSil(id);
      if (sonuc?.hata) {
        setHata(sonuc.hata);
      }
    });
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={tiklandi}
        disabled={isPending}
        className="rounded-lg border-2 border-red-300 px-4 py-2 text-base font-semibold text-red-600 transition-colors hover:bg-red-50 disabled:opacity-60"
      >
        {isPending ? "Siliniyor..." : "Sil"}
      </button>
      {hata && <p className="max-w-[220px] text-right text-sm text-red-600">{hata}</p>}
    </div>
  );
}
