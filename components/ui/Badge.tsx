"use client";

import React from "react";

/* ── SVG İkonlar (sade, tek renk, emoji yok) ─────────────────── */
const ICONS = {
  check: (
    <svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 6l3 3 5-5" />
    </svg>
  ),
  clock: (
    <svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="6" cy="6" r="5" />
      <path d="M6 3.5V6l1.5 1.5" />
    </svg>
  ),
  warning: (
    <svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 1L11 10H1L6 1z" />
      <path d="M6 5v2M6 8.5v.5" />
    </svg>
  ),
  cash: (
    <svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <rect x="1" y="2.5" width="10" height="7" rx="1.5" />
      <path d="M1 5h10M3.5 7.5h1.5" />
    </svg>
  ),
  transfer: (
    <svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="1" y="1" width="10" height="10" rx="2" />
      <path d="M4 6h4M7 4.5L8.5 6 7 7.5" />
    </svg>
  ),
  card: (
    <svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <rect x="1" y="2.5" width="10" height="7" rx="1.5" />
      <path d="M1 5h10M3 8h2" />
    </svg>
  ),
  invoice: (
    <svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <path d="M2 1h8v10l-1.5-1L7 11l-1.5-1L4 11l-1.5-1L1 11V1h1z" />
      <path d="M4 4h4M4 6.5h3" />
    </svg>
  ),
  openTab: (
    <svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <circle cx="6" cy="6" r="5" />
      <path d="M6 4v3M6 8.2v.3" />
    </svg>
  ),
  count: (
    <svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="1" y="1" width="4" height="4" rx="1" />
      <rect x="7" y="1" width="4" height="4" rx="1" />
      <rect x="1" y="7" width="4" height="4" rx="1" />
      <rect x="7" y="7" width="4" height="4" rx="1" />
    </svg>
  ),
  pending: (
    <svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="6" cy="6" r="5" />
      <path d="M4 4h4v4" />
    </svg>
  ),
};

/* ── Ödeme yöntemi config ──────────────────────────────────────── */
export const PAYMENT_METHOD_CONFIG: Record<string, { label: string; icon: keyof typeof ICONS }> = {
  NAKIT:       { label: "Nakit",       icon: "cash" },
  HAVALE:      { label: "Havale",      icon: "transfer" },
  KREDI_KARTI: { label: "Kredi Kartı", icon: "card" },
  FATURA:      { label: "Fatura",      icon: "invoice" },
  ACIK_HESAP:  { label: "Açık Hesap",  icon: "openTab" },
};

/* ── Tip tanımları ─────────────────────────────────────────────── */
type BadgeVariant =
  | "success"      /* Tamamlandı, tahsil edildi */
  | "warning"      /* Bekliyor, eksik ödeme */
  | "danger"       /* Hata, silinmiş */
  | "info"         /* Nötr bilgi */
  | "muted"        /* Pasif, soluk */
  | "brand"        /* Aktif/seçili — sarı, dikkatli kullan */
  | "payment";     /* Ödeme yöntemi rozetleri */

interface BadgeProps {
  variant?: BadgeVariant;
  icon?: keyof typeof ICONS;
  paymentMethod?: string;  /* variant="payment" ile kullan */
  label?: string;
  count?: number;          /* count rozetleri için */
  className?: string;
}

const VARIANT_STYLES: Record<BadgeVariant, React.CSSProperties> = {
  success: { background: "var(--ot-success-subtle)", color: "var(--ot-success)", border: "1px solid var(--ot-success)" },
  warning: { background: "var(--ot-warning-subtle)", color: "var(--ot-warning)", border: "1px solid var(--ot-warning)" },
  danger:  { background: "var(--ot-danger-subtle)",  color: "var(--ot-danger)",  border: "1px solid var(--ot-danger)" },
  info:    { background: "var(--ot-info-subtle)",    color: "var(--ot-info)",    border: "1px solid var(--ot-info)" },
  muted:   { background: "var(--ot-surface-overlay)", color: "var(--ot-text-muted)", border: "1px solid var(--ot-border-subtle)" },
  brand:   { background: "var(--ot-brand-subtle)",   color: "var(--ot-brand)",   border: "1px solid var(--ot-brand)" },
  payment: { background: "var(--ot-surface-overlay)", color: "var(--ot-text-secondary)", border: "1px solid var(--ot-border-subtle)" },
};

export default function Badge({
  variant = "muted",
  icon,
  paymentMethod,
  label,
  count,
  className = "",
}: BadgeProps) {
  /* Ödeme yöntemi rozetlerini otomatik çöz */
  let resolvedIcon = icon;
  let resolvedLabel = label;

  if (variant === "payment" && paymentMethod) {
    const cfg = PAYMENT_METHOD_CONFIG[paymentMethod];
    if (cfg) {
      resolvedIcon  = resolvedIcon  ?? cfg.icon;
      resolvedLabel = resolvedLabel ?? cfg.label;
    }
  }

  /* Count rozeti */
  if (count !== undefined && !resolvedLabel) {
    resolvedLabel = `${count}`;
    resolvedIcon  = resolvedIcon ?? "count";
  }

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full font-semibold ${className}`}
      style={{
        ...VARIANT_STYLES[variant],
        fontSize: "10px",
        padding: "2px 8px",
        lineHeight: "16px",
        whiteSpace: "nowrap",
      }}
    >
      {resolvedIcon && (
        <span className="inline-flex items-center" style={{ opacity: 0.85 }}>
          {ICONS[resolvedIcon]}
        </span>
      )}
      {resolvedLabel}
    </span>
  );
}