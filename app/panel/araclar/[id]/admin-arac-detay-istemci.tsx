"use client";

import { useState, useTransition, useActionState } from "react";
import { useRouter } from "next/navigation";
import { aracGuncelle, aracSil, aracBitir, araciOdemeyeGeriAl, araciFiyatlandirmayaAl, aracNotGuncelle } from "@/app/actions/araclar";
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

const INP_S: React.CSSProperties = {
  border: "1px solid var(--ot-border-subtle)",
  background: "var(--ot-surface-sunken)",
  color: "var(--ot-text-primary)",
  borderRadius: "var(--ot-radius-sm)",
  padding: "7px 12px",
  fontSize: "var(--ot-text-body-size)",
  outline: "none",
  width: "100%",
};

const LBL_S: React.CSSProperties = {
  fontSize: "var(--ot-text-label-size)",
  fontWeight: 700,
  color: "var(--ot-text-secondary)",
  marginBottom: "4px",
  display: "block",
};

/* Aşama rozetini token'dan çöz */
function AsamaRozet({ cls, label }: { cls: string; label: string }) {
  const style: React.CSSProperties = (() => {
    if (cls === "warning") return { background: "var(--ot-warning-subtle)", color: "var(--ot-warning)", border: "1px solid var(--ot-warning)" };
    if (cls === "brand")   return { background: "var(--ot-brand-subtle)",   color: "var(--ot-brand)",   border: "1px solid var(--ot-brand)" };
    if (cls === "success") return { background: "var(--ot-success-subtle)", color: "var(--ot-success)", border: "1px solid var(--ot-success)" };
    return { background: "var(--ot-surface-overlay)", color: "var(--ot-text-muted)", border: "1px solid var(--ot-border-subtle)" };
  })();
  return (
    <span style={{ ...style, borderRadius: "var(--ot-radius-sm)", padding: "2px 10px", fontSize: "11px", fontWeight: 800, whiteSpace: "nowrap" }}>
      {label}
    </span>
  );
}

