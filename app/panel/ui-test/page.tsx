import React from "react";
import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import StatCard from "@/components/ui/StatCard";
import MoneyValue from "@/components/ui/MoneyValue";
import Button from "@/components/ui/Button";
import FormField from "@/components/ui/FormField";
import DataTable, { DataColumn } from "@/components/ui/DataTable";
import SectionHeader from "@/components/ui/SectionHeader";
import EmptyState from "@/components/ui/EmptyState";

/* Örnek veri */
type Row = { id: string; ad: string; tutar: number; durum: string };
const ornek: Row[] = [
  { id: "1", ad: "Hava Filtresi",   tutar: 480,  durum: "Aktif" },
  { id: "2", ad: "Yağ Filtresi",    tutar: 280,  durum: "Aktif" },
  { id: "3", ad: "Polen Filtresi",  tutar: 320,  durum: "Düşük" },
];
const kolonlar: DataColumn<Row>[] = [
  { key: "ad",    header: "Ürün",   render: (r) => r.ad },
  { key: "tutar", header: "Satış",  align: "right", render: (r) => <MoneyValue amount={r.tutar} semantics="income" /> },
  { key: "durum", header: "Durum",  align: "center", render: (r) => (
    <Badge variant={r.durum === "Düşük" ? "warning" : "success"} label={r.durum} icon={r.durum === "Düşük" ? "warning" : "check"} />
  )},
];

