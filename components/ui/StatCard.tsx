"use client";

import React from "react";

interface StatCardProps {
  label: string;
  value: React.ReactNode;
  description?: string;
  /* Sayısal değer 0 olduğunda otomatik muted görünür */
  numericValue?: number;
  /* Renk semantiği: brand=sarı(sadece Net Kâr gibi), success, danger, default */
  colorScheme?: "default" | "brand" | "success" | "danger" | "warning";
  /* Ek özelleştirme */
  prefix?: string;
  suffix?: string;
  className?: string;
  style?: React.CSSProperties;
  onClick?: () => void;
}

const COLOR_MAP: Record<string, string> = {
  default: "var(--ot-text-primary)",
  brand:   "var(--ot-brand)",
  success: "var(--ot-success)",
  danger:  "var(--ot-danger)",
  warning: "var(--ot-warning)",
};

export default function StatCard({
  label,
  value,
  description,
  numericValue,
  colorScheme = "default",
  prefix,
  suffix,
  className = "",
  style,
  onClick,
}: StatCardProps) {
  /* Sayısal değer 0 veya undefined ise muted renk */
  const isMuted = numericValue !== undefined && numericValue === 0;
  const valueColor = isMuted ? "var(--ot-text-muted)" : COLOR_MAP[colorScheme];

  return (
    <div
      className={`rounded-[var(--ot-radius-md)] flex flex-col gap-1 ${onClick ? "cursor-pointer" : ""} ${className}`}
      style={{
        background: "var(--ot-surface-raised)",
        border: "1px solid var(--ot-border-subtle)",
        padding: "var(--ot-space-4)",
        boxShadow: "var(--ot-shadow-sm)",
        transition: onClick ? "box-shadow 0.15s ease" : undefined,
        ...style,
      }}
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onClick(); } } : undefined}
      onMouseEnter={onClick ? (e) => {
        (e.currentTarget as HTMLDivElement).style.boxShadow = "var(--ot-shadow-md)";
      } : undefined}
      onMouseLeave={onClick ? (e) => {
        (e.currentTarget as HTMLDivElement).style.boxShadow = "var(--ot-shadow-sm)";
      } : undefined}
    >
      {/* Etiket — label seviyesi */}
      <p
        style={{
          fontSize: "var(--ot-text-label-size)",
          fontWeight: "var(--ot-text-label-weight)" as React.CSSProperties["fontWeight"],
          letterSpacing: "var(--ot-text-label-spacing)",
          textTransform: "uppercase",
          color: "var(--ot-text-muted)",
          lineHeight: "var(--ot-text-label-lh)",
        }}
      >
        {label}
      </p>

      {/* Değer — tabular numeral ile */}
      <p
        style={{
          fontSize: "clamp(1.1rem, 2.5vw, 1.5rem)",
          fontWeight: 800,
          fontVariantNumeric: "tabular-nums",
          color: valueColor,
          lineHeight: 1.1,
          transition: "color 0.2s ease",
        }}
      >
        {prefix}{value}{suffix}
      </p>

      {/* Alt açıklama */}
      {description && (
        <p
          style={{
            fontSize: "var(--ot-text-caption-size)",
            color: "var(--ot-text-muted)",
            lineHeight: "var(--ot-text-caption-lh)",
          }}
        >
          {description}
        </p>
      )}
    </div>
  );
}