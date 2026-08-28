"use client";

import { useActionState, useEffect, useRef, useState, useMemo } from "react";
import { stokAlimiKaydet } from "@/app/actions/stok";

type MevcutStok = { id: string; name: string; brand: string | null; partNo: string | null; quantity: number };
type Tedarikci = { id: string; name: string; phone: string | null };

const INP = "rounded-xl px-3 py-2.5 text-sm outline-none w-full";
const INP_S: React.CSSProperties = { border: "1px solid var(--theme-border)", background: "var(--theme-surface-soft)", color: "var(--theme-text)" };
const LBL_ZORUNLU: React.CSSProperties = { color: "var(--theme-text)" };
const LBL_OPSIYONEL: React.CSSProperties = { color: "var(--theme-muted)", fontWeight: 500 };
const GRUP_BASLIK = "mb-2 text-[9px] font-black uppercase tracking-widest";
const GRUP_AYRAC: React.CSSProperties = { borderTop: "1px solid var(--theme-border)" };

function Alan({
  name, label, type = "text", required, defaultValue, opsiyonel,
}: {
  name: string; label: string; type?: string; required?: boolean; defaultValue?: string; opsiyonel?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={name} className="text-xs font-semibold" style={opsiyonel ? LBL_OPSIYONEL : LBL_ZORUNLU}>
        {label}{opsiyonel && <span className="ml-1 font-normal text-[10px]" style={{ color: "var(--theme-muted)" }}>(isteğe bağlı)</span>}
      </label>
      <input
        id={name} name={name} type={type} required={required}
        min={type === "number" ? 0 : undefined}
        step={type === "number" ? "0.01" : undefined}
        defaultValue={defaultValue}
        className={`${INP}${type !== "number" && type !== "datetime-local" ? " uppercase-input" : ""}`}
        style={INP_S}
      />
    </div>
  );
}

