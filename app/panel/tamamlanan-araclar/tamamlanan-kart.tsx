"use client";

import Link from "next/link";
import { tarihSaatYaz } from "@/lib/tarih";

const para = new Intl.NumberFormat("tr-TR", {
  style: "currency",
  currency: "TRY",
  maximumFractionDigits: 0,
});

type Parca = {
  id: string;
  name: string;
  number: string | null;
  quantity: number;
  sellPrice: number | null;
};

type Props = {
  id: string;
  plate: string;
  brand: string;
  model: string;
  customerName: string;
  note: string | null;
  ustAdi: string;
  kayitTarihi: string;
  odemeTarihi: string | null;
  iscilik: number;
  brutKar: number;
  paymentMethod: string | null;
  parts: Parca[];
  ziyaretSayisi?: number;
};

const YONTEM_ETIKET: Record<string, { label: string; icon: string }> = {
  NAKIT:       { label: "Nakit",       icon: "💵" },
  HAVALE:      { label: "Havale",      icon: "🏦" },
  KREDI_KARTI: { label: "Kredi Kartı", icon: "💳" },
  FATURA:      { label: "Fatura",      icon: "🧾" },
  ACIK_HESAP:  { label: "Açık Hesap",  icon: "📋" },
};

export default function TamamlananKart({
  id,
  plate,
  brand,
  model,
  customerName,
  note,
  ustAdi,
  kayitTarihi,
  odemeTarihi,
  iscilik,
  brutKar,
  paymentMethod,
  parts,
  ziyaretSayisi = 1,
}: Props) {
  const yontem = paymentMethod ? YONTEM_ETIKET[paymentMethod] : null;

  return (
    <Link
      href={`/panel/tamamlanan-araclar/${id}`}
      className="flex items-center gap-3 rounded-2xl overflow-hidden shadow-sm transition-colors px-4 py-3"
      style={{ background: "var(--theme-surface)", border: "1px solid var(--theme-border)", color: "inherit" }}
      onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = "var(--theme-surface-soft)"; }}
      onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = "var(--theme-surface)"; }}
    >
      {/* Sol: tanımlayıcı bilgiler */}
      <div className="min-w-0 flex-1">
        {/* Satır 1: plaka + rozetler — aynı taban çizgisinde */}
        <div className="flex flex-wrap items-baseline gap-2">
          <span className="text-xl font-black tracking-tight font-mono leading-none" style={{ color: "var(--theme-text)" }}>
            {plate}
          </span>
          <span className="rounded-full px-2 py-0.5 text-[10px] font-black leading-none" style={{ background: "var(--theme-accent)", color: "#0d0d0d" }}>
            ✓ Tamamlandı
          </span>
          {ziyaretSayisi > 1 && (
            <span className="rounded-full px-2 py-0.5 text-[10px] font-semibold leading-none" style={{ background: "var(--theme-surface-soft)", color: "var(--theme-muted)", border: "1px solid var(--theme-border)" }}>
              {ziyaretSayisi} ziyaret
            </span>
          )}
        </div>
        {/* Satır 2+3: marka/model ve müşteri — yakın aralıklı */}
        <div className="mt-1.5 flex flex-col gap-0.5">
          <p className="text-sm font-semibold leading-tight" style={{ color: "var(--theme-text)" }}>{brand} {model}</p>
          <p className="text-xs leading-tight" style={{ color: "var(--theme-muted)" }}>{customerName}</p>
        </div>
      </div>

      {/* Sağ: ok — dikey ortada */}
      <span className="shrink-0 text-lg" style={{ color: "var(--theme-muted)" }}>›</span>
    </Link>
  );
}