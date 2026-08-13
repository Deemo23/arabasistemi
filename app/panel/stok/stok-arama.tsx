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
  supplierId: string | null;
  buyPrice: number;
  sellPrice: number;
  quantity: number;
  updatedAt: string;
};

type Grup = {
  name: string;
  toplamAdet: number;
  dusukStok: boolean;
  satirlar: StokItem[];
};

function grupla(stoklar: StokItem[]): Grup[] {
  const map = new Map<string, StokItem[]>();
  for (const s of stoklar) {
    const liste = map.get(s.name) ?? [];
    liste.push(s);
    map.set(s.name, liste);
  }
  return Array.from(map.entries())
    .map(([name, satirlar]) => {
      const toplamAdet = satirlar.reduce((t, s) => t + s.quantity, 0);
      return {
        name,
        toplamAdet,
        dusukStok: toplamAdet <= 2,
        satirlar: satirlar.sort((a, b) => (a.supplier ?? "").localeCompare(b.supplier ?? "")),
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

export default function StokArama({
  stoklar,
  tedarikciler,
}: {
  stoklar: StokItem[];
  tedarikciler: { id: string; name: string }[];
}) {
  const [aramaMetin, setAramaMetin] = useState("");
  const [filtreMarka, setFiltreMarka] = useState("");
  const [filtreTedarikci, setFiltreTedarikci] = useState("");
  const [acikGruplar, setAcikGruplar] = useState<Set<string>>(new Set());

  const markalar = useMemo(() => {
    const set = new Set<string>();
    stoklar.forEach((s) => { if (s.brand) set.add(s.brand); });
    return Array.from(set).sort();
  }, [stoklar]);

  const filtrelenmis = useMemo(() => {
    const q = aramaMetin.toLowerCase().trim();
    return stoklar.filter((s) => {
      const adEsles = !q ||
        s.name.toLowerCase().includes(q) ||
        (s.partNo ?? "").toLowerCase().includes(q);
      const markaEsles = !filtreMarka || s.brand === filtreMarka;
      const tedarikciEsles = !filtreTedarikci || s.supplierId === filtreTedarikci;
      return adEsles && markaEsles && tedarikciEsles;
    });
  }, [stoklar, aramaMetin, filtreMarka, filtreTedarikci]);

  const gruplar = useMemo(() => grupla(filtrelenmis), [filtrelenmis]);

  const filtreVar = aramaMetin || filtreMarka || filtreTedarikci;

  const temizle = () => {
    setAramaMetin("");
    setFiltreMarka("");
    setFiltreTedarikci("");
  };

  function toggleGrup(name: string) {
    setAcikGruplar((prev) => {
      const yeni = new Set(prev);
      if (yeni.has(name)) yeni.delete(name);
      else yeni.add(name);
      return yeni;
    });
  }

  // Filtreleme varsa tüm grupları aç
  const grupAcikMi = (name: string) =>
    filtreVar ? true : acikGruplar.has(name);

  return (
    <div className="flex flex-col gap-3">
      {/* Arama ve filtreler */}
      <div className="flex flex-col gap-2 rounded-2xl bg-white p-3 shadow-sm">
        <input
          type="search"
          value={aramaMetin}
          onChange={(e) => setAramaMetin(e.target.value)}
          placeholder="Ürün adı veya parça no ile ara..."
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
              <option key={t.id} value={t.id}>{t.name}</option>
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
        <p className="text-xs text-zinc-400">
          {gruplar.length} ürün grubu · {filtrelenmis.length} stok satırı
        </p>
      </div>

      {/* Gruplandırılmış liste */}
      <div className="flex flex-col gap-2">
        {gruplar.length === 0 ? (
          <div className="rounded-2xl bg-white p-6 text-center text-sm text-zinc-400 shadow-sm">
            {filtreVar ? "Filtreye uyan stok bulunamadı." : "Henüz stok yok."}
          </div>
        ) : (
          gruplar.map((grup) => (
            <div key={grup.name} className="overflow-hidden rounded-2xl bg-white shadow-sm">
              {/* Grup başlığı */}
              <button
                onClick={() => toggleGrup(grup.name)}
                className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-zinc-50"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <span className="truncate text-sm font-black text-zinc-900">
                    {grup.name}
                  </span>
                  {grup.satirlar.length > 1 && (
                    <span className="shrink-0 rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-bold text-zinc-500">
                      {grup.satirlar.length} varyant
                    </span>
                  )}
                  {grup.dusukStok && (
                    <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                      Düşük stok
                    </span>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <span className="text-xs text-zinc-500">
                    Toplam: <span className="font-bold text-zinc-800">{grup.toplamAdet} adet</span>
                  </span>
                  <span className="text-zinc-400 text-xs">
                    {grupAcikMi(grup.name) ? "▲" : "▼"}
                  </span>
                </div>
              </button>

              {/* Alt dallar */}
              {grupAcikMi(grup.name) && (
                <div className="divide-y divide-zinc-100 border-t border-zinc-100">
                  {grup.satirlar.map((stok, i) => (
                    <Link
                      key={stok.id}
                      href={`/panel/stok/${stok.id}`}
                      className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 text-xs hover:bg-zinc-50"
                    >
                      {/* Sol: tedarikçi + parça no + marka */}
                      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-zinc-700">
                            {stok.supplier ?? (
                              <span className="text-zinc-400">Tedarikçisiz</span>
                            )}
                          </span>
                          {stok.brand && (
                            <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] font-medium text-zinc-600">
                              {stok.brand}
                            </span>
                          )}
                          {stok.partNo && (
                            <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-medium text-blue-700">
                              #{stok.partNo}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-zinc-400">
                          Alış: {para.format(stok.buyPrice)} · Satış: {para.format(stok.sellPrice)}
                        </p>
                      </div>

                      {/* Sağ: adet + güncelleme */}
                      <div className="flex flex-col items-end gap-0.5">
                        <span
                          className={`text-sm font-bold ${
                            stok.quantity <= 2 ? "text-red-700" : "text-zinc-800"
                          }`}
                        >
                          {stok.quantity} adet
                        </span>
                        <span className="text-[11px] text-zinc-400">{stok.updatedAt}</span>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}