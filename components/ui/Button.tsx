"use client";

import React from "react";

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
type ButtonSize    = "sm" | "md" | "lg";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

/* ── Stil tabloları ──────────────────────────────────────────── */
const VARIANT_STYLES: Record<ButtonVariant, React.CSSProperties> = {
  primary: {
    background: "var(--ot-brand)",
    color: "var(--ot-brand-text)",
    border: "none",
  },
  secondary: {
    background: "transparent",
    color: "var(--ot-text-primary)",
    border: "1px solid var(--ot-border-strong)",
  },
  ghost: {
    background: "transparent",
    color: "var(--ot-text-secondary)",
    border: "none",
  },
  danger: {
    background: "transparent",
    color: "var(--ot-danger)",
    border: "1px solid var(--ot-danger)",
  },
};

const HOVER_BG: Record<ButtonVariant, string> = {
  primary:   "var(--ot-brand)",       /* biraz koyulaşır — opacity ile */
  secondary: "var(--ot-surface-overlay)",
  ghost:     "var(--ot-surface-overlay)",
  danger:    "var(--ot-danger-subtle)",
};

/* Usta lg boyutu: min 56px — comfortable mod */
const SIZE_STYLES: Record<ButtonSize, React.CSSProperties> = {
  sm: { padding: "4px 12px",  fontSize: "0.75rem",  minHeight: "28px", borderRadius: "var(--ot-radius-sm)" },
  md: { padding: "8px 16px",  fontSize: "0.875rem", minHeight: "36px", borderRadius: "var(--ot-radius-sm)" },
  lg: { padding: "14px 24px", fontSize: "1rem",     minHeight: "56px", borderRadius: "var(--ot-radius-md)", fontWeight: 700 },
};

export default function Button({
  variant  = "secondary",
  size     = "md",
  loading  = false,
  fullWidth = false,
  leftIcon,
  rightIcon,
  children,
  disabled,
  style,
  onMouseEnter,
  onMouseLeave,
  ...rest
}: ButtonProps) {
  const isDisabled = disabled || loading;

  const handleMouseEnter = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!isDisabled) {
      const el = e.currentTarget;
      if (variant === "primary") el.style.opacity = "0.88";
      else el.style.background = HOVER_BG[variant];
    }
    onMouseEnter?.(e);
  };

  const handleMouseLeave = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!isDisabled) {
      const el = e.currentTarget;
      if (variant === "primary") el.style.opacity = "1";
      else el.style.background = VARIANT_STYLES[variant].background as string;
    }
    onMouseLeave?.(e);
  };

  return (
    <button
      disabled={isDisabled}
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: "6px",
        fontWeight: 600,
        cursor: isDisabled ? "not-allowed" : "pointer",
        opacity: isDisabled ? 0.5 : 1,
        transition: "opacity 0.15s ease, background 0.15s ease, transform 0.1s ease",
        width: fullWidth ? "100%" : undefined,
        ...VARIANT_STYLES[variant],
        ...SIZE_STYLES[size],
        ...style,
      }}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onMouseDown={(e) => { if (!isDisabled) (e.currentTarget as HTMLButtonElement).style.transform = "scale(0.97)"; }}
      onMouseUp={(e)   => { if (!isDisabled) (e.currentTarget as HTMLButtonElement).style.transform = "scale(1)"; }}
      {...rest}
    >
      {loading ? (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" className="animate-spin">
          <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
        </svg>
      ) : leftIcon}
      {children}
      {!loading && rightIcon}
    </button>
  );
}