"use client";

import { useState, useActionState, useTransition } from "react";
import Link from "next/link";
import { tarihSaatYaz } from "@/lib/tarih";
import { formatPara } from "@/lib/para-format";
import { tedarikciBorcOde, tedarikciGuncelle, tedarikciSil } from "@/app/actions/tedarikciler";

const INP_S: React.CSSProperties = {
  border: "1px solid var(--ot-border-subtle)",
  background: "var(--ot-surface-sunken)",
  color: "var(--ot-text-primary)",
  borderRadius: "var(--ot-radius-sm)",
  padding: "8px 12px",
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

type TedarikciInfo = {
  id: string; name: string; phone: string | null; email: string | null; address: string | null; note: string | null;
};
type StokAlimi = { id: string; name: string; brand: string | null; quantity: number; buyPrice: number; invoiceNo: string | null; purchasedAt: string; };
type StokDisiParca = { id: string; name: string; quantity: number; buyPrice: number; vehiclePlate: string | null; vehicleId: string | null; vehiclePaidAt: string | null; createdAt: string; };
type Odeme = { id: string; amount: number; type: string; note: string | null; vehicleId: string | null; vehiclePlate: string | null; createdAt: string; };

export default function TedarikciDetayIstemci({
  tedarikciId, tedarikci, stokAlimlari, stokDisiParcalar, odemeler,
}: {
  tedarikciId: string;
  tedarikci: TedarikciInfo;
  stokAlimlari: StokAlimi[];
  stokDisiParcalar: StokDisiParca[];
  odemeler: Odeme[];
}) {
  const [aktifSekme, setAktifSekme] = useState<"alimlar" | "parcalar" | "odemeler">("alimlar");
  const [borcOdeAcik, setBorcOdeAcik] = useState(false);
  const [duzenleAcik, setDuzenleAcik] = useState(false);

  const borcAction = tedarikciBorcOde.bind(null, tedarikciId);
  const [state, formAction, beklemede] = useActionState(borcAction, undefined);

  const guncelleAction = tedarikciGuncelle.bind(null, tedarikciId);
  const [guncelleState, guncelleFormAction, guncelleBekling] = useActionState(guncelleAction, undefined);
  const [silBekliyor, startSil] = useTransition();

  const SEKME_LABELS = {
    alimlar:  `Stok Alımları (${stokAlimlari.length})`,
    parcalar: `Stok Dışı Parçalar (${stokDisiParcalar.length})`,
    odemeler: `Ödemeler (${odemeler.length})`,
  };

  return (
    <div className="flex flex-col" style={{ gap: "var(--ot-space-4)" }}>
      {/* Başlık kutucuğu */}
      <div
        className="rounded-2xl p-5"
        style={{ border: "1px solid var(--ot-border-subtle)", background: "var(--ot-surface-raised)", boxShadow: "var(--ot-shadow-sm)" }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h1 style={{ fontSize: "var(--ot-text-heading-size)", fontWeight: "var(--ot-text-heading-weight)" as React.CSSProperties["fontWeight"], color: "var(--ot-text-primary)" }}>
              {tedarikci.name}
            </h1>
            <div className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5" style={{ fontSize: "var(--ot-text-body-size)", color: "var(--ot-text-secondary)" }}>
              {tedarikci.phone && <span>{tedarikci.phone}</span>}
              {tedarikci.email && <span>{tedarikci.email}</span>}
              {tedarikci.address && <span>{tedarikci.address}</span>}
            </div>
            {tedarikci.note && (
              <p className="mt-1" style={{ fontSize: "var(--ot-text-body-size)", fontStyle: "italic", color: "var(--ot-text-muted)" }}>
                {tedarikci.note}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => setDuzenleAcik((v) => !v)}
            style={{
              borderRadius: "var(--ot-radius-sm)",
              border: "1px solid var(--ot-border-strong)",
              padding: "5px 12px",
              fontSize: "var(--ot-text-label-size)",
              fontWeight: 700,
              color: "var(--ot-text-secondary)",
              background: "transparent",
              flexShrink: 0,
            }}
            className="transition hover:opacity-80"
          >
            {duzenleAcik ? "Kapat" : "Düzenle"}
          </button>
        </div>

        {duzenleAcik && (
          <div className="mt-4 pt-4" style={{ borderTop: "1px solid var(--ot-border-subtle)" }}>
            <form action={guncelleFormAction} className="flex flex-col" style={{ gap: "var(--ot-space-3)" }}>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="flex flex-col"><label style={LBL_S}>Firma / Ad <span style={{ color: "var(--ot-danger)" }}>*</span></label><input name="name" type="text" required defaultValue={tedarikci.name} style={INP_S} className="uppercase-input" /></div>
                <div className="flex flex-col"><label style={LBL_S}>Telefon</label><input name="phone" type="text" defaultValue={tedarikci.phone ?? ""} style={INP_S} /></div>
                <div className="flex flex-col"><label style={LBL_S}>E-posta</label><input name="email" type="email" defaultValue={tedarikci.email ?? ""} style={INP_S} /></div>
                <div className="flex flex-col"><label style={LBL_S}>Adres</label><input name="address" type="text" defaultValue={tedarikci.address ?? ""} style={INP_S} className="uppercase-input" /></div>
              </div>
              <div className="flex flex-col">
                <label style={LBL_S}>Not</label>
                <textarea name="note" rows={2} defaultValue={tedarikci.note ?? ""} style={{ ...INP_S, resize: "none" }} className="uppercase-input" />
              </div>
              {guncelleState?.hata && <p style={{ borderRadius: "var(--ot-radius-sm)", padding: "8px 12px", background: "var(--ot-danger-subtle)", color: "var(--ot-danger)", fontSize: "var(--ot-text-label-size)", fontWeight: 600 }}>{guncelleState.hata}</p>}
              {guncelleState?.basarili && <p style={{ borderRadius: "var(--ot-radius-sm)", padding: "8px 12px", background: "var(--ot-success-subtle)", color: "var(--ot-success)", fontSize: "var(--ot-text-label-size)", fontWeight: 600 }}>✓ Kaydedildi.</p>}
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <button type="button" disabled={silBekliyor} onClick={() => { if (!window.confirm("Bu tedarikçiyi silmek istediğinize emin misiniz?")) return; startSil(async () => { await tedarikciSil(tedarikciId); }); }}
                  style={{ borderRadius: "var(--ot-radius-sm)", border: "1px solid var(--ot-danger)", color: "var(--ot-danger)", background: "transparent", padding: "6px 14px", fontSize: "var(--ot-text-label-size)", fontWeight: 700, opacity: silBekliyor ? 0.6 : 1 }}
                  className="transition hover:opacity-80">{silBekliyor ? "Siliniyor..." : "Tedarikçiyi Sil"}</button>
                <button type="submit" disabled={guncelleBekling}
                  style={{ borderRadius: "var(--ot-radius-sm)", background: "var(--ot-brand)", color: "var(--ot-brand-text)", padding: "6px 18px", fontSize: "var(--ot-text-label-size)", fontWeight: 800, opacity: guncelleBekling ? 0.6 : 1 }}
                  className="transition hover:opacity-90">{guncelleBekling ? "Kaydediliyor..." : "Kaydet"}</button>
              </div>
            </form>
          </div>
        )}
      </div>

      {/* Sekme başlıkları */}
      <div className="flex gap-1 rounded-xl p-1" style={{ background: "var(--ot-surface-sunken)", border: "1px solid var(--ot-border-subtle)" }}>
        {(["alimlar", "parcalar", "odemeler"] as const).map((sekme) => (
          <button key={sekme} type="button" onClick={() => setAktifSekme(sekme)}
            className="flex-1 rounded-lg px-3 py-1.5 text-xs font-bold transition-all"
            style={{
              background: aktifSekme === sekme ? "var(--ot-brand)" : "transparent",
              color: aktifSekme === sekme ? "var(--ot-brand-text)" : "var(--ot-text-muted)",
            }}
          >
            {SEKME_LABELS[sekme]}
          </button>
        ))}
      </div>

      {/* Stok Alımları */}
      {aktifSekme === "alimlar" && (
        <div className="overflow-hidden rounded-2xl" style={{ border: "1px solid var(--ot-border-subtle)", background: "var(--ot-surface-raised)", boxShadow: "var(--ot-shadow-sm)" }}>
          {stokAlimlari.length === 0 ? (
            <p className="p-6 text-center" style={{ fontSize: "var(--ot-text-body-size)", color: "var(--ot-text-muted)" }}>Stok alımı bulunamadı.</p>
          ) : (
            <ul className="flex flex-col">
              {stokAlimlari.map((a, i) => (
                <li key={a.id} className="flex items-center justify-between gap-3 px-4 py-3"
                  style={{ borderBottom: i < stokAlimlari.length - 1 ? "1px solid var(--ot-border-subtle)" : undefined }}>
                  <div className="min-w-0 flex-1">
                    <p style={{ fontSize: "var(--ot-text-body-size)", fontWeight: 600, color: "var(--ot-text-primary)" }}>{a.name}{a.brand && <span style={{ fontWeight: 400, color: "var(--ot-text-muted)", marginLeft: "6px" }}>{a.brand}</span>}</p>
                    <p style={{ fontSize: "var(--ot-text-caption-size)", color: "var(--ot-text-secondary)" }}>{a.quantity} adet · {formatPara(a.buyPrice)} alış{a.invoiceNo && ` · Fatura: ${a.invoiceNo}`}</p>
                    <p style={{ fontSize: "var(--ot-text-caption-size)", color: "var(--ot-text-muted)", fontVariantNumeric: "tabular-nums" }}>{tarihSaatYaz(a.purchasedAt)}</p>
                  </div>
                  <span style={{ fontSize: "var(--ot-text-body-size)", fontWeight: 800, fontVariantNumeric: "tabular-nums", color: "var(--ot-danger)", whiteSpace: "nowrap" }}>{formatPara(a.buyPrice * a.quantity)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Stok Dışı Parçalar */}
      {aktifSekme === "parcalar" && (
        <div className="overflow-hidden rounded-2xl" style={{ border: "1px solid var(--ot-border-subtle)", background: "var(--ot-surface-raised)", boxShadow: "var(--ot-shadow-sm)" }}>
          {stokDisiParcalar.length === 0 ? (
            <p className="p-6 text-center" style={{ fontSize: "var(--ot-text-body-size)", color: "var(--ot-text-muted)" }}>Stok dışı parça bulunamadı.</p>
          ) : (
            <ul className="flex flex-col">
              {stokDisiParcalar.map((p, i) => (
                <li key={p.id} className="flex items-center justify-between gap-3 px-4 py-3"
                  style={{ borderBottom: i < stokDisiParcalar.length - 1 ? "1px solid var(--ot-border-subtle)" : undefined }}>
                  <div className="min-w-0 flex-1">
                    <p style={{ fontSize: "var(--ot-text-body-size)", fontWeight: 600, color: "var(--ot-text-primary)" }}>{p.name}</p>
                    <p style={{ fontSize: "var(--ot-text-caption-size)", color: "var(--ot-text-secondary)" }}>
                      {p.quantity} adet · {formatPara(p.buyPrice)} alış
                      {p.vehiclePlate && (<> · {p.vehicleId ? <Link href={`/panel/tamamlanan-araclar/${p.vehicleId}`} style={{ fontWeight: 700, color: "var(--ot-brand)" }} className="hover:underline">{p.vehiclePlate}</Link> : <span style={{ fontWeight: 600 }}>{p.vehiclePlate}</span>}{p.vehiclePaidAt && <span style={{ color: "var(--ot-success)", marginLeft: "4px" }}>(tamamlandı)</span>}</>)}
                    </p>
                    <p style={{ fontSize: "var(--ot-text-caption-size)", color: "var(--ot-text-muted)", fontVariantNumeric: "tabular-nums" }}>{tarihSaatYaz(p.createdAt)}</p>
                  </div>
                  <span style={{ fontSize: "var(--ot-text-body-size)", fontWeight: 800, fontVariantNumeric: "tabular-nums", color: "var(--ot-danger)", whiteSpace: "nowrap" }}>{formatPara(p.buyPrice * p.quantity)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Ödemeler */}
      {aktifSekme === "odemeler" && (
        <div className="overflow-hidden rounded-2xl" style={{ border: "1px solid var(--ot-border-subtle)", background: "var(--ot-surface-raised)", boxShadow: "var(--ot-shadow-sm)" }}>
          {odemeler.length === 0 ? (
            <p className="p-6 text-center" style={{ fontSize: "var(--ot-text-body-size)", color: "var(--ot-text-muted)" }}>Henüz ödeme yapılmamış.</p>
          ) : (
            <ul className="flex flex-col">
              {odemeler.map((o, i) => (
                <li key={o.id} className="flex items-center justify-between gap-3 px-4 py-3"
                  style={{ borderBottom: i < odemeler.length - 1 ? "1px solid var(--ot-border-subtle)" : undefined }}>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span style={{ borderRadius: "var(--ot-radius-sm)", padding: "1px 7px", fontSize: "10px", fontWeight: 800, background: o.type === "POS" ? "var(--ot-brand-subtle)" : "var(--ot-success-subtle)", color: o.type === "POS" ? "var(--ot-brand)" : "var(--ot-success)" }}>
                        {o.type === "POS" ? "POS" : "Manuel"}
                      </span>
                      <span style={{ fontSize: "var(--ot-text-body-size)", fontWeight: 700, color: "var(--ot-text-primary)", fontVariantNumeric: "tabular-nums" }}>{formatPara(o.amount)}</span>
                    </div>
                    {o.note && <p style={{ fontSize: "var(--ot-text-caption-size)", color: "var(--ot-text-secondary)" }}>{o.note}</p>}
                    {o.vehiclePlate && o.vehicleId && <p style={{ fontSize: "var(--ot-text-caption-size)", color: "var(--ot-text-secondary)" }}>Araç: <Link href={`/panel/tamamlanan-araclar/${o.vehicleId}`} style={{ fontWeight: 700, color: "var(--ot-brand)" }} className="hover:underline">{o.vehiclePlate}</Link></p>}
                    <p style={{ fontSize: "var(--ot-text-caption-size)", color: "var(--ot-text-muted)", fontVariantNumeric: "tabular-nums" }}>{tarihSaatYaz(o.createdAt)}</p>
                  </div>
                  <span style={{ fontSize: "var(--ot-text-body-size)", fontWeight: 800, fontVariantNumeric: "tabular-nums", color: "var(--ot-success)", whiteSpace: "nowrap" }}>+{formatPara(o.amount)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Borç Öde */}
      <div className="rounded-2xl p-4" style={{ border: "1px solid var(--ot-border-subtle)", background: "var(--ot-surface-raised)", boxShadow: "var(--ot-shadow-sm)" }}>
        <div className="flex items-center justify-between">
          <p style={{ fontSize: "var(--ot-text-body-size)", fontWeight: 700, color: "var(--ot-text-primary)" }}>Manuel Borç Öde</p>
          <button type="button" onClick={() => setBorcOdeAcik((v) => !v)}
            style={{ borderRadius: "var(--ot-radius-sm)", background: "var(--ot-brand)", color: "var(--ot-brand-text)", padding: "5px 14px", fontSize: "var(--ot-text-label-size)", fontWeight: 800 }}
            className="transition hover:opacity-90"
          >
            {borcOdeAcik ? "Kapat" : "+ Ödeme Ekle"}
          </button>
        </div>

        {borcOdeAcik && (
          <form action={formAction} className="mt-3 flex flex-col" style={{ gap: "var(--ot-space-3)" }}>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col">
                <label htmlFor="bp-amount" style={LBL_S}>Tutar (₺) <span style={{ color: "var(--ot-danger)" }}>*</span></label>
                <input id="bp-amount" name="amount" type="number" min={0.01} step="0.01" placeholder="örn: 500" required style={{ ...INP_S, fontVariantNumeric: "tabular-nums" }} />
              </div>
              <div className="flex flex-col">
                <label htmlFor="bp-note" style={LBL_S}>Not <span style={{ fontWeight: 400, color: "var(--ot-text-muted)" }}>(isteğe bağlı)</span></label>
                <input id="bp-note" name="note" type="text" placeholder="Nakit, EFT, vb." style={INP_S} />
              </div>
            </div>
            {state?.hata && <p style={{ borderRadius: "var(--ot-radius-sm)", padding: "8px 12px", background: "var(--ot-danger-subtle)", color: "var(--ot-danger)", fontSize: "var(--ot-text-label-size)", fontWeight: 600 }}>{state.hata}</p>}
            {state?.basarili && <p style={{ borderRadius: "var(--ot-radius-sm)", padding: "8px 12px", background: "var(--ot-success-subtle)", color: "var(--ot-success)", fontSize: "var(--ot-text-label-size)", fontWeight: 600 }}>✓ Ödeme kaydedildi.</p>}
            <button type="submit" disabled={beklemede}
              style={{ borderRadius: "var(--ot-radius-sm)", background: "var(--ot-brand)", color: "var(--ot-brand-text)", padding: "8px 0", fontSize: "var(--ot-text-body-size)", fontWeight: 900, opacity: beklemede ? 0.6 : 1 }}
              className="w-full transition hover:opacity-90 disabled:cursor-not-allowed"
            >{beklemede ? "Kaydediliyor..." : "Ödemeyi Kaydet"}</button>
          </form>
        )}
      </div>
    </div>
  );
}