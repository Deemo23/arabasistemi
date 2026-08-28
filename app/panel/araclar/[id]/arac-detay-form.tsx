"use client";

import { useActionState, useTransition, useState, useEffect, useRef, useMemo } from "react";
import {
  aracGuncelle,
  aracSil,
  parcaSil,
  parcaFiyatGuncelle,
} from "@/app/actions/araclar";
import type { AracDurum } from "@/lib/arac-durum";
import { guvenliParcaFotoUrl } from "@/lib/parca-yukleme";

const para = new Intl.NumberFormat("tr-TR", {
  style: "currency",
  currency: "TRY",
  maximumFractionDigits: 0,
});

type Usta = { id: string; name: string; email: string };
type Parca = {
  id: string;
  name: string;
  number: string | null;
  brand?: string | null;
  partType?: string | null;
  supplierName?: string | null;
  quantity?: number;
  buyPrice?: number | null;
  sellPrice?: number | null;
  discount?: number | null;
  stockItemId?: string | null;
  photoUrl?: string | null;
  createdAt?: string | null;
};

export default function AracDetayForm({
  arac,
  ustalar,
  kullaniciRolu,
}: {
  arac: {
    id: string;
    plate: string;
    brand: string;
    model: string;
    customerName: string;
    mileage: number;
    status: AracDurum | string;
    price: string;
    labor: string;
    createdById: string;
  };
  ustalar: Usta[];
  kullaniciRolu: "ADMIN" | "MECHANIC";
}) {
  const action = aracGuncelle.bind(null, arac.id);
  const [state, formAction, beklemede] = useActionState(action, undefined);

  return (
    <form action={formAction} className="flex flex-col gap-3">
      {kullaniciRolu === "ADMIN" && (
        <div className="flex flex-col gap-1">
          <label htmlFor="mechanicId" className="text-xs font-semibold text-zinc-600">
            Sorumlu usta
          </label>
          <select
            id="mechanicId"
            name="mechanicId"
            defaultValue={arac.createdById}
            required
            className="rounded-lg border border-zinc-200 bg-zinc-50/60 px-3 py-2 text-sm outline-none"
          >
            {ustalar.map((usta) => (
              <option key={usta.id} value={usta.id}>
                {usta.name} ({usta.email})
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <Alan id="plate" label="Plaka" defaultValue={arac.plate} />
        <Alan id="customerName" label="Müşteri" defaultValue={arac.customerName} />
        <Alan id="brand" label="Marka" defaultValue={arac.brand} />
        <Alan id="model" label="Model" defaultValue={arac.model} />
        <Alan
          id="mileage"
          label="Kilometre"
          defaultValue={String(arac.mileage)}
          type="number"
        />
        {/* Durum aşama akışıyla (fiyatlandırma/ödeme) otomatik yönetilir, yönetici değiştiremez */}
        <input type="hidden" name="status" value={arac.status} />
      </div>

      {state?.hata && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.hata}</p>
      )}
      {state?.basarili && (
        <p className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">
          Kaydedildi.
        </p>
      )}

      <button
        type="submit"
        disabled={beklemede}
        className="rounded-lg bg-zinc-900 px-3 py-2 text-sm font-semibold text-white disabled:opacity-60"
      >
        {beklemede ? "Kaydediliyor..." : "Kaydet"}
      </button>
    </form>
  );
}

type TedarikciOneri = { id: string; name: string };

export function ParcaListesi({
  aracId,
  parcalar,
  fiyatGoster = true,
  silmeGoster = true,
  fiyatDuzenleGoster = false,
  tedarikciler = [],
}: {
  aracId: string;
  parcalar: Parca[];
  /** false: usta görünümü — fiyat/marka/tür bilgileri gizlenir */
  fiyatGoster?: boolean;
  /** false: Sil butonu gizlenir (ödeme/tamamlandı aşaması) */
  silmeGoster?: boolean;
  /** true: fiyatlandırma aşamasında fiyat/iskonto düzenlenebilir */
  fiyatDuzenleGoster?: boolean;
  tedarikciler?: TedarikciOneri[];
}) {
  if (parcalar.length === 0) {
    return <p className="text-xs text-zinc-500">Henüz parça yok.</p>;
  }

  return (
    <ul className="flex flex-col gap-1.5">
      {parcalar.map((parca) => (
        <li
          key={parca.id}
          className="flex flex-col gap-1.5 rounded-lg px-3 py-2"
          style={{ border: "1px solid var(--theme-border)", background: "var(--theme-surface-soft)" }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <ParcaFoto url={parca.photoUrl} alt={parca.name} />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold" style={{ color: "var(--theme-text)" }}>
                  {parca.name}
                  {parca.number ? (
                    <span className="ml-1.5 text-[11px] font-medium" style={{ color: "var(--theme-muted)" }}>
                      #{parca.number}
                    </span>
                  ) : null}
                  {(parca.quantity ?? 1) > 1 ? (
                    <span
                      className="ml-1.5 rounded px-1.5 py-0.5 text-[11px] font-bold"
                      style={{ background: "var(--theme-accent-soft)", color: "var(--theme-accent)" }}
                    >
                      {parca.quantity} adet
                    </span>
                  ) : null}
                </p>
                <p className="text-[11px]" style={{ color: "var(--theme-muted)" }}>
                  {(fiyatGoster ? [parca.brand, parca.partType] : []).filter(Boolean).join(" · ")}
                </p>
                {fiyatGoster && (
                  <p className="text-[11px]" style={{ color: "var(--theme-muted)" }}>
                    {(() => {
                      const satis = parca.sellPrice != null ? Number(parca.sellPrice) * (parca.quantity ?? 1) : null;
                      const iskonto = parca.discount != null ? Number(parca.discount) : 0;
                      const net = satis != null ? Math.max(0, satis - iskonto) : null;
                      if (satis == null) return "Fiyat girilmedi";
                      if (iskonto > 0) {
                        return `${satis.toLocaleString("tr-TR")} TL — iskonto ${iskonto.toLocaleString("tr-TR")} TL = Net ${net!.toLocaleString("tr-TR")} TL`;
                      }
                      return `${satis.toLocaleString("tr-TR")} TL`;
                    })()}
                  </p>
                )}
              </div>
            </div>
            {silmeGoster && <ParcaSilButonu aracId={aracId} parcaId={parca.id} />}
          </div>

          {/* Fiyat/iskonto — sadece fiyatlandırma aşamasında */}
          {fiyatDuzenleGoster && (
            <ParcaFiyatDuzenle
              aracId={aracId}
              parcaId={parca.id}
              mevcutSellPrice={parca.sellPrice ?? null}
              mevcutDiscount={parca.discount ?? null}
              mevcutBuyPrice={parca.buyPrice ?? null}
              mevcutNereden={parca.supplierName ?? parca.brand ?? null}
              stoktan={!!parca.stockItemId}
              tedarikciler={tedarikciler}
            />
          )}
        </li>
      ))}
    </ul>
  );
}

function ParcaFiyatDuzenle({
  aracId,
  parcaId,
  mevcutSellPrice,
  mevcutDiscount,
  mevcutBuyPrice,
  mevcutNereden,
  stoktan,
  tedarikciler = [],
}: {
  aracId: string;
  parcaId: string;
  mevcutSellPrice: number | null;
  mevcutDiscount: number | null;
  mevcutBuyPrice: number | null;
  mevcutNereden: string | null;
  stoktan: boolean;
  tedarikciler?: TedarikciOneri[];
}) {
  const [fiyat, setFiyat] = useState(mevcutSellPrice != null ? String(mevcutSellPrice) : "");
  const [iskonto, setIskonto] = useState(mevcutDiscount != null ? String(mevcutDiscount) : "");
  const [alis, setAlis] = useState(mevcutBuyPrice != null ? String(mevcutBuyPrice) : "");
  const [nereden, setNereden] = useState(mevcutNereden ?? "");
  const [seciliTedarikciId, setSeciliTedarikciId] = useState("");
  const [neredenAcik, setNeredenAcik] = useState(false);
  const neredenRef = useRef<HTMLInputElement>(null);
  const [durum, setDurum] = useState<"bos" | "kaydediliyor" | "kaydedildi" | "hata">("bos");
  const [hata, setHata] = useState("");
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [, startTransition] = useTransition();

  const neredenOneriler = useMemo(() => {
    const q = nereden.toLowerCase().trim();
    if (q.length < 2 || seciliTedarikciId) return [];
    return tedarikciler.filter((t) => t.name.toLowerCase().includes(q)).slice(0, 8);
  }, [nereden, tedarikciler, seciliTedarikciId]);

  function kaydetDebounced(yeniFiyat: string, yeniIskonto: string, yeniAlis: string, yeniNereden: string, yeniSupplierId: string) {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      const fiyatSayi = yeniFiyat ? parseFloat(yeniFiyat.replace(",", ".")) : null;
      const iskontoSayi = yeniIskonto ? parseFloat(yeniIskonto.replace(",", ".")) : 0;
      const alisSayi = yeniAlis ? parseFloat(yeniAlis.replace(",", ".")) : null;

      if (!stoktan) {
        if (fiyatSayi === null || isNaN(fiyatSayi) || fiyatSayi < 0) {
          setDurum("hata"); setHata("Satış fiyatı zorunlu."); return;
        }
        if (alisSayi === null || isNaN(alisSayi) || alisSayi < 0) {
          setDurum("hata"); setHata("Alış fiyatı zorunlu."); return;
        }
        if (fiyatSayi < alisSayi) {
          setDurum("hata"); setHata("Satış fiyatı alış fiyatından küçük olamaz."); return;
        }
        if (!yeniNereden.trim()) {
          setDurum("hata"); setHata("Nereden alındığı zorunlu."); return;
        }
      }
      if (isNaN(iskontoSayi) || iskontoSayi < 0) {
        setDurum("hata"); setHata("Geçerli iskonto girin."); return;
      }

      setDurum("kaydediliyor");
      setHata("");
      startTransition(async () => {
        const sonuc = await parcaFiyatGuncelle(
          aracId,
          parcaId,
          stoktan ? null : fiyatSayi,
          iskontoSayi,
          stoktan ? null : alisSayi,
          stoktan ? null : yeniNereden.trim(),
          stoktan ? undefined : (yeniSupplierId || null)
        );
        if (sonuc.hata) {
          setDurum("hata");
          setHata(sonuc.hata);
        } else {
          setDurum("kaydedildi");
          setTimeout(() => setDurum("bos"), 2000);
        }
      });
    }, 800);
  }

  const INP2 = "rounded-md px-2 py-1 text-sm outline-none";
  const INP2_W = "w-28 " + INP2;
  const inpStyle = { border: "1px solid var(--theme-border)", background: "var(--theme-surface)", color: "var(--theme-text)" };
  const inpRequired = { border: "1px solid #ef4444", background: "var(--theme-surface)", color: "var(--theme-text)" };

  return (
    <div
      className="flex flex-wrap gap-x-4 gap-y-2 pt-2 mt-1"
      style={{ borderTop: "1px solid var(--theme-border)" }}
    >
      {/* Stoktan gelmeyen parçalar için zorunlu alanlar */}
      {!stoktan && (
        <>
          <div className="flex items-center gap-1.5">
            <p className="text-[11px] font-semibold shrink-0" style={{ color: "var(--theme-muted)" }}>
              Satış (₺) *
            </p>
            <input
              type="text" inputMode="decimal" value={fiyat}
              onChange={(e) => { setFiyat(e.target.value); setDurum("bos"); kaydetDebounced(e.target.value, iskonto, alis, nereden, seciliTedarikciId); }}
              placeholder="zorunlu"
              className={INP2_W}
              style={!fiyat ? inpRequired : inpStyle}
            />
          </div>
          <div className="flex items-center gap-1.5">
            <p className="text-[11px] font-semibold shrink-0" style={{ color: "var(--theme-muted)" }}>
              Alış (₺) *
            </p>
            <input
              type="text" inputMode="decimal" value={alis}
              onChange={(e) => { setAlis(e.target.value); setDurum("bos"); kaydetDebounced(fiyat, iskonto, e.target.value, nereden, seciliTedarikciId); }}
              placeholder="zorunlu"
              className={INP2_W}
              style={!alis ? inpRequired : inpStyle}
            />
          </div>
          {/* Nereden — tedarikçi autocomplete */}
          <div className="flex items-center gap-1.5 relative">
            <p className="text-[11px] font-semibold shrink-0" style={{ color: "var(--theme-muted)" }}>
              Nereden *
            </p>
            <div className="relative">
              <input
                ref={neredenRef}
                type="text"
                value={nereden}
                autoComplete="off"
                onChange={(e) => {
                  setNereden(e.target.value);
                  setSeciliTedarikciId("");
                  setDurum("bos");
                  kaydetDebounced(fiyat, iskonto, alis, e.target.value, "");
                  setNeredenAcik(true);
                }}
                onFocus={() => setNeredenAcik(true)}
                onBlur={() => setTimeout(() => setNeredenAcik(false), 150)}
                placeholder="tedarikçi / mağaza"
                className="w-40 rounded-md px-2 py-1 text-sm outline-none"
                style={!nereden.trim() ? inpRequired : inpStyle}
              />
              {neredenAcik && neredenOneriler.length > 0 && (
                <div className="absolute left-0 z-30 mt-1 w-52 overflow-hidden rounded-xl shadow-lg" style={{ border: "1px solid var(--theme-border)", background: "var(--theme-surface)" }}>
                  {neredenOneriler.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onMouseDown={() => {
                        setNereden(t.name);
                        setSeciliTedarikciId(t.id);
                        setNeredenAcik(false);
                        kaydetDebounced(fiyat, iskonto, alis, t.name, t.id);
                      }}
                      className="w-full px-3 py-1.5 text-left text-xs transition hover:opacity-80"
                      style={{ borderBottom: "1px solid var(--theme-border)", color: "var(--theme-text)" }}
                    >
                      {t.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
            {seciliTedarikciId && (
              <span className="text-[10px] font-semibold" style={{ color: "var(--theme-accent)" }}>✓ borç takibi</span>
            )}
          </div>
        </>
      )}

      {/* İskonto — tüm parçalara (opsiyonel) */}
      <div className="flex items-center gap-1.5">
        <p className="text-[11px] font-semibold shrink-0" style={{ color: "var(--theme-muted)" }}>
          İskonto (₺)
        </p>
        <input
          type="text" inputMode="decimal" value={iskonto}
          onChange={(e) => { setIskonto(e.target.value); setDurum("bos"); kaydetDebounced(fiyat, e.target.value, alis, nereden, seciliTedarikciId); }}
          placeholder="0"
          className={INP2_W}
          style={inpStyle}
        />
      </div>

      {durum === "kaydediliyor" && <p className="text-[11px]" style={{ color: "var(--theme-muted)" }}>Kaydediliyor...</p>}
      {durum === "kaydedildi" && <p className="text-[11px] font-semibold" style={{ color: "var(--theme-accent)" }}>✓ Kaydedildi</p>}
      {durum === "hata" && <p className="text-[11px] font-semibold" style={{ color: "#ef4444" }}>{hata}</p>}
    </div>
  );
}

function ParcaFoto({ url, alt }: { url?: string | null; alt: string }) {
  const foto = guvenliParcaFotoUrl(url);
  if (!foto) return null;
  return (
    <a
      href={foto}
      target="_blank"
      rel="noopener noreferrer"
      className="shrink-0"
    >
      <img
        src={foto}
        alt={alt}
        className="h-10 w-10 rounded-md object-cover transition-opacity hover:opacity-80"
        style={{ border: "1px solid var(--theme-border)" }}
      />
    </a>
  );
}

export function AracSilButonu({ aracId }: { aracId: string }) {
  const [beklemede, startTransition] = useTransition();

  return (
    <button
      type="button"
      onClick={() => {
        if (!window.confirm("Bu aracı silmek istediğinize emin misiniz?")) return;
        startTransition(async () => {
          await aracSil(aracId);
        });
      }}
      disabled={beklemede}
      className="rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60"
    >
      {beklemede ? "Siliniyor..." : "Aracı Sil"}
    </button>
  );
}

function ParcaSilButonu({
  aracId,
  parcaId,
}: {
  aracId: string;
  parcaId: string;
}) {
  const [beklemede, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={beklemede}
      onClick={() => {
        startTransition(async () => {
          await parcaSil(aracId, parcaId);
        });
      }}
      className="shrink-0 rounded-md px-2 py-1 text-xs font-semibold disabled:opacity-60 transition hover:opacity-70"
      style={{ color: "#ef4444" }}
    >
      Sil
    </button>
  );
}

function Alan({
  id,
  label,
  defaultValue = "",
  type = "text",
  placeholder,
  required,
}: {
  id: string;
  label: string;
  defaultValue?: string;
  type?: string;
  placeholder?: string;
  required?: boolean;
}) {
  const zorunlu =
    required ?? ["plate", "customerName", "brand", "model", "mileage"].includes(id);

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-xs font-semibold text-zinc-600">
        {label}
      </label>
      <input
        id={id}
        name={id}
        type={type}
        min={type === "number" ? 0 : undefined}
        defaultValue={defaultValue}
        placeholder={placeholder}
        required={zorunlu}
        className="rounded-lg border border-zinc-200 bg-zinc-50/60 px-3 py-2 text-sm outline-none focus:bg-white"
      />
    </div>
  );
}
