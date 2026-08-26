"use client";

import React from "react";

type CardVariant = "default" | "raised" | "muted" | "interactive";

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant;
  padding?: "none" | "sm" | "md" | "lg";
  asChild?: boolean;
}

const VARIANT_STYLES: Record<CardVariant, React.CSSProperties> = {
  default: {
    background: "var(--ot-surface-raised)",
    border: "1px solid var(--ot-border-subtle)",
    boxShadow: "var(--ot-shadow-sm)",
  },
  raised: {
    background: "var(--ot-surface-raised)",
    border: "1px solid var(--ot-border-strong)",
    boxShadow: "var(--ot-shadow-md)",
  },
  muted: {
    background: "var(--ot-surface-sunken)",
    border: "1px solid var(--ot-border-subtle)",
    opacity: 0.65,
  },
  interactive: {
    background: "var(--ot-surface-raised)",
    border: "1px solid var(--ot-border-subtle)",
    boxShadow: "var(--ot-shadow-sm)",
    cursor: "pointer",
    transition: "box-shadow 0.15s ease, transform 0.1s ease, border-color 0.15s ease",
  },
};

const PADDING_MAP = {
  none: "0px",
  sm:   "var(--ot-space-3)",   /* 12px */
  md:   "var(--ot-space-4)",   /* 16px */
  lg:   "var(--ot-space-6)",   /* 24px */
};

export default function Card({
  variant = "default",
  padding = "md",
  className = "",
  style,
  children,
  onMouseEnter,
  onMouseLeave,
  ...rest
}: CardProps) {
  const isInteractive = variant === "interactive";

  const handleMouseEnter = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isInteractive) {
      (e.currentTarget as HTMLDivElement).style.boxShadow = "var(--ot-shadow-md)";
      (e.currentTarget as HTMLDivElement).style.borderColor = "var(--ot-border-strong)";
      (e.currentTarget as HTMLDivElement).style.transform = "translateY(-1px)";
    }
    onMouseEnter?.(e);
  };

  const handleMouseLeave = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isInteractive) {
      (e.currentTarget as HTMLDivElement).style.boxShadow = "var(--ot-shadow-sm)";
      (e.currentTarget as HTMLDivElement).style.borderColor = "var(--ot-border-subtle)";
      (e.currentTarget as HTMLDivElement).style.transform = "translateY(0)";
    }
    onMouseLeave?.(e);
  };

  return (
    <div
      className={`rounded-[var(--ot-radius-md)] overflow-hidden ${className}`}
      style={{
        ...VARIANT_STYLES[variant],
        padding: PADDING_MAP[padding],
        ...style,
      }}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      {...rest}
    >
      {children}
    </div>
  );
}