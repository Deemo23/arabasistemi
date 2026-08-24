"use client";

import { useState, useTransition, useActionState } from "react";
import { useRouter } from "next/navigation";
import { aracGuncelle, aracSil, aracBitir, araciBeklemeyeAl, araciOdemeyeGeriAl, araciFiyatlandirmayaAl, aracNotGuncelle } from "@/app/actions/araclar";
import ParcaEkleForm from "./parca-ekle-form";
import { tarihSaatYaz } from "@/lib/tarih";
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

type Arac = {
  id: string;
  plate: string;
  brand: string;
  model: string;
  customerName: string;
  customerPhone: string | null;
  note: string | null;
  mileage: number;
  status: string;
  price: string;
  labor: string;
  createdById: string;
  kayitTarihi: string;
  finishedAt: string | null;
  pricedAt: string | null;
  paidAt: string | null;
  ustAdi: string;
};

const INP =
  "rounded-lg border border-zinc-200 bg-zinc-50/60 px-3 py-2 text-sm outline-none focus:bg-white focus:border-zinc-400 w-full uppercase-input";

export default function AdminAracDetayIstemci({
  arac,
  ustalar,
  stoklar,
  tedarikciler,
  asamaRozet,
  gizle = false,
  notGizle = false,
  duzenleGizle = false,
}: {
  arac: Arac;
  ustalar: { id: string; name: string; email: string }[];
  stoklar: Stok[];
  tedarikciler: { id: string; name: string }[];
  asamaRozet: { label: string; cls: string };
  gizle?: boolean;
  notGizle?: boolean;
  duzenleGizle?: boolean;
}) {
  const [duzenleAcik, setDuzenleAcik] = useState(false);
  const [parcaFormAcik, setParcaFormAcik] = useState(false);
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

  return (
    <>
      {/* ── Bilgi paneli ─────────────────────────────────────────── */}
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
              {arac.ustAdi} · {arac.kayitTarihi}
            </p>
            {arac.note && (
              <p className="mt-1 text-xs italic" style={{ color: "var(--theme-muted)" }}>
                {arac.note}
              </p>
            )}
            {(arac.finishedAt || arac.pricedAt || arac.paidAt) && (
              <p className="mt-1 text-[11px] text-zinc-400 flex flex-wrap gap-x-3 gap-y-0.5">
                {arac.finishedAt && (
                  <span>Bitirildi: {tarihSaatYaz(arac.finishedAt)}</span>
                )}
                {arac.pricedAt && (
                  <span>Fiyatlandırıldı: {tarihSaatYaz(arac.pricedAt)}</span>
                )}
                {arac.paidAt && (
                  <span>Ödeme: {tarihSaatYaz(arac.paidAt)}</span>
                )}
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full px-2.5 py-1 text-[11px] font-black ${asamaRozet.cls}`}
            >
              {asamaRozet.label}
            </span>
            {!duzenleGizle && (
              <button
                type="button"
                onClick={() => {
                  setDuzenleAcik((v) => !v);
                  setParcaFormAcik(false);
                }}
                className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-bold text-zinc-700 hover:bg-zinc-50"
              >
                {duzenleAcik ? "Kapat" : "Düzenle"}
              </button>
            )}
            </div>
        </div>

        {/* ── Düzenle paneli ──────────────────────────────────────── */}
        {!duzenleGizle && duzenleAcik && (
          <div className="mt-4 border-t border-zinc-100 pt-4">
            <AdminDuzenleForm
              arac={arac}
              ustalar={ustalar}
              onKapat={() => setDuzenleAcik(false)}
            />
          </div>
        )}
      </div>

      {/* ── Not alanı — sadece beklemede aşamasında görünür ─────────────── */}
      {!notGizle && (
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
            onChange={(e) => { setNot(e.target.value); setNotDurum("bos"); }}
            onBlur={(e) => { if (e.target.value !== (arac.note ?? "")) notKaydet(e.target.value); }}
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

      {/* ── Parça ekle butonu / formu — ödeme/tamamlandı aşamasında gizli */}
      {!gizle && (
        <>
          {parcaFormAcik ? (
            <div className="rounded-2xl bg-white p-4 shadow-sm">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-bold text-zinc-800">Parça Ekle</h2>
                <button
                  type="button"
                  onClick={() => setParcaFormAcik(false)}
                  className="text-xs font-semibold text-zinc-500 hover:text-zinc-800"
                >
                  Kapat
                </button>
              </div>
              <ParcaEkleForm
                aracId={arac.id}
                stoklar={stoklar}
                tedarikciler={tedarikciler}
                mod="basit"
                onBasari={() => {
                  setParcaFormAcik(false);
                  setSonEklenenId("yeni");
                }}
              />
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                setParcaFormAcik(true);
                setDuzenleAcik(false);
                setSonEklenenId(null);
              }}
              className="w-full rounded-2xl border-2 border-dashed border-[var(--theme-accent)] bg-white py-5 text-base font-black text-zinc-800 shadow-sm transition-colors hover:bg-[var(--theme-accent-soft)]"
            >
              + Parça Ekle
            </button>
          )}

          {/* Son eklenen parça bildirimi */}
          {sonEklenenId === "yeni" && !parcaFormAcik && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-sm font-semibold text-emerald-800">
              ✓ Parça eklendi.
            </div>
          )}

        </>
      )}
    </>
  );
}

/* ── Admin Bitir butonu ───────────────────────────────────────────── */
export function AdminBitirButonu({ aracId }: { aracId: string }) {
  const [beklemede, startTransition] = useTransition();
  const router = useRouter();

  return (
    <button
      type="button"
      disabled={beklemede}
      onClick={() => {
        if (
          !window.confirm(
            "Bu aracı bitirmek ve fiyatlandırmaya göndermek istediğinize emin misiniz?"
          )
        )
          return;
        startTransition(async () => {
          await aracBitir(aracId);
          router.push("/panel/araclar");
        });
      }}
      className="w-full rounded-2xl bg-zinc-900 py-4 text-xl font-black tracking-wide text-white shadow-lg transition-all hover:bg-zinc-700 hover:shadow-xl active:scale-[0.98] disabled:opacity-60"
    >
      {beklemede ? "İşleniyor..." : "BİTİR"}
    </button>
  );
}

/* ── Admin düzenleme formu ────────────────────────────────────────── */
function AdminDuzenleForm({
  arac,
  ustalar,
  onKapat,
}: {
  arac: Arac;
  ustalar: { id: string; name: string; email: string }[];
  onKapat: () => void;
}) {
  const action = aracGuncelle.bind(null, arac.id);
  const [state, formAction, beklemede] = useActionState(action, undefined);
  const [silBeklemede, startSilTransition] = useTransition();
  const [geriBeklemede, startGeriTransition] = useTransition();
  const [plaka, setPlaka] = useState(arac.plate);
  const [telefon, setTelefon] = useState(arac.customerPhone ?? "");

  return (
    <form action={formAction} className="flex flex-col gap-3">
      {/* Usta seçimi */}
      {ustalar.length > 0 && (
        <div className="flex flex-col gap-1">
          <label htmlFor="ad-mechanicId" className="text-xs font-semibold" style={{ color: "var(--theme-text)" }}>
            Sorumlu usta
          </label>
          <select
            id="ad-mechanicId"
            name="mechanicId"
            defaultValue={arac.createdById}
            required
            className={INP}
          >
            {ustalar.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name} ({u.email})
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Gizli durum — akıştan otomatik yönetiliyor */}
      <input type="hidden" name="status" value={arac.status} />

      <div className="grid gap-3 sm:grid-cols-2">
        {/* Plaka — otomatik formatlı */}
        <div className="flex flex-col gap-1">
          <label htmlFor="ad-plate" className="text-xs font-semibold" style={{ color: "var(--theme-text)" }}>Plaka</label>
          <input
            id="ad-plate"
            name="plate"
            type="text"
            required
            autoComplete="off"
            value={plaka}
            onChange={(e) => setPlaka(formatPlaka(e.target.value))}
            className={`${INP} font-mono tracking-widest uppercase`}
          />
        </div>

        <Alan id="ad-customerName" name="customerName" label="Müşteri" defaultValue={arac.customerName} />

        <div className="flex flex-col gap-1">
          <label htmlFor="ad-customerPhone" className="text-xs font-semibold" style={{ color: "var(--theme-text)" }}>
            Telefon <span style={{ color: "var(--theme-muted)", fontWeight: 400 }}>(isteğe bağlı)</span>
          </label>
          <input
            id="ad-customerPhone"
            name="customerPhone"
            type="text"
            inputMode="numeric"
            placeholder="(5__) ___ __ __"
            value={telefon}
            onChange={(e) => setTelefon(formatTelefon(e.target.value))}
            className={`${INP} font-mono tracking-wider`}
          />
        </div>

        <Alan id="ad-brand" name="brand" label="Marka" defaultValue={arac.brand} />
        <Alan id="ad-model" name="model" label="Model" defaultValue={arac.model} />

        <Alan id="ad-mileage" name="mileage" label="Kilometre" defaultValue={String(arac.mileage)} type="number" />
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

      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* Sol: Aracı Sil */}
        <button
          type="button"
          disabled={silBeklemede}
          onClick={() => {
            if (!window.confirm("Bu aracı ve tüm parçalarını silmek istediğinize emin misiniz?"))
              return;
            startSilTransition(async () => {
              await aracSil(arac.id);
            });
          }}
          className="rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60"
        >
          {silBeklemede ? "Siliniyor..." : "Aracı Sil"}
        </button>

        {/* Sağ: Geri al + Kaydet + Kapat */}
        <div className="flex flex-wrap items-center gap-2">
          {arac.pricedAt && (
            <button
              type="button"
              disabled={geriBeklemede}
              onClick={() => {
                const mesaj = arac.paidAt
                  ? "Bu araç ödemeden Fiyatlandırma'ya geri alınacak. Ödeme verileri sıfırlanır. Devam edilsin mi?"
                  : "Fiyat ve işçilik sıfırlanacak, araç fiyatlandırma aşamasında kalacak. Devam edilsin mi?";
                if (!window.confirm(mesaj)) return;
                startGeriTransition(async () => {
                  if (arac.paidAt) {
                    await araciOdemeyeGeriAl(arac.id);
                  } else {
                    await araciFiyatlandirmayaAl(arac.id);
                  }
                });
              }}
              className="rounded-lg px-3 py-2 text-sm font-semibold transition hover:opacity-80 disabled:opacity-60"
              style={{ border: "1px solid var(--theme-accent)", color: "var(--theme-accent)", background: "transparent" }}
            >
              {geriBeklemede ? "..." : "← Fiyatlandırmayı Sıfırla"}
            </button>
          )}
          <button
            type="button"
            onClick={onKapat}
            className="rounded-lg border border-zinc-200 px-4 py-2 text-sm font-semibold text-zinc-600 hover:bg-zinc-50"
          >
            Kapat
          </button>
          <button
            type="submit"
            disabled={beklemede}
            className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
          >
            {beklemede ? "Kaydediliyor..." : "Kaydet"}
          </button>
        </div>
      </div>
    </form>
  );
}

function Alan({
  id,
  name,
  label,
  defaultValue = "",
  type = "text",
}: {
  id: string;
  name: string;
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
        name={name}
        type={type}
        min={type === "number" ? 0 : undefined}
        defaultValue={defaultValue}
        required
        className={INP}
      />
    </div>
  );
}