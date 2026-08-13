"use client";

import {
  useActionState,
  useState,
  useRef,
  useMemo,
  useEffect,
} from "react";
import { parcaEkle } from "@/app/actions/araclar";
import { guvenliParcaFotoUrl } from "@/lib/parca-yukleme";

type Stok = { id: string; name: string; brand: string | null; sellPrice: number; quantity: number };
type Tedarikci = { id: string; name: string };

const PARCA_TURLERI = [
  "Fren", "Süspansiyon", "Motor", "Şanzıman", "Elektrik",
  "Egzoz", "Soğutma", "Yağlama", "Karoser", "Klima",
  "Aydınlatma", "Lastik / Jant", "Filtre", "Diğer",
];

export default function ParcaEkleForm({
  aracId,
  stoklar,
  tedarikciler,
}: {
  aracId: string;
  stoklar: Stok[];
  tedarikciler: Tedarikci[];
}) {
  const action = parcaEkle.bind(null, aracId);
  const [state, formAction, beklemede] = useActionState(action, undefined);
  const formRef = useRef<HTMLFormElement>(null);

  // Parça adı autocomplete
  const [parcaAdi, setParcaAdi] = useState("");
  const [acikOneri, setAcikOneri] = useState(false);
  const [seciliStok, setSeciliStok] = useState<Stok | null>(null);
  const parcaInputRef = useRef<HTMLInputElement>(null);

  // Fotoğraf
  const [fotoUrl, setFotoUrl] = useState("");
  const [fotoYukleniyor, setFotoYukleniyor] = useState(false);
  const fotoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!state?.hata && state !== undefined) {
      formRef.current?.reset();
      setParcaAdi("");
      setSeciliStok(null);
      setFotoUrl("");
    }
  }, [state]);

  const oneriListesi = useMemo(() => {
    const q = parcaAdi.toLowerCase().trim();
    if (!q || seciliStok) return [];
    return stoklar
      .filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          (s.brand ?? "").toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [parcaAdi, stoklar, seciliStok]);

  async function fotoSec(file: File) {
    setFotoYukleniyor(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      setFotoUrl(guvenliParcaFotoUrl(data.url) ?? "");
    } catch {
      setFotoUrl("");
    } finally {
      setFotoYukleniyor(false);
    }
  }

  const onizlemeUrl = guvenliParcaFotoUrl(fotoUrl);

  return (
    <form ref={formRef} action={formAction} className="flex flex-col gap-3">
      {/* Parça adı + autocomplete */}
      <div className="flex flex-col gap-1">
        <label className="text-xs font-semibold text-zinc-600">Parça adı</label>
        <div className="relative">
          <input
            ref={parcaInputRef}
            name="name"
            type="text"
            autoComplete="off"
            value={seciliStok ? seciliStok.name : parcaAdi}
            onChange={(e) => {
              setSeciliStok(null);
              setParcaAdi(e.target.value);
              setAcikOneri(true);
            }}
            onFocus={() => setAcikOneri(true)}
            onBlur={() => setTimeout(() => setAcikOneri(false), 150)}
            placeholder="Parça adı yazın veya stoktan seçin..."
            className="w-full rounded-lg border border-zinc-200 bg-zinc-50/60 px-3 py-2 text-sm outline-none focus:bg-white"
          />
          {seciliStok && (
            <button
              type="button"
              onClick={() => {
                setSeciliStok(null);
                setParcaAdi("");
                setTimeout(() => parcaInputRef.current?.focus(), 50);
              }}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700"
              tabIndex={-1}
            >
              ✕
            </button>
          )}
          {acikOneri && oneriListesi.length > 0 && (
            <div className="absolute z-30 mt-1 w-full overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-xl">
              {oneriListesi.map((stok) => (
                <button
                  key={stok.id}
                  type="button"
                  onMouseDown={() => {
                    setSeciliStok(stok);
                    setParcaAdi("");
                    setAcikOneri(false);
                  }}
                  className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm hover:bg-zinc-50"
                >
                  <div>
                    <span className="font-medium text-zinc-800">{stok.name}</span>
                    {stok.brand && (
                      <span className="ml-2 text-xs text-zinc-400">{stok.brand}</span>
                    )}
                  </div>
                  <span className="shrink-0 text-xs text-zinc-500">
                    {Number(stok.sellPrice).toLocaleString("tr-TR")} TL · {stok.quantity} adet
                  </span>
                </button>
              ))}
              <div className="border-t border-zinc-100 px-3 py-1.5 text-[11px] text-zinc-400">
                Seçmek için tıklayın veya elle yazmaya devam edin
              </div>
            </div>
          )}
        </div>

        {seciliStok && (
          <div className="flex items-center justify-between rounded-lg border border-amber-100 bg-amber-50/70 px-3 py-2">
            <span className="text-xs font-semibold text-amber-900">
              {seciliStok.name}
              {seciliStok.brand && ` · ${seciliStok.brand}`}
              {" · "}{Number(seciliStok.sellPrice).toLocaleString("tr-TR")} TL · {seciliStok.quantity} adet
            </span>
            <label className="flex items-center gap-1.5 text-xs font-semibold text-amber-900">
              <input
                type="checkbox"
                name="stoktanDus"
                defaultChecked
                className="h-3.5 w-3.5 rounded border-amber-300"
              />
              Stoktan düş
            </label>
          </div>
        )}
        <input type="hidden" name="stockItemId" value={seciliStok?.id ?? ""} />
      </div>

      {/* İkili grid: Parça no + Marka */}
      <div className="grid gap-2 sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <label htmlFor="number" className="text-xs font-semibold text-zinc-600">
            Parça no <span className="font-normal text-zinc-400">(isteğe bağlı)</span>
          </label>
          <input
            id="number"
            name="number"
            type="text"
            placeholder="OEM / parça numarası"
            className="rounded-lg border border-zinc-200 bg-zinc-50/60 px-3 py-2 text-sm outline-none focus:bg-white"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="brand" className="text-xs font-semibold text-zinc-600">
            Marka <span className="font-normal text-zinc-400">(isteğe bağlı)</span>
          </label>
          <input
            id="brand"
            name="brand"
            type="text"
            placeholder="Bosch, NGK, vb."
            defaultValue={seciliStok?.brand ?? ""}
            className="rounded-lg border border-zinc-200 bg-zinc-50/60 px-3 py-2 text-sm outline-none focus:bg-white"
          />
        </div>
      </div>

      {/* İkili grid: Parça türü + Tedarikçi */}
      <div className="grid gap-2 sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <label htmlFor="partType" className="text-xs font-semibold text-zinc-600">
            Parça türü <span className="font-normal text-zinc-400">(isteğe bağlı)</span>
          </label>
          <select
            id="partType"
            name="partType"
            className="rounded-lg border border-zinc-200 bg-zinc-50/60 px-3 py-2 text-sm outline-none focus:bg-white"
          >
            <option value="">— Seçilmedi —</option>
            {PARCA_TURLERI.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="supplierId" className="text-xs font-semibold text-zinc-600">
            Tedarikçi <span className="font-normal text-zinc-400">(isteğe bağlı)</span>
          </label>
          <select
            id="supplierId"
            name="supplierId"
            className="rounded-lg border border-zinc-200 bg-zinc-50/60 px-3 py-2 text-sm outline-none focus:bg-white"
          >
            <option value="">— Seçilmedi —</option>
            {tedarikciler.map((t) => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Fotoğraf */}
      <div className="flex flex-col gap-1">
        <label className="text-xs font-semibold text-zinc-600">
          Fotoğraf <span className="font-normal text-zinc-400">(isteğe bağlı)</span>
        </label>
        <input type="hidden" name="photoUrl" value={onizlemeUrl ?? ""} />
        {onizlemeUrl ? (
          <div className="flex items-center gap-3">
            <img
              src={onizlemeUrl}
              alt="Parça fotoğrafı"
              className="h-16 w-16 rounded-lg border border-zinc-200 object-cover"
            />
            <button
              type="button"
              onClick={() => {
                setFotoUrl("");
                if (fotoInputRef.current) fotoInputRef.current.value = "";
              }}
              className="text-xs text-red-600 hover:underline"
            >
              Kaldır
            </button>
          </div>
        ) : (
          <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-zinc-300 px-3 py-3 text-xs text-zinc-500 hover:border-zinc-400 hover:bg-zinc-50">
            {fotoYukleniyor ? (
              <span>Yükleniyor...</span>
            ) : (
              <>
                <span className="text-base">📷</span>
                <span>Fotoğraf seç (maks. 5 MB)</span>
              </>
            )}
            <input
              ref={fotoInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) fotoSec(file);
              }}
            />
          </label>
        )}
      </div>

      {state?.hata && (
        <p className="text-xs font-semibold text-red-700">{state.hata}</p>
      )}

      <button
        type="submit"
        disabled={beklemede || fotoYukleniyor}
        className="rounded-lg bg-zinc-800 px-3 py-2 text-sm font-semibold text-white disabled:opacity-60"
      >
        {beklemede ? "Ekleniyor..." : fotoYukleniyor ? "Fotoğraf yükleniyor..." : "Parça Ekle"}
      </button>
    </form>
  );
}