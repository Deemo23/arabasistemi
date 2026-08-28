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
      style={{
        borderRadius: "var(--ot-radius-sm)",
        border: "1px solid var(--ot-danger)",
        padding: "6px 14px",
        fontSize: "var(--ot-text-label-size)",
        fontWeight: 700,
        color: "var(--ot-danger)",
        background: "transparent",
        opacity: beklemede ? 0.6 : 1,
        cursor: beklemede ? "not-allowed" : "pointer",
        transition: "opacity 0.15s, background 0.15s",
      }}
    >
      {beklemede ? "Siliniyor..." : "Stok Kalemini Sil"}
    </button>
  );
}