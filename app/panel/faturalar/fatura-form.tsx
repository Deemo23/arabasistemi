"use client";

import { useActionState, useState, useRef, useEffect } from "react";
import { faturaEkle } from "@/app/actions/fatura";

const para = new Intl.NumberFormat("tr-TR", {
  style: "currency",
  currency: "TRY",
  maximumFractionDigits: 2,
});

type Kalem = { id: number; description: string; amount: string };

let kalemSayac = 1;

const INP = "rounded-xl px-3 py-2.5 text-sm outline-none w-full";
const INP_S = { border: "1px solid var(--theme-border)", background: "var(--theme-surface-soft)", color: "var(--theme-text)" } as React.CSSProperties;
const AYRAC = { borderTop: "1px solid var(--theme-border)" } as React.CSSProperties;

export default function FaturaForm() {
  const [state, formAction, beklemede] = useActionState(faturaEkle, undefined);
  const [kalemler, setKalemler] = useState<Kalem[]>([{ id: 0, description: "", amount: "" }]);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.basarili) {
      formRef.current?.reset();
      setKalemler([{ id: kalemSayac++, description: "", amount: "" }]);
    }
  }, [state?.basarili]);

  const kalemEkle = () => setKalemler((k) => [...k, { id: kalemSayac++, description: "", amount: "" }]);
  const kalemSil = (id: number) => setKalemler((k) => k.filter((item) => item.id !== id));
  const kalemGuncelle = (id: number, alan: "description" | "amount", deger: string) =>
    setKalemler((k) => k.map((item) => (item.id === id ? { ...item, [alan]: deger } : item)));

  const toplam = kalemler.reduce((t, k) => {
    const val = parseFloat(k.amount.replace(",", "."));
    return t + (isNaN(val) ? 0 : val);
  }, 0);

  const kalemlerJson = JSON.stringify(
    kalemler
      .filter((k) => k.description.trim() && k.amount)
      .map((k) => ({ description: k.description.trim(), amount: parseFloat(k.amount.replace(",", ".")) }))
  );

  return (
    <form ref={formRef} action={formAction} className="flex flex-col gap-0">
      <input type="hidden" name="items" value={kalemlerJson} />

      {/* ── Bölüm A: Üst bilgiler ── */}
      <div className="pb-5">
        <p className="mb-3 text-[10px] font-black uppercase tracking-widest" style={{ color: "var(--theme-muted)" }}>Fatura Bilgileri</p>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold uppercase tracking-wide" style={{ color: "var(--theme-muted)" }}>
              Faturayı Kesen *
            </label>
            <input name="issuer" required placeholder="Firma / Kişi adı" className={INP} style={INP_S} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold uppercase tracking-wide" style={{ color: "var(--theme-muted)" }}>
              Fatura No
            </label>
            <input name="invoiceNo" placeholder="Opsiyonel" className={INP} style={INP_S} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold uppercase tracking-wide" style={{ color: "var(--theme-muted)" }}>
              Fatura Tarihi *
            </label>
            <input
              name="date" type="date" required
              defaultValue={new Date().toISOString().slice(0, 10)}
              className={INP} style={INP_S}
            />
          </div>
        </div>
      </div>

      {/* ── Bölüm B: Kalemler ── */}
      <div className="py-5" style={AYRAC}>
        <p className="mb-3 text-[10px] font-black uppercase tracking-widest" style={{ color: "var(--theme-muted)" }}>Kalemler</p>
        <div className="overflow-hidden rounded-2xl" style={{ border: "1px solid var(--theme-border)" }}>
          {/* Tablo başlığı */}
          <div
            className="grid px-4 py-2.5 text-[10px] font-black uppercase tracking-widest"
            style={{ gridTemplateColumns: "1fr 160px 40px", background: "var(--theme-surface-soft)", borderBottom: "1px solid var(--theme-border)", color: "var(--theme-muted)" }}
          >
            <span>Kalem Açıklaması</span>
            <span className="text-right pr-1">Tutar (₺)</span>
            <span />
          </div>

          {/* Kalem satırları */}
          {kalemler.map((kalem, i) => (
            <div
              key={kalem.id}
              className="grid items-center gap-2 px-3 py-2"
              style={{ gridTemplateColumns: "1fr 160px 40px", borderBottom: i < kalemler.length - 1 ? "1px solid var(--theme-border)" : "none" }}
            >
              <input
                type="text"
                placeholder={`Kalem ${i + 1} — örn. Yedek parça, Kira, İşçilik...`}
                value={kalem.description}
                onChange={(e) => kalemGuncelle(kalem.id, "description", e.target.value)}
                className="rounded-lg px-3 py-2 text-sm outline-none w-full"
                style={INP_S}
              />
              <input
                type="text"
                inputMode="decimal"
                placeholder="0.00"
                value={kalem.amount}
                onChange={(e) => kalemGuncelle(kalem.id, "amount", e.target.value.replace(/[^0-9.,]/g, ""))}
                className="rounded-lg px-3 py-2 text-right text-sm font-mono outline-none w-full"
                style={INP_S}
              />
              <button
                type="button"
                onClick={() => kalemSil(kalem.id)}
                disabled={kalemler.length === 1}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-sm font-bold transition hover:opacity-70 disabled:opacity-20"
                style={{ color: "#ef4444", background: "rgba(239,68,68,0.08)", flexShrink: 0 }}
              >
                ✕
              </button>
            </div>
          ))}

          {/* + Kalem Ekle + Toplam — TUTAR kolonuyla hizalı */}
          <div
            className="grid items-center px-3 py-3"
            style={{ gridTemplateColumns: "1fr 160px 40px", borderTop: "1px solid var(--theme-border)", background: "var(--theme-surface-soft)" }}
          >
            <button
              type="button"
              onClick={kalemEkle}
              className="justify-self-start rounded-lg px-3 py-1.5 text-xs font-bold transition hover:opacity-80"
              style={{ border: "1px solid var(--theme-border)", color: "var(--theme-text)", background: "transparent" }}
            >
              + Kalem Ekle
            </button>
            <div className="flex flex-col items-end gap-0.5">
              <span className="text-[9px] font-black uppercase tracking-widest" style={{ color: "var(--theme-muted)" }}>TOPLAM</span>
              <span className="text-xl font-black leading-none" style={{ color: "var(--theme-accent)", letterSpacing: "-0.02em" }}>
                {para.format(toplam)}
              </span>
            </div>
            <span />
          </div>
        </div>
      </div>

      {/* ── Bölüm C: Not (opsiyonel, daha soluk/küçük) ── */}
      <div className="py-5" style={AYRAC}>
        <div className="flex flex-col gap-1.5">
          <label className="text-[10px] font-bold uppercase tracking-wide" style={{ color: "var(--theme-muted)" }}>
            Not (opsiyonel)
          </label>
          <textarea
            name="note"
            rows={2}
            placeholder="Fatura hakkında not..."
            className="rounded-xl px-3 py-2 text-xs outline-none resize-none opacity-70 focus:opacity-100 transition-opacity"
            style={{ border: "1px solid var(--theme-border)", background: "var(--theme-surface-soft)", color: "var(--theme-text)" }}
          />
        </div>
      </div>

      {/* ── Hata / başarı ── */}
      <div className="pt-1" style={AYRAC}>
        {state?.hata && (
          <p className="mb-3 rounded-xl px-4 py-3 text-sm font-semibold" style={{ background: "rgba(239,68,68,0.1)", color: "#ef4444" }}>
            {state.hata}
          </p>
        )}
        {state?.basarili && (
          <p className="mb-3 rounded-xl px-4 py-3 text-sm font-semibold" style={{ background: "rgba(34,197,94,0.1)", color: "#22c55e" }}>
            ✓ Fatura kaydedildi
          </p>
        )}

        <button
          type="submit"
          disabled={beklemede}
          className="w-full rounded-xl py-3.5 text-base font-black transition hover:opacity-90 active:scale-[0.98] disabled:opacity-60"
          style={{ background: "var(--theme-accent)", color: "#0d0d0d" }}
        >
          {beklemede ? "Kaydediliyor..." : `Faturayı Kaydet — ${para.format(toplam)}`}
        </button>
      </div>
    </form>
  );
}