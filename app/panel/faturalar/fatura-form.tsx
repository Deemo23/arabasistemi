"use client";

import { useActionState, useState, useRef, useEffect } from "react";
import { faturaEkle } from "@/app/actions/fatura";
import { formatPara } from "@/lib/para-format";
import Button from "@/components/ui/Button";

type Kalem = { id: number; description: string; amount: string };

const INP: React.CSSProperties = {
  borderRadius: "var(--ot-radius-sm)",
  padding: "var(--ot-space-2) var(--ot-space-3)",
  fontSize: "var(--ot-text-body-size)",
  outline: "none",
  width: "100%",
  border: "1px solid var(--ot-border-subtle)",
  background: "var(--ot-surface-sunken)",
  color: "var(--ot-text-primary)",
  fontVariantNumeric: "tabular-nums",
};

const AYRAC: React.CSSProperties = { borderTop: "1px solid var(--ot-border-subtle)" };

const LABEL: React.CSSProperties = {
  fontSize: "var(--ot-text-label-size)",
  fontWeight: 700,
  textTransform: "uppercase",
  letterSpacing: "var(--ot-text-label-spacing)",
  color: "var(--ot-text-muted)",
  display: "block",
  marginBottom: "var(--ot-space-1)",
};

export default function FaturaForm() {
  const [state, formAction, beklemede] = useActionState(faturaEkle, undefined);
  const kalemSayacRef = useRef(1);
  const [kalemler, setKalemler] = useState<Kalem[]>([{ id: 0, description: "", amount: "" }]);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.basarili) {
      formRef.current?.reset();
      setKalemler([{ id: kalemSayacRef.current++, description: "", amount: "" }]);
    }
  }, [state?.basarili]);

  const kalemEkle = () => setKalemler((k) => [...k, { id: kalemSayacRef.current++, description: "", amount: "" }]);
  const kalemSil = (id: number) => setKalemler((k) => k.filter((item) => item.id !== id));
  const kalemGuncelle = (id: number, alan: "description" | "amount", deger: string) =>
    setKalemler((k) => k.map((item) => (item.id === id ? { ...item, [alan]: deger } : item)));

  const toplam = kalemler.reduce((t, k) => {
    const val = parseFloat(k.amount.replace(",", "."));
    return t + (isNaN(val) ? 0 : val);
  }, 0);

  const kalemlerJson = JSON.stringify(
    kalemler
      .filter((k) => k.description.trim() && k.amount)
      .map((k) => ({ description: k.description.trim(), amount: parseFloat(k.amount.replace(",", ".")) }))
  );

  return (
    <form ref={formRef} action={formAction} style={{ display: "flex", flexDirection: "column", gap: 0 }}>
      <input type="hidden" name="items" value={kalemlerJson} />

      {/* ── Bölüm A: Fatura Bilgileri ── */}
      <div style={{ paddingBottom: "var(--ot-space-4)" }}>
        <p style={{ marginBottom: "var(--ot-space-3)", fontSize: "var(--ot-text-caption-size)", fontWeight: 800, textTransform: "uppercase", letterSpacing: "var(--ot-text-label-spacing)", color: "var(--ot-text-muted)" }}>
          Fatura Bilgileri
        </p>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label style={LABEL}>Faturayı Kesen <span style={{ color: "var(--ot-danger)" }}>*</span></label>
            <input name="issuer" required placeholder="Firma / Kişi adı" style={INP} />
          </div>
          <div>
            <label style={{ ...LABEL, color: "var(--ot-text-secondary)" }}>Fatura No</label>
            <input name="invoiceNo" placeholder="Opsiyonel" style={INP} />
          </div>
          <div>
            <label style={LABEL}>Fatura Tarihi <span style={{ color: "var(--ot-danger)" }}>*</span></label>
            <input
              name="date"
              type="date"
              required
              defaultValue={new Date().toISOString().slice(0, 10)}
              style={INP}
            />
          </div>
        </div>
      </div>

      {/* ── Bölüm B: Kalemler ── */}
      <div style={{ ...AYRAC, paddingTop: "var(--ot-space-4)", paddingBottom: "var(--ot-space-4)" }}>
        <p style={{ marginBottom: "var(--ot-space-3)", fontSize: "var(--ot-text-caption-size)", fontWeight: 800, textTransform: "uppercase", letterSpacing: "var(--ot-text-label-spacing)", color: "var(--ot-text-muted)" }}>
          Kalemler
        </p>
        <div style={{ overflow: "hidden", borderRadius: "var(--ot-radius-sm)", border: "1px solid var(--ot-border-subtle)" }}>
          {/* Tablo başlığı */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 160px 40px",
              padding: "var(--ot-space-2) var(--ot-space-3)",
              background: "var(--ot-surface-sunken)",
              borderBottom: "1px solid var(--ot-border-strong)",
              fontSize: "var(--ot-text-caption-size)",
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: "var(--ot-text-label-spacing)",
              color: "var(--ot-text-muted)",
            }}
          >
            <span>Kalem Açıklaması</span>
            <span style={{ textAlign: "right", paddingRight: "4px" }}>Tutar (₺)</span>
            <span />
          </div>

          {/* Kalem satırları */}
          {kalemler.map((kalem, i) => (
            <div
              key={kalem.id}
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 160px 40px",
                alignItems: "center",
                gap: "var(--ot-space-2)",
                padding: "var(--ot-space-2) var(--ot-space-2)",
                borderBottom: i < kalemler.length - 1 ? "1px solid var(--ot-border-subtle)" : "none",
              }}
            >
              <input
                type="text"
                placeholder={`Kalem ${i + 1} — örn. Yedek parça, Kira, İşçilik...`}
                value={kalem.description}
                onChange={(e) => kalemGuncelle(kalem.id, "description", e.target.value)}
                style={{ ...INP, borderRadius: "var(--ot-radius-sm)" }}
              />
              <input
                type="text"
                inputMode="decimal"
                placeholder="0.00"
                value={kalem.amount}
                onChange={(e) => kalemGuncelle(kalem.id, "amount", e.target.value.replace(/[^0-9.,]/g, ""))}
                style={{ ...INP, textAlign: "right", fontFamily: "var(--ot-font-numeric)", borderRadius: "var(--ot-radius-sm)" }}
              />
              <button
                type="button"
                onClick={() => kalemSil(kalem.id)}
                disabled={kalemler.length === 1}
                style={{
                  height: "32px",
                  width: "32px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  borderRadius: "var(--ot-radius-sm)",
                  border: "none",
                  fontSize: "0.875rem",
                  fontWeight: 700,
                  color: "var(--ot-danger)",
                  background: "color-mix(in srgb, var(--ot-danger) 8%, transparent)",
                  flexShrink: 0,
                  transition: "opacity 0.15s",
                  opacity: kalemler.length === 1 ? 0.2 : 1,
                }}
              >
                ✕
              </button>
            </div>
          ))}

          {/* + Kalem Ekle + Toplam */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 160px 40px",
              alignItems: "center",
              padding: "var(--ot-space-2) var(--ot-space-2)",
              borderTop: "1px solid var(--ot-border-subtle)",
              background: "var(--ot-surface-sunken)",
            }}
          >
            <button
              type="button"
              onClick={kalemEkle}
              style={{
                justifySelf: "start",
                borderRadius: "var(--ot-radius-sm)",
                padding: "var(--ot-space-1) var(--ot-space-3)",
                fontSize: "var(--ot-text-caption-size)",
                fontWeight: 700,
                border: "1px solid var(--ot-border-subtle)",
                color: "var(--ot-text-primary)",
                background: "transparent",
                transition: "opacity 0.15s",
              }}
            >
              + Kalem Ekle
            </button>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "2px" }}>
              <span style={{ fontSize: "9px", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.1em", color: "var(--ot-text-muted)" }}>TOPLAM</span>
              <span style={{ fontSize: "1.2rem", fontWeight: 900, lineHeight: 1, color: toplam > 0 ? "var(--ot-danger)" : "var(--ot-text-muted)", letterSpacing: "-0.02em", fontVariantNumeric: "tabular-nums" }}>
                {formatPara(toplam)}
              </span>
            </div>
            <span />
          </div>
        </div>
      </div>

      {/* ── Bölüm C: Not ── */}
      <div style={{ ...AYRAC, paddingTop: "var(--ot-space-4)", paddingBottom: "var(--ot-space-4)" }}>
        <label style={{ ...LABEL, color: "var(--ot-text-secondary)" }}>Not (opsiyonel)</label>
        <textarea
          name="note"
          rows={2}
          placeholder="Fatura hakkında not..."
          style={{
            ...INP,
            resize: "none",
            fontSize: "var(--ot-text-caption-size)",
            opacity: 0.7,
            transition: "opacity 0.15s",
          }}
          onFocus={(e) => { e.currentTarget.style.opacity = "1"; }}
          onBlur={(e) => { e.currentTarget.style.opacity = "0.7"; }}
        />
      </div>

      {/* ── Hata / başarı + kaydet ── */}
      <div style={{ ...AYRAC, paddingTop: "var(--ot-space-3)" }}>
        {state?.hata && (
          <p style={{
            marginBottom: "var(--ot-space-3)",
            borderRadius: "var(--ot-radius-sm)",
            padding: "var(--ot-space-2) var(--ot-space-4)",
            fontSize: "var(--ot-text-body-size)",
            fontWeight: 600,
            background: "color-mix(in srgb, var(--ot-danger) 10%, transparent)",
            color: "var(--ot-danger)",
          }}>
            {state.hata}
          </p>
        )}
        {state?.basarili && (
          <p style={{
            marginBottom: "var(--ot-space-3)",
            borderRadius: "var(--ot-radius-sm)",
            padding: "var(--ot-space-2) var(--ot-space-4)",
            fontSize: "var(--ot-text-body-size)",
            fontWeight: 600,
            background: "color-mix(in srgb, var(--ot-success) 10%, transparent)",
            color: "var(--ot-success)",
          }}>
            ✓ Fatura kaydedildi
          </p>
        )}

        {/* Tek brand (sarı) kullanımı bu sayfada — kaydet butonu */}
        <Button
          type="submit"
          variant="primary"
          size="lg"
          loading={beklemede}
          fullWidth
        >
          {beklemede ? "Kaydediliyor..." : `Faturayı Kaydet — ${formatPara(toplam)}`}
        </Button>
      </div>
    </form>
  );
}