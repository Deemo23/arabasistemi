"use client";

import { useEffect } from "react";

type Tema = "light" | "dark";

export default function ThemeToggle() {
  useEffect(() => {
    const kayitliTema = localStorage.getItem("tema") as Tema | null;
    const sistemKoyu = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const ilkTema = kayitliTema ?? (sistemKoyu ? "dark" : "light");
    temaUygula(ilkTema);
  }, []);

  function degistir() {
    const koyuMu = document.documentElement.classList.contains("dark");
    const yeniTema = koyuMu ? "light" : "dark";
    temaUygula(yeniTema);
    localStorage.setItem("tema", yeniTema);
  }

  return (
    <button
      type="button"
      onClick={degistir}
      className="rounded-xl border border-[var(--theme-border,#e5e7eb)] bg-[var(--theme-surface,#ffffff)] px-3 py-1.5 text-xs font-black text-[var(--theme-text,#27272a)] shadow-sm transition hover:bg-[var(--theme-surface-soft,#f4f4f5)]"
      aria-label="Tema değiştir"
    >
      Tema
    </button>
  );
}

function temaUygula(tema: Tema) {
  document.documentElement.classList.toggle("dark", tema === "dark");
  document.documentElement.classList.toggle("light", tema === "light");
}
