"use client";

import { useState, useTransition } from "react";
import { ustaSil } from "@/app/actions/ustalar";

export function UstaSilButonu({ id, ad }: { id: string; ad: string }) {
  const [isPending, startTransition] = useTransition();
  const [hata, setHata] = useState<string | null>(null);

  function tiklandi() {
    if (!window.confirm(`${ad} adlı ustayı silmek istediğinize emin misiniz?`)) return;
    setHata(null);
    startTransition(async () => {
      try {
        await ustaSil(id);
      } catch (e) {
        setHata(e instanceof Error ? e.message : "Silinemedi.");
      }
    });
  }

  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        onClick={tiklandi}
        disabled={isPending}
        style={{
          borderRadius: "var(--ot-radius-sm)",
          border: "1px solid var(--ot-danger)",
          color: "var(--ot-danger)",
          background: "transparent",
          padding: "6px 14px",
          fontSize: "var(--ot-text-label-size)",
          fontWeight: 700,
          opacity: isPending ? 0.6 : 1,
          cursor: isPending ? "not-allowed" : "pointer",
          width: "100%",
        }}
        className="transition hover:opacity-80"
      >
        {isPending ? "Siliniyor..." : "Ustayı Sil"}
      </button>
      {hata && (
        <p style={{ fontSize: "10px", color: "var(--ot-danger)" }}>{hata}</p>
      )}
    </div>
  );
}