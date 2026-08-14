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

type Stok = {
  id: string;
  name: string;
  brand: string | null;
  partNo: string | null;
  supplierId: string | null;
  sellPrice: number;
  quantity: number;
};

type Tedarikci = { id: string; name: string };

const PARCA_TURLERI = [
  "Fren", "Süspansiyon", "Motor", "Şanzıman", "Elektrik",
  "Egzoz", "Soğutma", "Yağlama", "Karoser", "Klima",
  "Aydınlatma", "Lastik / Jant", "Filtre", "Diğer",
];

const INP = "rounded-lg border border-zinc-200 bg-zinc-50/60 px-3 py-2 text-sm outline-none focus:bg-white focus:border-zinc-400 w-full";

export default function ParcaEkleForm({
  aracId,
  stoklar,
  tedarikciler,
  mod = "tam",
  onBasari,
}: {
  aracId: string;
  stoklar: Stok[];
  tedarikciler: Tedarikci[];
  /** "basit": usta görünümü — marka/tür/tedarikçi ve fiyatlar gizli, arkaplanda tutulur */
  mod?: "tam" | "basit";
  onBasari?: () => void;
}) {
  const basit = mod === "basit";
  const action = parcaEkle.bind(null, aracId);
  const [state, formAction, beklemede] = useActionState(action, undefined);
  const formRef = useRef<HTMLFormElement>(null);

  // ── Seçili stok satırı ──────────────────────────────────────────────
  const [seciliStok, setSeciliStok] = useState<Stok | null>(null);

  // ── Parça adı autocomplete ──────────────────────────────────────────
  const [parcaAdi, setParcaAdi] = useState("");
  const [adOneriAcik, setAdOneriAcik] = useState(false);
  const parcaAdInputRef = useRef<HTMLInputElement>(null);

  // ── Parça no autocomplete ───────────────────────────────────────────
  const [parcaNo, setParcaNo] = useState("");
  const [noOneriAcik, setNoOneriAcik] = useState(false);
  const parcaNoInputRef = useRef<HTMLInputElement>(null);

  // ── Diğer alanlar (kontrollü) ───────────────────────────────────────
  const [marka, setMarka] = useState("");
  const [supplierId, setSupplierId] = useState("");
  const [parcaTuru, setParcaTuru] = useState("");
  const [adet, setAdet] = useState("");

  // ── Fotoğraf ────────────────────────────────────────────────────────
  const [fotoUrl, setFotoUrl] = useState("");
  const [fotoYukleniyor, setFotoYukleniyor] = useState(false);
  const fotoInputRef = useRef<HTMLInputElement>(null);

  // ── Stok seçilince alanları doldur ─────────────────────────────────
  function stokSec(stok: Stok) {
    setSeciliStok(stok);
    setParcaAdi("");
    setParcaNo(stok.partNo ?? "");
    setMarka(stok.brand ?? "");
    setSupplierId(stok.supplierId ?? "");
    setAdOneriAcik(false);
    setNoOneriAcik(false);
  }

  // ── Parça no seçilince alanları doldur ─────────────────────────────
  function noSecimYap(stok: Stok) {
    setSeciliStok(stok);
    setParcaNo(stok.partNo ?? "");
    setParcaAdi("");
    setMarka(stok.brand ?? "");
    setSupplierId(stok.supplierId ?? "");
    setNoOneriAcik(false);
    setAdOneriAcik(false);
  }

  // ── Temizle ─────────────────────────────────────────────────────────
  function temizle() {
    setSeciliStok(null);
    setParcaAdi("");
    setParcaNo("");
    setMarka("");
    setSupplierId("");
    setParcaTuru("");
    setAdet("");
    setFotoUrl("");
    if (fotoInputRef.current) fotoInputRef.current.value = "";
    setTimeout(() => parcaAdInputRef.current?.focus(), 50);
  }

  // ── Form submit sonrası sıfırla ─────────────────────────────────────
  useEffect(() => {
    if (!state?.hata && state !== undefined) {
      formRef.current?.reset();
      temizle();
      onBasari?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  // ── Parça adı öneri listesi ─────────────────────────────────────────
  const adOneriListesi = useMemo(() => {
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

  // ── Parça no öneri listesi ──────────────────────────────────────────
  const noOneriListesi = useMemo(() => {
    const q = parcaNo.toLowerCase().trim();
    if (!q || seciliStok) return [];
    return stoklar
      .filter(
        (s) =>
          s.partNo &&
          s.partNo.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [parcaNo, stoklar, seciliStok]);

  // ── Fotoğraf yükleme ────────────────────────────────────────────────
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

      {/* ── Parça adı + autocomplete ──────────────────────────────── */}
      <div className="flex flex-col gap-1">
        <label className="text-xs font-semibold text-zinc-600">Parça adı</label>
        <div className="relative">
          <input
            ref={parcaAdInputRef}
            name="name"
            type="text"
            autoComplete="off"
            value={seciliStok ? seciliStok.name : parcaAdi}
            onChange={(e) => {
              setSeciliStok(null);
              setParcaAdi(e.target.value);
              setParcaNo("");
              setMarka("");
              setSupplierId("");
              setAdOneriAcik(true);
            }}
            onFocus={() => !seciliStok && setAdOneriAcik(true)}
            onBlur={() => setTimeout(() => setAdOneriAcik(false), 150)}
            placeholder="Parça adı yazın veya stoktan seçin..."
            className={INP}
          />
          {seciliStok && (
            <button
              type="button"
              onClick={temizle}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700"
              tabIndex={-1}
            >
              ✕
            </button>
          )}
          {adOneriAcik && adOneriListesi.length > 0 && (
            <div className="absolute z-30 mt-1 w-full overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-xl">
              {adOneriListesi.map((stok) => (
                <button
                  key={stok.id}
                  type="button"
                  onMouseDown={() => stokSec(stok)}
                  className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm hover:bg-zinc-50"
                >
                  <div className="flex flex-col">
                    <span className="font-medium text-zinc-800">{stok.name}</span>
                    <span className="text-[11px] text-zinc-400">
                      {[stok.brand, stok.partNo ? `#${stok.partNo}` : null]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </div>
                  <span className="shrink-0 text-xs text-zinc-500">
                    {basit
                      ? `${stok.quantity} adet`
                      : `${Number(stok.sellPrice).toLocaleString("tr-TR")} TL · ${stok.quantity} adet`}
                  </span>
                </button>
              ))}
              <div className="border-t border-zinc-100 px-3 py-1.5 text-[11px] text-zinc-400">
                Seçmek için tıklayın veya elle yazmaya devam edin
              </div>
            </div>
          )}
        </div>

        {/* Stok seçildi bilgi bandı */}
        {seciliStok && (
          <div className="flex items-center justify-between rounded-lg border border-amber-100 bg-amber-50/70 px-3 py-2">
            <span className="text-xs font-semibold text-amber-900">
              {seciliStok.name}
              {!basit && seciliStok.brand && ` · ${seciliStok.brand}`}
              {seciliStok.partNo && ` · #${seciliStok.partNo}`}
              {!basit && ` · ${Number(seciliStok.sellPrice).toLocaleString("tr-TR")} TL`}
              {" · "}{seciliStok.quantity} adet stokta
            </span>
            {/* Stok seçiliyse her zaman düşülür — kullanıcıya checkbox gösterilmez */}
            <input type="hidden" name="stoktanDus" value="on" />
          </div>
        )}
        <input type="hidden" name="stockItemId" value={seciliStok?.id ?? ""} />
      </div>

      {/* ── Parça no + Adet ──────────────────────────────────────────── */}
      <div className="grid gap-2 sm:grid-cols-2">
        {/* Parça no — kendi autocomplete'i var */}
        <div className="flex flex-col gap-1">
          <label htmlFor="number" className="text-xs font-semibold text-zinc-600">
            Parça no <span className="font-normal text-zinc-400">(isteğe bağlı)</span>
          </label>
          <div className="relative">
            <input
              ref={parcaNoInputRef}
              id="number"
              name="number"
              type="text"
              autoComplete="off"
              value={parcaNo}
              onChange={(e) => {
                if (seciliStok) setSeciliStok(null);
                setParcaNo(e.target.value);
                setNoOneriAcik(true);
              }}
              onFocus={() => !seciliStok && setNoOneriAcik(true)}
              onBlur={() => setTimeout(() => setNoOneriAcik(false), 150)}
              placeholder="OEM / parça numarası"
              className={INP}
            />
            {noOneriAcik && noOneriListesi.length > 0 && (
              <div className="absolute z-30 mt-1 w-full overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-xl">
                {noOneriListesi.map((stok) => (
                  <button
                    key={stok.id}
                    type="button"
                    onMouseDown={() => noSecimYap(stok)}
                    className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm hover:bg-zinc-50"
                  >
                    <div className="flex flex-col">
                      <span className="font-medium text-zinc-800">{stok.name}</span>
                      <span className="text-[11px] text-zinc-400">
                        {[stok.brand, `#${stok.partNo}`].filter(Boolean).join(" · ")}
                      </span>
                    </div>
                    <span className="shrink-0 text-xs text-zinc-500">
                      {stok.quantity} adet
                    </span>
                  </button>
                ))}
                <div className="border-t border-zinc-100 px-3 py-1.5 text-[11px] text-zinc-400">
                  No ile eşleşen stoktan seçin
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Adet */}
        <div className="flex flex-col gap-1">
          <label htmlFor="quantity" className="text-xs font-semibold text-zinc-600">
            Adet <span className="font-normal text-zinc-400">(boşsa 1)</span>
          </label>
          <input
            id="quantity"
            name="quantity"
            type="number"
            min={1}
            max={9999}
            step={1}
            value={adet}
            onChange={(e) => setAdet(e.target.value)}
            placeholder="1"
            className={INP}
          />
        </div>
      </div>

      {basit ? (
        /* Usta modu: marka / tür / tedarikçi görünmez, arkaplanda taşınır */
        <>
          <input type="hidden" name="brand" value={marka} />
          <input type="hidden" name="partType" value={parcaTuru} />
          <input type="hidden" name="supplierId" value={supplierId} />
        </>
      ) : (
        <>
          {/* ── Marka ─────────────────────────────────────────────────── */}
          <div className="flex flex-col gap-1">
            <label htmlFor="brand" className="text-xs font-semibold text-zinc-600">
              Marka <span className="font-normal text-zinc-400">(isteğe bağlı)</span>
            </label>
            <input
              id="brand"
              name="brand"
              type="text"
              value={marka}
              onChange={(e) => setMarka(e.target.value)}
              placeholder="Bosch, NGK, vb."
              className={INP}
            />
          </div>

          {/* ── Parça türü + Tedarikçi ───────────────────────────────── */}
          <div className="grid gap-2 sm:grid-cols-2">
            <div className="flex flex-col gap-1">
              <label htmlFor="partType" className="text-xs font-semibold text-zinc-600">
                Parça türü <span className="font-normal text-zinc-400">(isteğe bağlı)</span>
              </label>
              <select
                id="partType"
                name="partType"
                value={parcaTuru}
                onChange={(e) => setParcaTuru(e.target.value)}
                className={INP}
              >
                <option value="">— Seçilmedi —</option>
                {PARCA_TURLERI.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            {/* Tedarikçi — kontrollü select */}
            <div className="flex flex-col gap-1">
              <label htmlFor="supplierId" className="text-xs font-semibold text-zinc-600">
                Tedarikçi <span className="font-normal text-zinc-400">(isteğe bağlı)</span>
              </label>
              <select
                id="supplierId"
                name="supplierId"
                value={supplierId}
                onChange={(e) => setSupplierId(e.target.value)}
                className={INP}
              >
                <option value="">— Seçilmedi —</option>
                {tedarikciler.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>
          </div>
        </>
      )}

      {/* ── Fotoğraf ─────────────────────────────────────────────────── */}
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