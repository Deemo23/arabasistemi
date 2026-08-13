"use client";

import { useState, useMemo } from "react";
import Link from "next/link";

const para = new Intl.NumberFormat("tr-TR", {
  style: "currency",
  currency: "TRY",
  maximumFractionDigits: 0,
});

type Parca = {
  id: string;
  name: string;
  buyPrice: number;
  sellPrice: number;
  createdAt: string;
  stockItemId: string | null;
  vehicleId: string;
  vehiclePlate: string;
  vehicleCustomer: string;
  vehicleStatus: string;
};

type Arac = {
  id: string;
  plate: string;
  customerName: string;
  brand: string;
  model: string;
  price: number;
  labor: number;
  status: string;
  createdAt: string;
  updatedAt: string;
  ustAdi: string;
};

type Tedarikci = { id: string; name: string };

function donemFiltrele<T extends { createdAt?: string; updatedAt?: string }>(
  liste: T[],
  baslangic: Date | null,
  bitis: Date | null,
  tarihAlani: "createdAt" | "updatedAt" = "createdAt"
): T[] {
  if (!baslangic && !bitis) return liste;
  return liste.filter((item) => {
    const tarihStr = item[tarihAlani] as string | undefined;
    if (!tarihStr) return true;
    const t = new Date(tarihStr);
    if (baslangic && t < baslangic) return false;
    if (bitis && t > bitis) return false;
    return true;
  });
}

function tarihYaz(iso: string) {
  const d = new Date(iso);
  return `${d.getDate().toString().padStart(2, "0")}.${(d.getMonth() + 1).toString().padStart(2, "0")}.${d.getFullYear()} ${d.getHours().toString().padStart(2, "0")}:${d.getMinutes().toString().padStart(2, "0")}`;
}

function KPIKart({
  baslik,
  deger,
  alt,
  renk,
}: {
  baslik: string;
  deger: string;
  alt?: string;
  renk?: string;
}) {
  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm">
      <p className="text-[10px] font-black uppercase tracking-widest text-zinc-400">{baslik}</p>
      <p className={`mt-1 text-2xl font-black ${renk ?? "text-zinc-900"}`}>{deger}</p>
      {alt && <p className="mt-0.5 text-xs text-zinc-500">{alt}</p>}
    </div>
  );
}

