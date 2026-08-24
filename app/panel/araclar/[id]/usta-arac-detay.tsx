"use client";

import { useState, useTransition, useActionState } from "react";
import { useRouter } from "next/navigation";
import { aracGuncelle, aracBitir, aracSil, aracNotGuncelle } from "@/app/actions/araclar";
import { guvenliParcaFotoUrl } from "@/lib/parca-yukleme";
import { ParcaListesi } from "./arac-detay-form";
import ParcaEkleForm from "./parca-ekle-form";
import { formatPlaka } from "@/lib/plaka-format";
import { formatTelefon } from "@/lib/telefon-format";

type Stok = {
  id: string;
  name: string;
  brand: string | null;
  partNo: string | null;
  supplierId: string | null;
  sellPrice: number;
  quantity: number;
};

type Parca = {
  id: string;
  name: string;
  number: string | null;
  quantity: number;
  stockItemId: string | null;
  photoUrl: string | null;
  createdAt: string;
};

type Arac = {
  id: string;
  plate: string;
  brand: string;
  model: string;
  customerName: string;
  customerPhone: string | null;
  note: string | null;
  mileage: number;
  bittiMi: boolean;
  fiyatlandirildiMi: boolean;
  kayitTarihi: string;
};

const INP =
  "rounded-lg border border-zinc-200 bg-zinc-50/60 px-3 py-2 text-sm outline-none focus:bg-white focus:border-zinc-400 w-full uppercase-input";

