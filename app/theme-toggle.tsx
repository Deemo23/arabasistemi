"use client";

import { useEffect, useState } from "react";

type Tema = "light" | "dark";

function temaUygula(tema: Tema) {
  document.documentElement.classList.toggle("dark", tema === "dark");
  document.documentElement.classList.toggle("light", tema === "light");
}

export default function ThemeToggle() {
  const [tema, setTema] = useState<Tema>("dark");

  useEffect(() => {
    const kayitli = localStorage.getItem("tema") as Tema | null;
    const sistemKoyu = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const ilk = kayitli ?? (sistemKoyu ? "dark" : "light");
    setTema(ilk);
    temaUygula(ilk);
  }, []);

  function degistir() {
    const yeni: Tema = tema === "dark" ? "light" : "dark";
    setTema(yeni);
    temaUygula(yeni);
    localStorage.setItem("tema", yeni);
  }

  return (
    <button
      type="button"
      onClick={degistir}
      aria-label="Tema değiştir"
      className="flex items-center gap-1.5 rounded-full border border-[var(--theme-border)] bg-[var(--theme-surface)] px-3 py-1.5 text-xs font-bold text-[var(--theme-text)] shadow-sm transition hover:border-[var(--theme-accent)] hover:bg-[var(--theme-surface-soft)]"
    >
      {tema === "dark" ? (
        /* Güneş ikonu — light'a geç */
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="5"/>
          <line x1="12" y1="1" x2="12" y2="3"/>
          <line x1="12" y1="21" x2="12" y2="23"/>
          <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/>
          <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
          <line x1="1" y1="12" x2="3" y2="12"/>
          <line x1="21" y1="12" x2="23" y2="12"/>
          <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/>
          <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
        </svg>
      ) : (
        /* Ay ikonu — dark'a geç */
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
        </svg>
      )}
      {tema === "dark" ? "Açık" : "Koyu"}
    </button>
  );
}