export default function AdminAracDetayIstemci({
  arac,
  ustalar,
  stoklar,
  tedarikciler,
  asamaRozet,
  gizle = false,
  duzenleGizle = false,
}: {
  arac: Arac;
  ustalar: { id: string; name: string; email: string }[];
  stoklar: Stok[];
  tedarikciler: { id: string; name: string }[];
  asamaRozet: { label: string; cls: string };
  gizle?: boolean;
  duzenleGizle?: boolean;
}) {
  const [duzenleAcik, setDuzenleAcik] = useState(false);
  const [parcaFormAcik, setParcaFormAcik] = useState(false);
  const [sonEklenenId, setSonEklenenId] = useState<string | null>(null);

  return (
    <>
      {/* ── Bilgi paneli ─────────────────────────────────────────── */}
      <div
        className="rounded-2xl p-4"
        style={{
          border: "1px solid var(--ot-border-subtle)",
          background: "var(--ot-surface-raised)",
          boxShadow: "var(--ot-shadow-sm)",
        }}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1
              style={{
                fontSize: "var(--ot-text-heading-size)",
                fontWeight: "var(--ot-text-heading-weight)" as React.CSSProperties["fontWeight"],
                color: "var(--ot-text-primary)",
                fontVariantNumeric: "tabular-nums",
                letterSpacing: "0.04em",
              }}
            >
              {arac.plate}
            </h1>
            <p style={{ marginTop: "2px", fontSize: "var(--ot-text-body-size)", color: "var(--ot-text-secondary)" }}>
              {arac.brand} {arac.model} · {arac.customerName}
              {arac.customerPhone && (
                <span style={{ color: "var(--ot-text-muted)", marginLeft: "6px" }}>· {arac.customerPhone}</span>
              )}
            </p>
            <p style={{ marginTop: "4px", fontSize: "var(--ot-text-caption-size)", color: "var(--ot-text-muted)" }}>
              {arac.ustAdi} · {arac.kayitTarihi}
            </p>
            {arac.note && (
              <div
                className="mt-2 flex items-start gap-1.5 rounded-lg px-2.5 py-1.5"
                style={{
                  background: "var(--ot-brand-subtle)",
                  border: "1px solid color-mix(in srgb, var(--ot-brand) 30%, transparent)",
                }}
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--ot-brand)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginTop: "2px", flexShrink: 0 }}>
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>
                </svg>
                <p style={{ fontSize: "var(--ot-text-caption-size)", fontWeight: 500, fontStyle: "italic", color: "var(--ot-text-primary)" }}>
                  {arac.note}
                </p>
              </div>
            )}
            {(arac.finishedAt || arac.pricedAt || arac.paidAt) && (
              <p className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5" style={{ fontSize: "11px", color: "var(--ot-text-muted)" }}>
                {arac.finishedAt && <span>Bitirildi: {tarihSaatYaz(arac.finishedAt)}</span>}
                {arac.pricedAt  && <span>Fiyatlandırıldı: {tarihSaatYaz(arac.pricedAt)}</span>}
                {arac.paidAt    && <span>Ödeme: {tarihSaatYaz(arac.paidAt)}</span>}
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <AsamaRozet cls={asamaRozet.cls} label={asamaRozet.label} />
            {!duzenleGizle && (
              <button
                type="button"
                onClick={() => { setDuzenleAcik((v) => !v); setParcaFormAcik(false); }}
                style={{
                  borderRadius: "var(--ot-radius-sm)",
                  border: "1px solid var(--ot-border-strong)",
                  padding: "5px 12px",
                  fontSize: "var(--ot-text-label-size)",
                  fontWeight: 700,
                  color: "var(--ot-text-secondary)",
                  background: "transparent",
                }}
              >
                {duzenleAcik ? "Kapat" : "Düzenle"}
              </button>
            )}
          </div>
        </div>

        {/* ── Düzenle paneli ──────────────────────────────────────── */}
        {!duzenleGizle && duzenleAcik && (
          <div
            className="mt-4 pt-4"
            style={{ borderTop: "1px solid var(--ot-border-subtle)" }}
          >
            <AdminDuzenleForm
              arac={arac}
              ustalar={ustalar}
              onKapat={() => setDuzenleAcik(false)}
            />
          </div>
        )}
      </div>

      {/* ── Parça ekle butonu / formu — ödeme/tamamlandı aşamasında gizli */}
      {!gizle && (
        <>
          {parcaFormAcik ? (
            <div
              className="rounded-2xl p-4"
              style={{
                border: "1px solid var(--ot-border-subtle)",
                background: "var(--ot-surface-raised)",
                boxShadow: "var(--ot-shadow-sm)",
              }}
            >
              <div className="mb-3 flex items-center justify-between">
                <h2 style={{ fontSize: "var(--ot-text-body-size)", fontWeight: 700, color: "var(--ot-text-primary)" }}>
                  Parça Ekle
                </h2>
                <button
                  type="button"
                  onClick={() => setParcaFormAcik(false)}
                  style={{ fontSize: "var(--ot-text-label-size)", fontWeight: 600, color: "var(--ot-text-muted)", background: "transparent", border: "none" }}
                >
                  Kapat
                </button>
              </div>
              <ParcaEkleForm
                aracId={arac.id}
                stoklar={stoklar}
                tedarikciler={tedarikciler}
                mod="basit"
                onBasari={() => { setParcaFormAcik(false); setSonEklenenId("yeni"); }}
              />
            </div>
          ) : (
            <button
              type="button"
              onClick={() => { setParcaFormAcik(true); setDuzenleAcik(false); setSonEklenenId(null); }}
              className="w-full rounded-2xl py-5 transition-colors"
              style={{
                border: "2px dashed var(--ot-brand)",
                background: "var(--ot-surface-raised)",
                fontSize: "var(--ot-text-body-size)",
                fontWeight: 900,
                color: "var(--ot-text-primary)",
              }}
            >
              + Parça Ekle
            </button>
          )}

          {/* Son eklenen parça bildirimi */}
          {sonEklenenId === "yeni" && !parcaFormAcik && (
            <div
              className="rounded-2xl px-4 py-3"
              style={{
                border: "1px solid var(--ot-success)",
                background: "var(--ot-success-subtle)",
                fontSize: "var(--ot-text-body-size)",
                fontWeight: 600,
                color: "var(--ot-success)",
              }}
            >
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
        if (!window.confirm("Bu aracı bitirmek ve fiyatlandırmaya göndermek istediğinize emin misiniz?")) return;
        startTransition(async () => { await aracBitir(aracId); router.push("/panel/araclar"); });
      }}
      className="w-full rounded-2xl py-4 transition-all active:scale-[0.98]"
      style={{
        background: "var(--ot-text-primary)",
        color: "var(--ot-surface-base)",
        fontSize: "1.1rem",
        fontWeight: 900,
        letterSpacing: "0.04em",
        boxShadow: "var(--ot-shadow-md)",
        opacity: beklemede ? 0.6 : 1,
        cursor: beklemede ? "not-allowed" : "pointer",
      }}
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
    <form action={formAction} className="flex flex-col" style={{ gap: "var(--ot-space-3)" }}>
      {/* Usta seçimi */}
      {ustalar.length > 0 && (
        <div className="flex flex-col">
          <label htmlFor="ad-mechanicId" style={LBL_S}>Sorumlu usta</label>
          <select id="ad-mechanicId" name="mechanicId" defaultValue={arac.createdById} required style={INP_S}>
            {ustalar.map((u) => (
              <option key={u.id} value={u.id}>{u.name} ({u.email})</option>
            ))}
          </select>
        </div>
      )}

      <input type="hidden" name="status" value={arac.status} />

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col">
          <label htmlFor="ad-plate" style={LBL_S}>Plaka</label>
          <input
            id="ad-plate" name="plate" type="text" required autoComplete="off"
            value={plaka}
            onChange={(e) => setPlaka(formatPlaka(e.target.value))}
            style={{ ...INP_S, fontFamily: "monospace", letterSpacing: "0.1em" }}
            className="uppercase"
          />
        </div>

        <Alan id="ad-customerName" name="customerName" label="Müşteri" defaultValue={arac.customerName} />

        <div className="flex flex-col">
          <label htmlFor="ad-customerPhone" style={LBL_S}>
            Telefon <span style={{ fontWeight: 400, color: "var(--ot-text-muted)" }}>(isteğe bağlı)</span>
          </label>
          <input
            id="ad-customerPhone" name="customerPhone" type="text" inputMode="numeric"
            placeholder="(5__) ___ __ __"
            value={telefon}
            onChange={(e) => setTelefon(formatTelefon(e.target.value))}
            style={{ ...INP_S, fontFamily: "monospace", letterSpacing: "0.05em" }}
          />
        </div>

        <Alan id="ad-brand"   name="brand"   label="Marka"     defaultValue={arac.brand} />
        <Alan id="ad-model"   name="model"   label="Model"     defaultValue={arac.model} />
        <Alan id="ad-mileage" name="mileage" label="Kilometre" defaultValue={String(arac.mileage)} type="number" />
      </div>

      {state?.hata && (
        <p style={{ borderRadius: "var(--ot-radius-sm)", padding: "8px 12px", background: "var(--ot-danger-subtle)", color: "var(--ot-danger)", fontSize: "var(--ot-text-body-size)", fontWeight: 600 }}>
          {state.hata}
        </p>
      )}
      {state?.basarili && (
        <p style={{ borderRadius: "var(--ot-radius-sm)", padding: "8px 12px", background: "var(--ot-success-subtle)", color: "var(--ot-success)", fontSize: "var(--ot-text-body-size)", fontWeight: 600 }}>
          ✓ Kaydedildi.
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          disabled={silBeklemede}
          onClick={() => {
            if (!window.confirm("Bu aracı ve tüm parçalarını silmek istediğinize emin misiniz?")) return;
            startSilTransition(async () => { await aracSil(arac.id); });
          }}
          style={{
            borderRadius: "var(--ot-radius-sm)",
            border: "1px solid var(--ot-danger)",
            padding: "6px 14px",
            fontSize: "var(--ot-text-label-size)",
            fontWeight: 700,
            color: "var(--ot-danger)",
            background: "transparent",
            opacity: silBeklemede ? 0.6 : 1,
          }}
        >
          {silBeklemede ? "Siliniyor..." : "Aracı Sil"}
        </button>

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
                  if (arac.paidAt) await araciOdemeyeGeriAl(arac.id);
                  else await araciFiyatlandirmayaAl(arac.id);
                });
              }}
              style={{
                borderRadius: "var(--ot-radius-sm)",
                border: "1px solid var(--ot-brand)",
                padding: "6px 14px",
                fontSize: "var(--ot-text-label-size)",
                fontWeight: 700,
                color: "var(--ot-brand)",
                background: "transparent",
                opacity: geriBeklemede ? 0.6 : 1,
              }}
            >
              {geriBeklemede ? "..." : "← Fiyatlandırmayı Sıfırla"}
            </button>
          )}
          <button
            type="button"
            onClick={onKapat}
            style={{
              borderRadius: "var(--ot-radius-sm)",
              border: "1px solid var(--ot-border-strong)",
              padding: "6px 14px",
              fontSize: "var(--ot-text-label-size)",
              fontWeight: 700,
              color: "var(--ot-text-secondary)",
              background: "transparent",
            }}
          >
            Kapat
          </button>
          <button
            type="submit"
            disabled={beklemede}
            style={{
              borderRadius: "var(--ot-radius-sm)",
              background: "var(--ot-brand)",
              color: "var(--ot-brand-text)",
              padding: "6px 18px",
              fontSize: "var(--ot-text-label-size)",
              fontWeight: 800,
              opacity: beklemede ? 0.6 : 1,
            }}
          >
            {beklemede ? "Kaydediliyor..." : "Kaydet"}
          </button>
        </div>
      </div>
    </form>
  );
}