export default function UstaAracDetay({
  arac,
  parcalar,
  stoklar,
}: {
  arac: Arac;
  parcalar: Parca[];
  stoklar: Stok[];
}) {
  const [duzenleAcik, setDuzenleAcik] = useState(false);
  const [formAcik, setFormAcik] = useState(false);
  const [sonEklenenId, setSonEklenenId] = useState<string | null>(null);
  const [not, setNot] = useState(arac.note ?? "");
  const [notDurum, setNotDurum] = useState<"bos" | "kaydediliyor" | "kaydedildi">("bos");
  const [, startNotTransition] = useTransition();

  function notKaydet(yeniNot: string) {
    setNotDurum("kaydediliyor");
    startNotTransition(async () => {
      await aracNotGuncelle(arac.id, yeniNot);
      setNotDurum("kaydedildi");
      setTimeout(() => setNotDurum("bos"), 2000);
    });
  }

  function handleNotChange(e: React.ChangeEvent<HTMLTextAreaElement>) {
    setNot(e.target.value);
    setNotDurum("bos");
  }

  function handleNotBlur() {
    if (not !== (arac.note ?? "")) {
      notKaydet(not);
    }
  }

  const sonEklenen =
    sonEklenenId === "yeni"
      ? parcalar[0] // liste createdAt desc sıralı, en yeni ilk sırada
      : null;

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
      {/* ── Araç bilgi paneli + Düzenle ─────────────────────────────── */}
      <div className="rounded-2xl bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-zinc-900">
              {arac.plate}
            </h1>
            <p className="mt-0.5 text-sm text-zinc-600">
              {arac.brand} {arac.model} · {arac.customerName}
              {arac.customerPhone && (
                <span className="ml-2 text-zinc-400">· {arac.customerPhone}</span>
              )}
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              Kilometre: {arac.mileage.toLocaleString("tr-TR")} km · {arac.kayitTarihi}
            </p>
            {arac.note && (
              <p className="mt-1 text-xs italic text-zinc-400">{arac.note}</p>
            )}
          </div>
          <div className="flex items-center gap-2">
            {arac.fiyatlandirildiMi ? (
              <span
                className="rounded-full px-3 py-1 text-xs font-bold"
                style={{ background: "var(--theme-surface-soft)", color: "var(--theme-muted)", border: "1px solid var(--theme-border)" }}
              >
                Fiyatlandırıldı
              </span>
            ) : arac.bittiMi ? (
              <span
                className="rounded-full px-3 py-1 text-xs font-black"
                style={{ background: "var(--theme-accent-soft)", color: "var(--theme-accent)", border: "1px solid var(--theme-accent)" }}
              >
                ✓ Bitti
              </span>
            ) : null}
            {!arac.fiyatlandirildiMi && (
              <button
                type="button"
                onClick={() => setDuzenleAcik((acik) => !acik)}
                className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-bold text-zinc-700 hover:bg-zinc-50"
              >
                {duzenleAcik ? "Vazgeç" : "Düzenle"}
              </button>
            )}
          </div>
        </div>

        {duzenleAcik && (
          <div className="mt-4 border-t border-zinc-100 pt-4">
            <UstaDuzenleForm arac={arac} onKapat={() => setDuzenleAcik(false)} />
          </div>
        )}
      </div>

      {/* ── Not alanı ────────────────────────────────────────────────── */}
      {!arac.fiyatlandirildiMi && (
        <div
          className="rounded-2xl p-4 shadow-sm"
          style={{ background: "var(--theme-surface)", border: "1px solid var(--theme-border)" }}
        >
          <div className="flex items-center justify-between mb-2">
            <label className="text-sm font-bold" style={{ color: "var(--theme-text)" }}>
              Not
            </label>
            {notDurum === "kaydediliyor" && (
              <span className="text-xs" style={{ color: "var(--theme-muted)" }}>Kaydediliyor...</span>
            )}
            {notDurum === "kaydedildi" && (
              <span className="text-xs font-semibold" style={{ color: "var(--theme-accent)" }}>✓ Kaydedildi</span>
            )}
          </div>
          <textarea
            value={not}
            onChange={handleNotChange}
            onBlur={handleNotBlur}
            rows={3}
            placeholder="Yapılan işlemler, müşteri talepleri, dikkat edilecek noktalar..."
            className="w-full resize-none rounded-xl px-3 py-2.5 text-sm outline-none transition-colors"
            style={{
              background: "var(--theme-surface-soft)",
              border: "1px solid var(--theme-border)",
              color: "var(--theme-text)",
            }}
          />
        </div>
      )}

      {/* ── Fiyatlandırıldıysa not sadece görüntülenir ───────────────── */}
      {arac.fiyatlandirildiMi && arac.note && (
        <div
          className="rounded-2xl p-4 shadow-sm"
          style={{ background: "var(--theme-surface)", border: "1px solid var(--theme-border)" }}
        >
          <p className="mb-1 text-xs font-bold" style={{ color: "var(--theme-muted)" }}>NOT</p>
          <p className="text-sm italic" style={{ color: "var(--theme-text)" }}>{arac.note}</p>
        </div>
      )}

      {/* ── Parça ekle — fiyatlandırılmışsa gizli ──────────────────────── */}
      {!arac.fiyatlandirildiMi && (
        formAcik ? (
          <div className="rounded-2xl bg-white p-4 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-bold text-zinc-800">Parça Ekle</h2>
              <button
                type="button"
                onClick={() => setFormAcik(false)}
                className="text-xs font-semibold text-zinc-500 hover:text-zinc-800"
              >
                Kapat
              </button>
            </div>
            <ParcaEkleForm
              aracId={arac.id}
              stoklar={stoklar}
              tedarikciler={[]}
              mod="basit"
              onBasari={() => {
                setFormAcik(false);
                setSonEklenenId("yeni");
              }}
            />
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setFormAcik(true)}
            className="w-full rounded-2xl border-2 border-dashed border-[var(--theme-accent)] bg-white py-8 text-2xl font-black text-zinc-800 shadow-sm transition-colors hover:bg-[var(--theme-accent-soft)]"
          >
            + Parça Ekle
          </button>
        )
      )}

      {/* ── Son eklenen parça bilgisi ────────────────────────────────── */}
      {sonEklenen && !formAcik && (
        <div className="rounded-2xl border-2 border-[var(--theme-accent)] p-4 shadow-sm" style={{ background: "var(--theme-accent-soft)" }}>
          <p className="mb-2 text-xs font-bold uppercase tracking-wide" style={{ color: "var(--theme-accent)" }}>
            ✓ Parça eklendi
          </p>
          <div className="flex items-center gap-3">
            <SonParcaFoto url={sonEklenen.photoUrl} alt={sonEklenen.name} />
            <div>
              <p className="text-sm font-bold" style={{ color: "var(--theme-text)" }}>
                {sonEklenen.name}
                {sonEklenen.number && (
                  <span className="ml-1.5 text-xs font-medium" style={{ color: "var(--theme-muted)" }}>
                    #{sonEklenen.number}
                  </span>
                )}
              </p>
              <p className="text-xs" style={{ color: "var(--theme-muted)" }}>
                {sonEklenen.quantity} adet
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ── Parçalar ─────────────────────────────────────────────────── */}
      <div className="rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="mb-3 text-sm font-bold text-zinc-800">
          Kullanılan Parçalar
        </h2>
        <ParcaListesi
          aracId={arac.id}
          parcalar={parcalar}
          fiyatGoster={false}
          silmeGoster={!arac.fiyatlandirildiMi}
        />
      </div>

      {/* ── Bitir — fiyatlandırılmışsa gizli ───────────────────────────── */}
      {!arac.bittiMi && !arac.fiyatlandirildiMi && <BitirButonu aracId={arac.id} />}
      {arac.bittiMi && (
        <p className="rounded-2xl px-4 py-3 text-center text-xs font-semibold" style={{ background: "var(--theme-accent-soft)", color: "var(--theme-accent)" }}>
          Bu araç bitti olarak işaretlendi. Gün sonuna kadar listenizde kalacak,
          ardından yönetici fiyatlandırmasına geçecek.
        </p>
      )}
    </div>
  );
}

