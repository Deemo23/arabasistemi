"use client";

import React from "react";
import { formatPara } from "@/lib/para-format";

type MoneySemantics = "income" | "expense" | "neutral" | "brand" | "muted";

interface MoneyValueProps {
  amount: number;
  semantics?: MoneySemantics;
  size?: "sm" | "md" | "lg" | "display";
  bold?: boolean;
  className?: string;
  style?: React.CSSProperties;
  /* Sıfır olduğunda muted göster */
  dimZero?: boolean;
  /* Önüne +/- işareti ekle */
  showSign?: boolean;
}

const SEMANTIC_COLOR: Record<MoneySemantics, string> = {
  income:  "var(--ot-success)",
  expense: "var(--ot-danger)",
  neutral: "var(--ot-text-primary)",
  brand:   "var(--ot-brand)",        /* SADECE Net Kâr gibi tek en önemli metrik */
  muted:   "var(--ot-text-muted)",
};

const SIZE_MAP: Record<string, string> = {
  sm:      "0.75rem",
  md:      "0.875rem",
  lg:      "1.1rem",
  display: "clamp(1.3rem, 3vw, 2rem)",
};

const WEIGHT_MAP: Record<string, number> = {
  sm: 600,
  md: 700,
  lg: 800,
  display: 900,
};

export default function MoneyValue({
  amount,
  semantics = "neutral",
  size = "md",
  bold,
  className = "",
  style,
  dimZero = false,
  showSign = false,
}: MoneyValueProps) {
  const isDimmed = dimZero && amount === 0;
  const color = isDimmed ? "var(--ot-text-muted)" : SEMANTIC_COLOR[semantics];
  const weight = bold !== undefined ? (bold ? 700 : 400) : WEIGHT_MAP[size];

  const sign = showSign && amount > 0 ? "+" : showSign && amount < 0 ? "" : "";
  const formatted = `${sign}${formatPara(Math.abs(amount))}`;
  const displayValue = amount < 0 ? `-${formatPara(Math.abs(amount))}` : formatted;

  return (
    <span
      className={className}
      style={{
        fontVariantNumeric: "tabular-nums",
        fontSize: SIZE_MAP[size],
        fontWeight: weight,
        color,
        lineHeight: 1.2,
        ...style,
      }}
    >
      {displayValue}
    </span>
  );
}