function Alan({
  id, name, label, defaultValue = "", type = "text",
}: {
  id: string; name: string; label: string; defaultValue?: string; type?: string;
}) {
  return (
    <div className="flex flex-col">
      <label htmlFor={id} style={LBL_S}>{label}</label>
      <input
        id={id} name={name} type={type}
        min={type === "number" ? 0 : undefined}
        defaultValue={defaultValue}
        required
        style={INP_S}
        className={type !== "number" ? "uppercase-input" : ""}
      />
    </div>
  );
}

/* ── Araç Not Alanı ─────────────────────────────────────────────── */
export function AracNotAlani({
  aracId,
  note,
  vurgu = false,
}: {
  aracId: string;
  note: string | null;
  vurgu?: boolean;
}) {
  const [not, setNot] = useState(note ?? "");
  const [notDurum, setNotDurum] = useState<"bos" | "kaydediliyor" | "kaydedildi">("bos");
  const [, startTransition] = useTransition();

  function notKaydet(yeniNot: string) {
    setNotDurum("kaydediliyor");
    startTransition(async () => {
      await aracNotGuncelle(aracId, yeniNot);
      setNotDurum("kaydedildi");
      setTimeout(() => setNotDurum("bos"), 2000);
    });
  }

  const textareaStyle: React.CSSProperties = {
    width: "100%",
    resize: "none",
    borderRadius: "var(--ot-radius-sm)",
    padding: "10px 14px",
    fontSize: "var(--ot-text-body-size)",
    outline: "none",
    transition: "border-color 0.15s",
    color: "var(--ot-text-primary)",
  };

  if (vurgu) {
    return (
      <div
        className="rounded-2xl p-4"
        style={{
          background: "var(--ot-brand-subtle)",
          border: "2px solid color-mix(in srgb, var(--ot-brand) 40%, transparent)",
          boxShadow: "var(--ot-shadow-sm)",
        }}
      >
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--ot-brand)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>
            </svg>
            <label
              style={{
                fontSize: "var(--ot-text-label-size)",
                fontWeight: 900,
                textTransform: "uppercase",
                letterSpacing: "var(--ot-text-label-spacing)",
                color: "var(--ot-brand)",
              }}
            >
              Araç Notu
            </label>
          </div>
          {notDurum === "kaydediliyor" && (
            <span style={{ fontSize: "var(--ot-text-caption-size)", color: "var(--ot-text-muted)" }}>Kaydediliyor...</span>
          )}
          {notDurum === "kaydedildi" && (
            <span style={{ fontSize: "var(--ot-text-caption-size)", fontWeight: 600, color: "var(--ot-brand)" }}>✓ Kaydedildi</span>
          )}
        </div>
        <textarea
          value={not}
          onChange={(e) => { setNot(e.target.value); setNotDurum("bos"); }}
          onBlur={(e) => { if (e.target.value !== (note ?? "")) notKaydet(e.target.value); }}
          rows={3}
          placeholder="Yapılan işlemler, müşteri talepleri, dikkat edilecek noktalar..."
          style={{
            ...textareaStyle,
            background: "var(--ot-surface-raised)",
            border: "1px solid color-mix(in srgb, var(--ot-brand) 30%, transparent)",
          }}
        />
      </div>
    );
  }

  return (
    <div
      className="rounded-2xl p-4"
      style={{
        background: "var(--ot-surface-raised)",
        border: "1px solid var(--ot-border-subtle)",
        boxShadow: "var(--ot-shadow-sm)",
      }}
    >
      <div className="flex items-center justify-between mb-2">
        <label style={{ fontSize: "var(--ot-text-body-size)", fontWeight: 700, color: "var(--ot-text-primary)" }}>
          Not
        </label>
        {notDurum === "kaydediliyor" && (
          <span style={{ fontSize: "var(--ot-text-caption-size)", color: "var(--ot-text-muted)" }}>Kaydediliyor...</span>
        )}
        {notDurum === "kaydedildi" && (
          <span style={{ fontSize: "var(--ot-text-caption-size)", fontWeight: 600, color: "var(--ot-brand)" }}>✓ Kaydedildi</span>
        )}
      </div>
      <textarea
        value={not}
        onChange={(e) => { setNot(e.target.value); setNotDurum("bos"); }}
        onBlur={(e) => { if (e.target.value !== (note ?? "")) notKaydet(e.target.value); }}
        rows={3}
        placeholder="Yapılan işlemler, müşteri talepleri, dikkat edilecek noktalar..."
        style={{
          ...textareaStyle,
          background: "var(--ot-surface-sunken)",
          border: "1px solid var(--ot-border-subtle)",
        }}
      />
    </div>
  );
}