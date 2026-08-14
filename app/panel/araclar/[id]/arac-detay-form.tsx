"use client";

import { useActionState, useTransition, useState } from "react";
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
  quantity?: number;
  buyPrice?: number | null;
  sellPrice?: number | null;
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

// ParcaEkleForm artık ayrı dosyada: parca-ekle-form.tsx

export function ParcaListesi({
  aracId,
  parcalar,
  fiyatGoster = true,
}: {
  aracId: string;
  parcalar: Parca[];
  /** false: usta görünümü — fiyat/marka/tür bilgileri gizlenir */
  fiyatGoster?: boolean;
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
                {fiyatGoster && parca.stockItemId && (
                  <p className="text-[11px]" style={{ color: "var(--theme-muted)" }}>
                    {parca.buyPrice != null || parca.sellPrice != null
                      ? `${parca.buyPrice != null ? `Alış ${Number(parca.buyPrice).toLocaleString("tr-TR")}` : ""}${
                          parca.buyPrice != null && parca.sellPrice != null ? " / " : ""
                        }${parca.sellPrice != null ? `Satış ${Number(parca.sellPrice).toLocaleString("tr-TR")}` : ""} TL`
                      : "Fiyat yok"}
                  </p>
                )}
              </div>
            </div>
            <ParcaSilButonu aracId={aracId} parcaId={parca.id} />
          </div>

          {/* Stoktan gelmeyen parçaların fiyatı düzenlenebilir */}
          {fiyatGoster && !parca.stockItemId && (
            <ParcaFiyatDuzenle
              aracId={aracId}
              parcaId={parca.id}
              mevcutSellPrice={parca.sellPrice ?? null}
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
}: {
  aracId: string;
  parcaId: string;
  mevcutSellPrice: number | null;
}) {
  const [deger, setDeger] = useState(
    mevcutSellPrice != null ? String(mevcutSellPrice) : ""
  );
  const [beklemede, startTransition] = useTransition();
  const [mesaj, setMesaj] = useState<{ tip: "ok" | "hata"; metin: string } | null>(null);

  function kaydet() {
    const sayi = parseFloat(deger.replace(",", "."));
    if (isNaN(sayi) || sayi < 0) {
      setMesaj({ tip: "hata", metin: "Geçerli bir tutar girin." });
      return;
    }
    setMesaj(null);
    startTransition(async () => {
      const sonuc = await parcaFiyatGuncelle(aracId, parcaId, sayi);
      if (sonuc.hata) {
        setMesaj({ tip: "hata", metin: sonuc.hata });
      } else {
        setMesaj({ tip: "ok", metin: "Kaydedildi." });
      }
    });
  }

  return (
    <div
      className="flex flex-wrap items-center gap-2 pt-1.5"
      style={{ borderTop: "1px solid var(--theme-border)" }}
    >
      <p className="text-[11px] font-semibold shrink-0" style={{ color: "var(--theme-muted)" }}>
        Satış fiyatı (₺):
      </p>
      <input
        type="text"
        inputMode="decimal"
        value={deger}
        onChange={(e) => { setDeger(e.target.value); setMesaj(null); }}
        placeholder="örn: 450"
        className="w-28 rounded-md px-2 py-1 text-sm outline-none"
        style={{ border: "1px solid var(--theme-border)", background: "var(--theme-surface)", color: "var(--theme-text)" }}
      />
      {deger && (
        <p className="text-[11px] shrink-0" style={{ color: "var(--theme-muted)" }}>
          = {para.format(parseFloat(deger.replace(",", ".")) || 0)}
        </p>
      )}
      <button
        type="button"
        disabled={beklemede}
        onClick={kaydet}
        className="rounded-md px-2.5 py-1 text-xs font-semibold transition hover:opacity-80 disabled:opacity-60"
        style={{ background: "var(--theme-accent)", color: "#0d0d0d" }}
      >
        {beklemede ? "..." : "Kaydet"}
      </button>
      {mesaj && (
        <p
          className="text-[11px] font-semibold"
          style={{ color: mesaj.tip === "ok" ? "var(--theme-accent)" : "#ef4444" }}
        >
          {mesaj.metin}
        </p>
      )}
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