/* Kısım başlığı yardımcısı */
const H = ({ children }: { children: string }) => (
  <h2 style={{ fontSize: "0.7rem", fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--ot-text-muted)", marginTop: "2.5rem", marginBottom: "0.75rem", borderBottom: "1px solid var(--ot-border-subtle)", paddingBottom: "0.4rem" }}>
    {children}
  </h2>
);

export default function UiTestPage() {
  return (
    <div style={{ maxWidth: "900px", margin: "0 auto", padding: "2rem 1.5rem", color: "var(--ot-text-primary)" }}>
      <div style={{ marginBottom: "2rem" }}>
        <h1 style={{ fontSize: "1.5rem", fontWeight: 900, marginBottom: "0.25rem" }}>UI Bileşen Galerisi</h1>
        <p style={{ fontSize: "0.75rem", color: "var(--ot-text-muted)" }}>Geçici sayfa — Aşama 3 bitince silinecek.</p>
      </div>

      {/* ── 1. CARD ── */}
      <H>1. Card — 4 Varyant</H>
      <div className="grid grid-cols-2 gap-4">
        <Card variant="default">
          <p style={{ fontSize: "0.75rem", color: "var(--ot-text-muted)", marginBottom: "4px" }}>default</p>
          <p>Standart kart. Çoğu içerik için.</p>
        </Card>
        <Card variant="raised">
          <p style={{ fontSize: "0.75rem", color: "var(--ot-text-muted)", marginBottom: "4px" }}>raised</p>
          <p>Öne çıkan kart. Net Kâr, özet kartları.</p>
        </Card>
        <Card variant="muted" padding="md">
          <p style={{ fontSize: "0.75rem", color: "var(--ot-text-muted)", marginBottom: "4px" }}>muted</p>
          <p>Sıfır değer, pasif veri.</p>
        </Card>
        <Card variant="interactive">
          <p style={{ fontSize: "0.75rem", color: "var(--ot-text-muted)", marginBottom: "4px" }}>interactive</p>
          <p>Hover ile yükselen tıklanabilir kart.</p>
        </Card>
      </div>

      {/* ── 2. BADGE ── */}
      <H>2. Badge — Status / Payment / Count</H>
      <div className="flex flex-wrap gap-2">
        <Badge variant="success" icon="check" label="Tamamlandı" />
        <Badge variant="warning" icon="clock" label="Bekliyor" />
        <Badge variant="danger"  icon="warning" label="Eksik Ödeme" />
        <Badge variant="info"   label="Bilgi" />
        <Badge variant="muted"  label="Pasif" />
        <Badge variant="brand"  icon="check" label="Aktif Menü" />
      </div>
      <div className="flex flex-wrap gap-2" style={{ marginTop: "0.5rem" }}>
        <Badge variant="payment" paymentMethod="NAKIT" />
        <Badge variant="payment" paymentMethod="HAVALE" />
        <Badge variant="payment" paymentMethod="KREDI_KARTI" />
        <Badge variant="payment" paymentMethod="FATURA" />
        <Badge variant="payment" paymentMethod="ACIK_HESAP" />
      </div>
      <div className="flex flex-wrap gap-2" style={{ marginTop: "0.5rem" }}>
        <Badge variant="muted" icon="count" count={2} label="2 ziyaret" />
        <Badge variant="muted" icon="count" count={7} label="7 servis" />
      </div>

      {/* ── 3. STATCARD ── */}
      <H>3. StatCard — Sıfır / Dolu / Renk Şemaları</H>
      <div className="grid grid-cols-3 gap-4">
        <StatCard label="İşçilik" value="₺3.400" numericValue={3400} description="2 araçtan" colorScheme="default" />
        <StatCard label="Brüt Kâr" value="₺7.600" numericValue={7600} description="Tahsilat toplamı" colorScheme="brand" />
        <StatCard label="Gider" value="₺0" numericValue={0} description="Kayıtlı fatura yok" colorScheme="danger" />
        <StatCard label="Net Kâr" value="₺7.600" numericValue={7600} colorScheme="brand" />
        <StatCard label="Düşük Stok" value="3" numericValue={3} description="Ürün" colorScheme="warning" />
        <StatCard label="Tamamlanan" value="0" numericValue={0} description="Bu ay" colorScheme="success" />
      </div>

      {/* ── 4. MONEYVALUE ── */}
      <H>4. MoneyValue — Semantik / Boyut / Sıfır</H>
      <div className="flex flex-wrap items-end gap-6">
        <div>
          <p style={{ fontSize: "0.625rem", color: "var(--ot-text-muted)" }}>income · display</p>
          <MoneyValue amount={7500} semantics="income" size="display" />
        </div>
        <div>
          <p style={{ fontSize: "0.625rem", color: "var(--ot-text-muted)" }}>expense · lg</p>
          <MoneyValue amount={1300} semantics="expense" size="lg" />
        </div>
        <div>
          <p style={{ fontSize: "0.625rem", color: "var(--ot-text-muted)" }}>brand · lg</p>
          <MoneyValue amount={6200} semantics="brand" size="lg" />
        </div>
        <div>
          <p style={{ fontSize: "0.625rem", color: "var(--ot-text-muted)" }}>neutral · md</p>
          <MoneyValue amount={480} semantics="neutral" size="md" />
        </div>
        <div>
          <p style={{ fontSize: "0.625rem", color: "var(--ot-text-muted)" }}>sıfır + dimZero</p>
          <MoneyValue amount={0} dimZero size="lg" />
        </div>
        <div>
          <p style={{ fontSize: "0.625rem", color: "var(--ot-text-muted)" }}>negatif · md</p>
          <MoneyValue amount={-200} semantics="expense" size="md" />
        </div>
      </div>
      <p style={{ fontSize: "0.625rem", color: "var(--ot-text-muted)", marginTop: "0.5rem" }}>
        Tüm değerler tabular-nums — alt alta hizalanır. Format: ₺1.500 (ondalık yok).
      </p>

      {/* ── 5. BUTTON ── */}
      <H>5. Button — 4 Varyant × 3 Boyut</H>
      {(["primary", "secondary", "ghost", "danger"] as const).map((v) => (
        <div key={v} className="flex items-center gap-3" style={{ marginBottom: "0.75rem" }}>
          <span style={{ width: "80px", fontSize: "0.625rem", color: "var(--ot-text-muted)" }}>{v}</span>
          {(["sm", "md", "lg"] as const).map((s) => (
            <Button key={s} variant={v} size={s}>{s.toUpperCase()}</Button>
          ))}
          <Button variant={v} size="md" disabled>Disabled</Button>
          <Button variant={v} size="md" loading>Yükleniyor</Button>
        </div>
      ))}

      {/* ── 6. FORMFIELD ── */}
      <H>6. FormField — Comfortable / Compact / Hata Durumu</H>
      <div className="grid grid-cols-2 gap-6">
        <div>
          <p style={{ fontSize: "0.625rem", color: "var(--ot-text-muted)", marginBottom: "0.5rem" }}>comfortable (usta)</p>
          <FormField label="Plaka" required density="comfortable">
            <input
              type="text"
              placeholder="34ABC34"
              style={{
                width: "100%",
                height: "56px",
                padding: "0 12px",
                borderRadius: "var(--ot-radius-sm)",
                border: "1px solid var(--ot-border-subtle)",
                background: "var(--ot-surface-sunken)",
                color: "var(--ot-text-primary)",
                fontSize: "1rem",
              }}
            />
          </FormField>
          <div style={{ marginTop: "1rem" }}>
            <FormField label="Telefon" optional density="comfortable" hint="Format: (5XX) XXX XX XX">
              <input
                type="text"
                placeholder="(543) 111 87 64"
                style={{ width: "100%", height: "56px", padding: "0 12px", borderRadius: "var(--ot-radius-sm)", border: "1px solid var(--ot-border-subtle)", background: "var(--ot-surface-sunken)", color: "var(--ot-text-primary)", fontSize: "1rem" }}
              />
            </FormField>
          </div>
        </div>
        <div>
          <p style={{ fontSize: "0.625rem", color: "var(--ot-text-muted)", marginBottom: "0.5rem" }}>compact (yönetici)</p>
          <FormField label="Parça No" optional density="compact">
            <input
              type="text"
              placeholder="OEM / parça numarası"
              style={{ width: "100%", height: "36px", padding: "0 10px", borderRadius: "var(--ot-radius-sm)", border: "1px solid var(--ot-border-subtle)", background: "var(--ot-surface-sunken)", color: "var(--ot-text-primary)", fontSize: "0.875rem" }}
            />
          </FormField>
          <div style={{ marginTop: "1rem" }}>
            <FormField label="İşçilik" required density="compact" error="Bu alan zorunludur.">
              <input
                type="text"
                placeholder="örn: 800"
                style={{ width: "100%", height: "36px", padding: "0 10px", borderRadius: "var(--ot-radius-sm)", border: "1px solid var(--ot-danger)", background: "var(--ot-surface-sunken)", color: "var(--ot-text-primary)", fontSize: "0.875rem" }}
              />
            </FormField>
          </div>
        </div>
      </div>

      {/* ── 7. DATATABLE ── */}
      <H>7. DataTable — Zebra / Sticky / Toplam Satırı</H>
      <DataTable
        columns={kolonlar}
        rows={ornek}
        keyExtractor={(r) => r.id}
        totals={{
          ad: "TOPLAM",
          tutar: <MoneyValue amount={1080} semantics="income" bold />,
        }}
      />
      <div style={{ marginTop: "1rem" }}>
        <DataTable columns={kolonlar} rows={[]} keyExtractor={(r) => r.id} emptyMessage="Henüz kayıt eklenmemiş." />
      </div>

      {/* ── 8. SECTIONHEADER ── */}
      <H>8. SectionHeader</H>
      <div className="flex flex-col gap-4">
        <SectionHeader title="Araç Akışı" description="Beklemede → Fiyatlandırma → Ödeme → Tamamlandı" />
        <SectionHeader title="Stok" action={<Button variant="primary" size="sm">+ Ekle</Button>} />
        <SectionHeader title="Genel Durum" />
      </div>

      {/* ── 9. EMPTYSTATE ── */}
      <H>9. EmptyState — Varsayılan / Özel İkon / Aksiyon</H>
      <div className="grid grid-cols-2 gap-4">
        <Card variant="default" padding="none">
          <EmptyState title="Henüz fatura kaydedilmemiş." description="Gider faturalarınızı buradan ekleyebilirsiniz." />
        </Card>
        <Card variant="default" padding="none">
          <EmptyState
            icon={
              <svg width="36" height="36" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                <circle cx="24" cy="24" r="20" />
                <path d="M24 14v10l6 6" />
              </svg>
            }
            title="Bekleyen araç yok."
            description="Tüm araçlar tamamlandı."
            action={<Button variant="primary" size="sm">Araç Ekle</Button>}
          />
        </Card>
      </div>

      <div style={{ height: "3rem" }} />
    </div>
  );
}