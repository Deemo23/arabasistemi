"use client";

import { useState, useMemo } from "react";
import Link from "next/link";

const para = new Intl.NumberFormat("tr-TR", {
  style: "currency",
  currency: "TRY",
  maximumFractionDigits: 0,
});

type StokItem = {
  id: string;
  name: string;
  brand: string | null;
  partNo: string | null;
  supplier: string | null;
  buyPrice: number;
  sellPrice: number;
  quantity: number;
  updatedAt: string;
};

export default function StokArama({ stoklar }: { stoklar: StokItem[] }) {
  const [aramaMetin, setAramaMetin] = useState("");
  const [filtreMarka, setFiltreMarka] = useState("");
  const [filtreTedarikci, setFiltreTedarikci] = useState("");

  // Benzersiz marka ve tedarikçi listeleri
  const markalar = useMemo(() => {
    const set = new Set<string>();
    stoklar.forEach((s) => { if (s.brand) set.add(s.brand); });
    return Array.from(set).sort();
  }, [stoklar]);

  const tedarikciler = useMemo(() => {
    const set = new Set<string>();
    stoklar.forEach((s) => { if (s.supplier) set.add(s.supplier); });
    return Array.from(set).sort();
  }, [stoklar]);

  const filtrelenmis = useMemo(() => {
    const q = aramaMetin.toLowerCase().trim();
    return stoklar.filter((s) => {
      const adEsles = !q ||
        s.name.toLowerCase().includes(q) ||
        (s.partNo ?? "").toLowerCase().includes(q);
      const markaEsles = !filtreMarka || s.brand === filtreMarka;
      const tedarikciEsles = !filtreTedarikci || s.supplier === filtreTedarikci;
      return adEsles && markaEsles && tedarikciEsles;
    });
  }, [stoklar, aramaMetin, filtreMarka, filtreTedarikci]);

  const temizle = () => {
    setAramaMetin("");
    setFiltreMarka("");
    setFiltreTedarikci("");
  };

  const filtreVar = aramaMetin || filtreMarka || filtreTedarikci;

  return (
    <div className="flex flex-col gap-3">
      {/* Arama ve filtreler */}
      <div className="flex flex-col gap-2 rounded-2xl bg-white p-3 shadow-sm">
        <input
          type="search"
          value={aramaMetin}
          onChange={(e) => setAramaMetin(e.target.value)}
          placeholder="Ürün adına göre ara..."
          className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-2.5 text-sm outline-none focus:border-zinc-400 focus:bg-white"
        />
        <div className="flex flex-wrap gap-2">
          <select
            value={filtreMarka}
            onChange={(e) => setFiltreMarka(e.target.value)}
            className="min-w-0 flex-1 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs outline-none"
          >
            <option value="">Tüm markalar</option>
            {markalar.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
          <select
            value={filtreTedarikci}
            onChange={(e) => setFiltreTedarikci(e.target.value)}
            className="min-w-0 flex-1 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs outline-none"
          >
            <option value="">Tüm tedarikçiler</option>
            {tedarikciler.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          {filtreVar && (
            <button
              onClick={temizle}
              className="rounded-lg border border-zinc-200 px-3 py-2 text-xs font-semibold text-zinc-500 hover:bg-zinc-50"
            >
              Temizle
            </button>
          )}
        </div>
        {filtreVar && (
          <p className="text-xs text-zinc-400">
            {filtrelenmis.length} / {stoklar.length} kalem gösteriliyor
          </p>
        )}
      </div>

      {/* Liste */}
      <div className="overflow-hidden rounded-2xl bg-white shadow-sm">
        {filtrelenmis.length === 0 ? (
          <p className="p-6 text-center text-sm text-zinc-500">
            {filtreVar ? "Filtreye uyan stok bulunamadı." : "Henüz stok yok."}
          </p>
        ) : (
          <div className="divide-y divide-zinc-100">
            {/* Başlık satırı */}
            <div className="hidden grid-cols-[1.6fr_0.8fr_0.8fr_0.8fr_0.6fr_1fr] gap-2 px-4 py-2 text-[10px] font-black uppercase tracking-widest text-zinc-400 sm:grid">
              <span>Ürün</span>
              <span>Marka</span>
              <span>Alım</span>
              <span>Satış</span>
              <span>Adet</span>
              <span>Güncelleme</span>
            </div>
            {filtrelenmis.map((stok) => (
              <Link
                key={stok.id}
                href={`/panel/stok/${stok.id}`}
                className="grid gap-2 px-4 py-3 text-xs transition-colors hover:bg-zinc-50 sm:grid-cols-[1.6fr_0.8fr_0.8fr_0.8fr_0.6fr_1fr]"
              >
                <div>
                  <p className="text-sm font-bold text-zinc-900">{stok.name}</p>
                  {stok.partNo && (
                    <p className="text-[11px] text-zinc-400">#{stok.partNo}</p>
                  )}
                  {stok.supplier && (
                    <p className="text-[11px] text-zinc-400">{stok.supplier}</p>
                  )}
                </div>
                <p className="text-zinc-500">{stok.brand || <span className="text-zinc-300">—</span>}</p>
                <p className="text-zinc-600">{para.format(stok.buyPrice)}</p>
                <p className="text-zinc-600">{para.format(stok.sellPrice)}</p>
                <p className={stok.quantity <= 2 ? "font-bold text-red-700" : "text-zinc-600"}>
                  {stok.quantity}
                </p>
                <p className="text-[11px] text-zinc-400">{stok.updatedAt}</p>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}