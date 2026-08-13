"use client";

import { useTransition } from "react";
import { ustaSil } from "@/app/actions/ustalar";

export default function UstaSilButonu({
  ustaId,
  ustaAdi,
}: {
  ustaId: string;
  ustaAdi: string;
}) {
  const [beklemede, startTransition] = useTransition();

  function tikla() {
    const onaylandi = window.confirm(
      `"${ustaAdi}" adlı ustayı silmek istediğinize emin misiniz?`
    );
    if (!onaylandi) return;

    startTransition(async () => {
      try {
        await ustaSil(ustaId);
      } catch (hata) {
        window.alert(
          hata instanceof Error ? hata.message : "Bir hata oluştu."
        );
      }
    });
  }

  return (
    <button
      onClick={tikla}
      disabled={beklemede}
      className="rounded-lg border-2 border-red-300 px-3 py-2 text-sm font-semibold text-red-700 transition-colors hover:bg-red-50 disabled:opacity-60"
    >
      {beklemede ? "Siliniyor..." : "Sil"}
    </button>
  );
}