export default function StokAlimForm({
  mevcutStoklar, tedarikciler,
}: {
  mevcutStoklar: MevcutStok[]; tedarikciler: Tedarikci[];
}) {
  const [state, formAction, beklemede] = useActionState(stokAlimiKaydet, undefined);
  const formRef = useRef<HTMLFormElement>(null);
  const [stokArama, setStokArama] = useState("");
  const [stokAramaAcik, setStokAramaAcik] = useState(false);
  const [seciliStok, setSeciliStok] = useState<MevcutStok | null>(null);
  const stokInputRef = useRef<HTMLInputElement>(null);
  const [buyPrice, setBuyPrice] = useState("");
  const [sellPrice, setSellPrice] = useState("");
  const [fiyatHata, setFiyatHata] = useState("");
  const [tedarikciArama, setTedarikciArama] = useState("");
  const [seciliTedarikciId, setSeciliTedarikciId] = useState("");
  const [tedarikciAramaAcik, setTedarikciAramaAcik] = useState(false);
  const tedarikciInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (state?.basarili) {
      formRef.current?.reset();
      setSeciliStok(null);
      setStokArama("");
      setBuyPrice("");
      setSellPrice("");
      setFiyatHata("");
      setTedarikciArama("");
      setSeciliTedarikciId("");
    }
  }, [state]);

  const simdi = new Date();
  const yerel = `${simdi.getFullYear()}-${String(simdi.getMonth() + 1).padStart(2, "0")}-${String(simdi.getDate()).padStart(2, "0")}T${String(simdi.getHours()).padStart(2, "0")}:${String(simdi.getMinutes()).padStart(2, "0")}`;

  const filtrelenmisTedarikcilar = useMemo(() => {
    const q = tedarikciArama.toLowerCase().trim();
    if (q.length < 2) return [];
    return tedarikciler.filter((t) =>
      t.name.toLowerCase().includes(q) ||
      (t.phone ?? "").includes(q)
    ).slice(0, 8);
  }, [tedarikciArama, tedarikciler]);

  const filtrelenmisStoklar = useMemo(() => {
    const q = stokArama.toLowerCase().trim();
    if (!q) return mevcutStoklar.slice(0, 8);
    return mevcutStoklar.filter((s) =>
      s.name.toLowerCase().includes(q) ||
      (s.brand ?? "").toLowerCase().includes(q) ||
      (s.partNo ?? "").toLowerCase().includes(q)
    ).slice(0, 8);
  }, [stokArama, mevcutStoklar]);

  return (
    <form ref={formRef} action={formAction} className="flex flex-col gap-0">

      {/* ── Mevcut stoka ekle — ayrı araç alanı ── */}
      <div
        className="rounded-2xl p-4 mb-5"
        style={{ background: "var(--theme-surface-soft)", border: "1px dashed var(--theme-border)" }}
      >
        <p className={`${GRUP_BASLIK} mb-2`} style={{ color: "var(--theme-muted)" }}>Mevcut Stoğa Ekle</p>
        <div className="flex flex-col gap-1">
          <label className="text-xs" style={LBL_OPSIYONEL}>
            Mevcut stok kaydına bağla <span className="ml-1 text-[10px]">(isteğe bağlı)</span>
          </label>
          <div className="relative">
            <input
              ref={stokInputRef}
              type="text"
              value={seciliStok ? `${seciliStok.name}${seciliStok.brand ? ` · ${seciliStok.brand}` : ""}` : stokArama}
              onChange={(e) => { setSeciliStok(null); setStokArama(e.target.value); setStokAramaAcik(true); }}
              onFocus={() => setStokAramaAcik(true)}
              onBlur={() => setTimeout(() => setStokAramaAcik(false), 150)}
              placeholder="Ürün adı veya marka ile ara..."
              className={INP}
              style={INP_S}
            />
            {seciliStok && (
              <button
                type="button"
                onClick={() => { setSeciliStok(null); setStokArama(""); stokInputRef.current?.focus(); }}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-sm hover:opacity-70"
                style={{ color: "var(--theme-muted)" }}
              >✕</button>
            )}
            {stokAramaAcik && !seciliStok && filtrelenmisStoklar.length > 0 && (
              <div className="absolute z-20 mt-1 w-full overflow-hidden rounded-xl shadow-lg" style={{ border: "1px solid var(--theme-border)", background: "var(--theme-surface)" }}>
                {filtrelenmisStoklar.map((stok) => (
                  <button
                    key={stok.id} type="button"
                    onMouseDown={() => { setSeciliStok(stok); setStokArama(""); setStokAramaAcik(false); }}
                    className="flex w-full items-center justify-between px-3 py-2 text-left text-sm transition hover:opacity-80"
                    style={{ borderBottom: "1px solid var(--theme-border)" }}
                  >
                    <div>
                      <span className="font-medium" style={{ color: "var(--theme-text)" }}>{stok.name}</span>
                      {stok.brand && <span className="ml-2 text-xs" style={{ color: "var(--theme-muted)" }}>{stok.brand}</span>}
                      {stok.partNo && <span className="ml-2 text-xs font-mono" style={{ color: "var(--theme-muted)" }}>#{stok.partNo}</span>}
                    </div>
                    <span className="text-xs" style={{ color: "var(--theme-muted)" }}>{stok.quantity} adet</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <input type="hidden" name="existingStockId" value={seciliStok?.id ?? ""} />
          {seciliStok && (
            <p className="text-xs" style={{ color: "var(--theme-muted)" }}>
              Seçildi: <span className="font-semibold" style={{ color: "var(--theme-text)" }}>{seciliStok.name}</span>
              {seciliStok.brand && <span> · {seciliStok.brand}</span>}
              {" "}· mevcut {seciliStok.quantity} adet
            </p>
          )}
        </div>
      </div>

      {/* ── GRUP A: Ürün Bilgileri ── */}
      <div className="pb-5">
        <p className={GRUP_BASLIK} style={{ color: "var(--theme-muted)" }}>Ürün Bilgileri</p>
        <div className="grid gap-3 sm:grid-cols-3">
          <Alan name="name" label="Ürün adı" required defaultValue={seciliStok?.name} />
          <Alan name="brand" label="Marka" defaultValue={seciliStok?.brand ?? undefined} />
          <Alan name="partNo" label="Parça no" defaultValue={seciliStok?.partNo ?? undefined} opsiyonel />
        </div>
      </div>

      {/* ── GRUP B: Fiyatlandırma ── */}
      <div className="py-5" style={GRUP_AYRAC}>
        <p className={GRUP_BASLIK} style={{ color: "var(--theme-muted)" }}>Fiyatlandırma</p>
        <div className="grid gap-3 sm:grid-cols-3">
          {/* Alım fiyatı — kontrollü */}
          <div className="flex flex-col gap-1">
            <label htmlFor="buyPrice" className="text-xs font-semibold" style={{ color: "var(--theme-text)" }}>
              Alım fiyatı
            </label>
            <input
              id="buyPrice" name="buyPrice" type="number" required
              min={0} step="0.01"
              value={buyPrice}
              onChange={(e) => {
                setBuyPrice(e.target.value);
                const a = parseFloat(e.target.value);
                const s = parseFloat(sellPrice);
                if (!isNaN(a) && !isNaN(s) && s < a) {
                  setFiyatHata("Satış fiyatı alış fiyatından küçük olamaz.");
                } else {
                  setFiyatHata("");
                }
              }}
              className={INP}
              style={INP_S}
            />
          </div>
          {/* Satış fiyatı — kontrollü */}
          <div className="flex flex-col gap-1">
            <label htmlFor="sellPrice" className="text-xs font-semibold" style={{ color: "var(--theme-text)" }}>
              Satış fiyatı
            </label>
            <input
              id="sellPrice" name="sellPrice" type="number" required
              min={0} step="0.01"
              value={sellPrice}
              onChange={(e) => {
                setSellPrice(e.target.value);
                const s = parseFloat(e.target.value);
                const a = parseFloat(buyPrice);
                if (!isNaN(s) && !isNaN(a) && s < a) {
                  setFiyatHata("Satış fiyatı alış fiyatından küçük olamaz.");
                } else {
                  setFiyatHata("");
                }
              }}
              className={INP}
              style={INP_S}
            />
          </div>
          <Alan name="quantity" label="Alınan adet" type="number" required />
        </div>
        {fiyatHata && (
          <p className="mt-2 text-xs font-semibold" style={{ color: "#ef4444" }}>{fiyatHata}</p>
        )}
      </div>

      {/* ── GRUP C: Alım Detayları ── */}
      <div className="py-5" style={GRUP_AYRAC}>
        <p className={GRUP_BASLIK} style={{ color: "var(--theme-muted)" }}>Alım Detayları</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <Alan name="purchasedAt" label="Alım tarihi / saati" type="datetime-local" defaultValue={yerel} />
          <Alan name="invoiceNo" label="Fatura / fiş no" opsiyonel />
        </div>
        {/* Tedarikçi — autocomplete */}
        <div className="mt-3 flex flex-col gap-1">
          <label className="text-xs" style={LBL_OPSIYONEL}>
            Tedarikçi <span className="ml-1 text-[10px]">(isteğe bağlı — borç takibi için seçin)</span>
          </label>
          <div className="relative">
            <input
              ref={tedarikciInputRef}
              type="text"
              autoComplete="off"
              value={seciliTedarikciId ? (tedarikciler.find(t => t.id === seciliTedarikciId)?.name ?? tedarikciArama) : tedarikciArama}
              onChange={(e) => {
                setTedarikciArama(e.target.value);
                setSeciliTedarikciId("");
                setTedarikciAramaAcik(true);
              }}
              onFocus={() => setTedarikciAramaAcik(true)}
              onBlur={() => setTimeout(() => setTedarikciAramaAcik(false), 150)}
              placeholder="Tedarikçi adı yazın (min. 2 karakter)..."
              className={INP}
              style={INP_S}
            />
            {seciliTedarikciId && (
              <button
                type="button"
                onClick={() => { setSeciliTedarikciId(""); setTedarikciArama(""); tedarikciInputRef.current?.focus(); }}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-sm hover:opacity-70"
                style={{ color: "var(--theme-muted)" }}
              >✕</button>
            )}
            {tedarikciAramaAcik && filtrelenmisTedarikcilar.length > 0 && (
              <div className="absolute z-20 mt-1 w-full overflow-hidden rounded-xl shadow-lg" style={{ border: "1px solid var(--theme-border)", background: "var(--theme-surface)" }}>
                {filtrelenmisTedarikcilar.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onMouseDown={() => {
                      setSeciliTedarikciId(t.id);
                      setTedarikciArama(t.name);
                      setTedarikciAramaAcik(false);
                    }}
                    className="flex w-full items-center justify-between px-3 py-2 text-left text-sm transition hover:opacity-80"
                    style={{ borderBottom: "1px solid var(--theme-border)", color: "var(--theme-text)" }}
                  >
                    <span>{t.name}</span>
                    {t.phone && <span className="text-xs" style={{ color: "var(--theme-muted)" }}>{t.phone}</span>}
                  </button>
                ))}
              </div>
            )}
          </div>
          <input type="hidden" name="supplierId" value={seciliTedarikciId} />
          {seciliTedarikciId && (
            <p className="text-[10px] font-semibold" style={{ color: "var(--theme-accent)" }}>
              ✓ Seçildi — bu alım tedarikçi borcuna eklenecek
            </p>
          )}
          <p className="text-[10px] opacity-60" style={{ color: "var(--theme-muted)" }}>
            Tedarikçi listesini{" "}
            <a href="/panel/tedarikciler" className="underline hover:opacity-100" target="_blank">buradan</a>
            {" "}yönetebilirsiniz.
          </p>
        </div>
      </div>

      {/* ── GRUP D: Not ── */}
      <div className="py-5" style={GRUP_AYRAC}>
        <p className={GRUP_BASLIK} style={{ color: "var(--theme-muted)" }}>Not</p>
        <div className="flex flex-col gap-1">
          <label htmlFor="note" className="text-[10px] opacity-70" style={LBL_OPSIYONEL}>
            Not (isteğe bağlı)
          </label>
          <textarea
            id="note" name="note" rows={2}
            placeholder="İsteğe bağlı"
            className="rounded-xl px-3 py-2 text-xs outline-none resize-none opacity-70 focus:opacity-100 transition-opacity"
            style={INP_S}
          />
        </div>
      </div>

      {/* ── Hata / başarı + kaydet ── */}
      <div className="pt-4" style={GRUP_AYRAC}>
        {state?.hata && (
          <p className="mb-3 rounded-xl px-4 py-3 text-sm font-semibold" style={{ background: "rgba(239,68,68,0.1)", color: "#ef4444" }}>{state.hata}</p>
        )}
        {state?.basarili && (
          <p className="mb-3 rounded-xl px-4 py-3 text-sm font-semibold" style={{ background: "rgba(34,197,94,0.1)", color: "#22c55e" }}>✓ Stok alımı kaydedildi.</p>
        )}
        <button
          disabled={beklemede || !!fiyatHata}
          className="w-full rounded-xl py-3.5 text-base font-black transition hover:opacity-90 active:scale-[0.98] disabled:opacity-60"
          style={{ background: "var(--theme-accent)", color: "#0d0d0d" }}
        >
          {beklemede ? "Kaydediliyor..." : "Alımı Kaydet"}
        </button>
      </div>
    </form>
  );
}