export default function CiroDashboard({
  parcalar,
  araclar,
  tedarikciler,
}: {
  parcalar: Parca[];
  araclar: Arac[];
  tedarikciler: Tedarikci[];
}) {
  const bugun = new Date();
  const buAyBaslangic = new Date(bugun.getFullYear(), bugun.getMonth(), 1)
    .toISOString()
    .slice(0, 10);

  const [donemBaslangic, setDonemBaslangic] = useState(buAyBaslangic);
  const [donemBitis, setDonemBitis] = useState("");
  const [aktifSekme, setAktifSekme] = useState<"ozet" | "gelirler" | "araclar">("ozet");

  const bas = donemBaslangic ? new Date(donemBaslangic) : null;
  const bit = donemBitis ? new Date(donemBitis + "T23:59:59") : null;

  const filtreliParcalar = useMemo(
    () => donemFiltrele(parcalar, bas, bit, "createdAt"),
    [parcalar, bas, bit]
  );

  const filtreliAraclar = useMemo(
    () => donemFiltrele(araclar, bas, bit, "updatedAt"),
    [araclar, bas, bit]
  );

  const parcaSatisGeliri = useMemo(
    () => filtreliParcalar.reduce((t, p) => t + p.sellPrice, 0),
    [filtreliParcalar]
  );

  const parcaMaliyeti = useMemo(
    () => filtreliParcalar.reduce((t, p) => t + p.buyPrice, 0),
    [filtreliParcalar]
  );

  const aracGeliri = useMemo(
    () => filtreliAraclar.reduce((t, v) => t + v.price + v.labor, 0),
    [filtreliAraclar]
  );

  const toplamGelir = parcaSatisGeliri + aracGeliri;
  const parcaKari = parcaSatisGeliri - parcaMaliyeti;

  const donemTemizle = () => {
    setDonemBaslangic("");
    setDonemBitis("");
  };

  const hizliDonem = (ay: number) => {
    const simdi = new Date();
    const b = new Date(simdi.getFullYear(), simdi.getMonth() - ay, 1);
    setDonemBaslangic(b.toISOString().slice(0, 10));
    setDonemBitis(simdi.toISOString().slice(0, 10));
  };

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-4">
      <div>
        <p className="text-xs font-bold text-[var(--theme-muted)]">Finans</p>
        <h1 className="text-xl font-black text-zinc-900">Cari Ekstre</h1>
        <p className="mt-1 text-xs text-zinc-500">
          Araç gelirleri ve parça satışlarının özeti
        </p>
      </div>

      {/* Filtreler */}
      <div className="flex flex-wrap items-end gap-3 rounded-2xl bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-1">
          <label className="text-xs font-semibold text-zinc-700">Başlangıç tarihi</label>
          <input
            type="date"
            value={donemBaslangic}
            onChange={(e) => setDonemBaslangic(e.target.value)}
            className="rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs font-semibold text-zinc-700">Bitiş tarihi</label>
          <input
            type="date"
            value={donemBitis}
            onChange={(e) => setDonemBitis(e.target.value)}
            className="rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {[
            { label: "Bu ay", fn: () => hizliDonem(0) },
            { label: "3 ay", fn: () => hizliDonem(3) },
            { label: "6 ay", fn: () => hizliDonem(6) },
            { label: "1 yıl", fn: () => hizliDonem(12) },
          ].map((b) => (
            <button
              key={b.label}
              onClick={b.fn}
              className="rounded-lg border border-zinc-200 px-3 py-2 text-xs font-semibold text-zinc-600 hover:bg-zinc-50"
            >
              {b.label}
            </button>
          ))}
          <button
            onClick={donemTemizle}
            className="rounded-lg border border-zinc-200 px-3 py-2 text-xs font-semibold text-zinc-400 hover:bg-zinc-50"
          >
            Tümünü göster
          </button>
        </div>
      </div>

      {/* KPI Kartlar */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KPIKart
          baslik="Toplam Gelir"
          deger={para.format(toplamGelir)}
          alt={`${filtreliAraclar.length} araç · ${filtreliParcalar.length} parça`}
          renk="text-emerald-700"
        />
        <KPIKart
          baslik="Araç Gelirleri"
          deger={para.format(aracGeliri)}
          alt="Fiyat + işçilik toplamı"
        />
        <KPIKart
          baslik="Parça Satış Geliri"
          deger={para.format(parcaSatisGeliri)}
          alt={`Alış maliyeti: ${para.format(parcaMaliyeti)}`}
        />
        <KPIKart
          baslik="Parça Kârı"
          deger={para.format(parcaKari)}
          alt="Satış − alış farkı"
          renk={parcaKari >= 0 ? "text-emerald-700" : "text-red-700"}
        />
      </div>

      {/* Sekmeler */}
      <div className="flex gap-1 rounded-xl bg-zinc-100 p-1">
        {(["ozet", "gelirler", "araclar"] as const).map((sekme) => (
          <button
            key={sekme}
            onClick={() => setAktifSekme(sekme)}
            className={`flex-1 rounded-lg py-2 text-xs font-bold transition-colors ${
              aktifSekme === sekme
                ? "bg-white shadow-sm text-zinc-900"
                : "text-zinc-500 hover:text-zinc-700"
            }`}
          >
            {sekme === "ozet" && "Özet"}
            {sekme === "gelirler" && `Parça Gelirleri (${filtreliParcalar.length})`}
            {sekme === "araclar" && `Araç Gelirleri (${filtreliAraclar.length})`}
          </button>
        ))}
      </div>

      {/* Özet */}
      {aktifSekme === "ozet" && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="overflow-hidden rounded-2xl bg-white shadow-sm">
            <div className="border-b border-zinc-100 px-4 py-3">
              <h2 className="text-sm font-bold text-zinc-900">En yüksek araç gelirleri</h2>
            </div>
            {filtreliAraclar.length === 0 ? (
              <p className="p-4 text-center text-xs text-zinc-400">Dönemde araç geliri yok.</p>
            ) : (
              <div className="divide-y divide-zinc-100">
                {[...filtreliAraclar]
                  .sort((a, b) => b.price + b.labor - (a.price + a.labor))
                  .slice(0, 8)
                  .map((v) => (
                    <Link
                      key={v.id}
                      href={`/panel/araclar/${v.id}`}
                      className="flex items-center justify-between gap-2 px-4 py-2.5 text-xs hover:bg-zinc-50"
                    >
                      <div>
                        <p className="font-semibold text-zinc-800">{v.plate}</p>
                        <p className="text-zinc-400">
                          {v.customerName} · {v.brand} {v.model}
                        </p>
                      </div>
                      <p className="shrink-0 font-bold text-emerald-700">
                        {para.format(v.price + v.labor)}
                      </p>
                    </Link>
                  ))}
              </div>
            )}
          </div>

          <div className="overflow-hidden rounded-2xl bg-white shadow-sm">
            <div className="border-b border-zinc-100 px-4 py-3">
              <h2 className="text-sm font-bold text-zinc-900">En yüksek parça satışları</h2>
            </div>
            {filtreliParcalar.length === 0 ? (
              <p className="p-4 text-center text-xs text-zinc-400">Dönemde parça satışı yok.</p>
            ) : (
              <div className="divide-y divide-zinc-100">
                {[...filtreliParcalar]
                  .sort((a, b) => b.sellPrice - a.sellPrice)
                  .slice(0, 8)
                  .map((p) => (
                    <Link
                      key={p.id}
                      href={`/panel/araclar/${p.vehicleId}`}
                      className="flex items-center justify-between gap-2 px-4 py-2.5 text-xs hover:bg-zinc-50"
                    >
                      <div>
                        <p className="font-semibold text-zinc-800">{p.name}</p>
                        <p className="text-zinc-400">
                          {p.vehiclePlate} · {p.vehicleCustomer}
                        </p>
                      </div>
                      <p className="shrink-0 font-bold text-emerald-700">
                        {para.format(p.sellPrice)}
                      </p>
                    </Link>
                  ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Parça gelirleri */}
      {aktifSekme === "gelirler" && (
        <div className="overflow-hidden rounded-2xl bg-white shadow-sm">
          <div className="border-b border-zinc-100 px-4 py-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-zinc-900">Parça Satışları</h2>
              <span className="text-xs font-bold text-emerald-700">
                Toplam: {para.format(parcaSatisGeliri)}
              </span>
            </div>
          </div>
          {filtreliParcalar.length === 0 ? (
            <p className="p-6 text-center text-sm text-zinc-400">
              Seçilen dönemde parça satışı yok.
            </p>
          ) : (
            <div className="divide-y divide-zinc-100">
              {filtreliParcalar.map((p) => (
                <div
                  key={p.id}
                  className="grid gap-1 px-4 py-3 text-xs sm:grid-cols-[1.5fr_0.8fr_0.8fr_0.8fr_1fr]"
                >
                  <div>
                    <p className="font-semibold text-zinc-800">{p.name}</p>
                    <Link
                      href={`/panel/araclar/${p.vehicleId}`}
                      className="text-zinc-400 hover:underline"
                    >
                      {p.vehiclePlate} · {p.vehicleCustomer}
                    </Link>
                  </div>
                  <p className="text-zinc-500">Alış: {para.format(p.buyPrice)}</p>
                  <p className="font-semibold text-emerald-700">
                    Satış: {para.format(p.sellPrice)}
                  </p>
                  <p
                    className={
                      p.sellPrice - p.buyPrice >= 0
                        ? "font-bold text-emerald-700"
                        : "font-bold text-red-700"
                    }
                  >
                    Kâr: {para.format(p.sellPrice - p.buyPrice)}
                  </p>
                  <p className="text-zinc-400">{tarihYaz(p.createdAt)}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Araç gelirleri */}
      {aktifSekme === "araclar" && (
        <div className="overflow-hidden rounded-2xl bg-white shadow-sm">
          <div className="border-b border-zinc-100 px-4 py-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-zinc-900">Araç Gelirleri</h2>
              <span className="text-xs font-bold text-emerald-700">
                Toplam: {para.format(aracGeliri)}
              </span>
            </div>
          </div>
          {filtreliAraclar.length === 0 ? (
            <p className="p-6 text-center text-sm text-zinc-400">
              Seçilen dönemde araç geliri yok.
            </p>
          ) : (
            <div className="divide-y divide-zinc-100">
              {filtreliAraclar.map((v) => (
                <Link
                  key={v.id}
                  href={`/panel/araclar/${v.id}`}
                  className="grid gap-1 px-4 py-3 text-xs hover:bg-zinc-50 sm:grid-cols-[1.5fr_0.8fr_0.8fr_0.8fr_1fr]"
                >
                  <div>
                    <p className="font-semibold text-zinc-800">{v.plate}</p>
                    <p className="text-zinc-400">
                      {v.customerName} · {v.brand} {v.model}
                    </p>
                    <p className="text-zinc-400">Usta: {v.ustAdi}</p>
                  </div>
                  <p className="text-zinc-600">Fiyat: {para.format(v.price)}</p>
                  <p className="text-zinc-600">İşçilik: {para.format(v.labor)}</p>
                  <p className="font-bold text-emerald-700">
                    {para.format(v.price + v.labor)}
                  </p>
                  <p className="text-zinc-400">{tarihYaz(v.updatedAt)}</p>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}