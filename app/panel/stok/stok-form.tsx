"use client";

import { useTransition } from "react";
import { stokSil } from "@/app/actions/stok";

export function StokSilButton({ stokId }: { stokId: string }) {
  const [beklemede, startTransition] = useTransition();

  return (
    <button
      disabled={beklemede}
      onClick={() => {
        if (!window.confirm("Bu stok kalemini silmek istiyor musunuz?")) return;
        startTransition(async () => stokSil(stokId));
      }}
      className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-50"
    >
      {beklemede ? "Siliniyor..." : "Sil"}
    </button>
  );
}