/* ── Bitir butonu (onaylı) ─────────────────────────────────────────── */
function BitirButonu({ aracId }: { aracId: string }) {
  const [beklemede, startTransition] = useTransition();
  const router = useRouter();

  return (
    <button
      type="button"
      disabled={beklemede}
      onClick={() => {
        if (
          !window.confirm(
            "Bu aracı bitirmek istediğinize emin misiniz?\n\nOnaylarsanız araç yönetici fiyatlandırmasına gönderilir ve gün sonunda listenizden kaldırılır."
          )
        )
          return;
        startTransition(async () => {
          await aracBitir(aracId);
          router.push("/panel");
        });
      }}
      className="w-full rounded-2xl py-4 text-xl font-black shadow-sm transition-colors disabled:opacity-60"
      style={{ background: "var(--theme-accent)", color: "#0d0d0d" }}
    >
      {beklemede ? "İşaretleniyor..." : "✓ Bitti"}
    </button>
  );
}

/* ── Usta düzenleme formu (fiyat/işçilik/durum yok) ────────────────── */
function UstaDuzenleForm({
  arac,
  onKapat,
}: {
  arac: Arac;
  onKapat: () => void;
}) {
  const action = aracGuncelle.bind(null, arac.id);
  const [state, formAction, beklemede] = useActionState(action, undefined);
  const [plaka, setPlaka] = useState(arac.plate);
  const [telefon, setTelefon] = useState(arac.customerPhone ?? "");

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <label htmlFor="usta-plate" className="text-xs font-semibold text-zinc-600">Plaka</label>
          <input
            id="usta-plate"
            name="plate"
            type="text"
            required
            autoComplete="off"
            value={plaka}
            onChange={(e) => setPlaka(formatPlaka(e.target.value))}
            className={`${INP} font-mono tracking-widest uppercase`}
          />
        </div>

        <Alan id="customerName" label="Müşteri" defaultValue={arac.customerName} />

        <div className="flex flex-col gap-1">
          <label htmlFor="usta-customerPhone" className="text-xs font-semibold text-zinc-600">
            Telefon <span className="font-normal text-zinc-400">(isteğe bağlı)</span>
          </label>
          <input
            id="usta-customerPhone"
            name="customerPhone"
            type="text"
            inputMode="numeric"
            placeholder="(5__) ___ __ __"
            value={telefon}
            onChange={(e) => setTelefon(formatTelefon(e.target.value))}
            className={`${INP} font-mono tracking-wider`}
          />
        </div>

        <Alan id="brand" label="Marka" defaultValue={arac.brand} />
        <Alan id="model" label="Model" defaultValue={arac.model} />

        <Alan id="mileage" label="Kilometre" defaultValue={String(arac.mileage)} type="number" />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="usta-note" className="text-xs font-semibold text-zinc-600">
          Not <span className="font-normal text-zinc-400">(isteğe bağlı)</span>
        </label>
        <textarea
          id="usta-note"
          name="note"
          rows={3}
          defaultValue={arac.note ?? ""}
          placeholder="Araçla ilgili notlar, müşteri talepleri..."
          className={`${INP} resize-none`}
        />
      </div>

      {state?.hata && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.hata}
        </p>
      )}
      {state?.basarili && (
        <p className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">
          Kaydedildi.
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          disabled={beklemede}
          className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
        >
          {beklemede ? "Kaydediliyor..." : "Kaydet"}
        </button>
        <button
          type="button"
          onClick={onKapat}
          className="rounded-lg border border-zinc-200 px-4 py-2 text-sm font-semibold text-zinc-600 hover:bg-zinc-50"
        >
          Kapat
        </button>
        <UstaAracSilButonu aracId={arac.id} />
      </div>
    </form>
  );
}

function UstaAracSilButonu({ aracId }: { aracId: string }) {
  const [beklemede, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={beklemede}
      onClick={() => {
        if (!window.confirm("Bu aracı silmek istediğinize emin misiniz?")) return;
        startTransition(async () => {
          await aracSil(aracId);
        });
      }}
      className="ml-auto rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60"
    >
      {beklemede ? "Siliniyor..." : "Aracı Sil"}
    </button>
  );
}

function Alan({
  id,
  label,
  defaultValue = "",
  type = "text",
}: {
  id: string;
  label: string;
  defaultValue?: string;
  type?: string;
}) {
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
        required
        className={INP}
      />
    </div>
  );
}

function SonParcaFoto({ url, alt }: { url: string | null; alt: string }) {
  const foto = guvenliParcaFotoUrl(url);
  if (!foto) return null;
  return (
    <img
      src={foto}
      alt={alt}
      className="h-14 w-14 rounded-lg border border-emerald-200 object-cover"
    />
  );
}
