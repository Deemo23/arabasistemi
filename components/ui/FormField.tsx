"use client";

import React from "react";

interface FormFieldProps {
  label: string;
  htmlFor?: string;
  required?: boolean;
  optional?: boolean;   /* "(isteğe bağlı)" etiketi göster */
  error?: string;
  hint?: string;
  icon?: React.ReactNode;
  density?: "comfortable" | "compact";
  children: React.ReactNode;
  className?: string;
}

export default function FormField({
  label,
  htmlFor,
  required = false,
  optional = false,
  error,
  hint,
  icon,
  density = "comfortable",
  children,
  className = "",
}: FormFieldProps) {
  const isCompact = density === "compact";

  return (
    <div className={`flex flex-col ${className}`} style={{ gap: isCompact ? "4px" : "6px" }}>
      {/* Etiket satırı */}
      <div className="flex items-center gap-1.5" style={{ minHeight: isCompact ? "18px" : "20px" }}>
        {icon && (
          <span style={{ color: "var(--ot-text-muted)", display: "flex", alignItems: "center", flexShrink: 0 }}>
            {icon}
          </span>
        )}
        <label
          htmlFor={htmlFor}
          style={{
            fontSize: isCompact ? "var(--ot-text-label-size)" : "1rem",
            fontWeight: "var(--ot-text-label-weight)" as React.CSSProperties["fontWeight"],
            letterSpacing: isCompact ? "var(--ot-text-label-spacing)" : undefined,
            textTransform: isCompact ? "uppercase" : undefined,
            color: "var(--ot-text-primary)",
            lineHeight: 1,
            cursor: htmlFor ? "pointer" : undefined,
          }}
        >
          {label}
          {required && (
            <span style={{ color: "var(--ot-danger)", marginLeft: "2px" }}>*</span>
          )}
          {optional && !required && (
            <span
              style={{
                fontSize: "0.625rem",
                color: "var(--ot-text-muted)",
                fontWeight: 400,
                marginLeft: "4px",
                textTransform: "none",
                letterSpacing: 0,
              }}
            >
              (isteğe bağlı)
            </span>
          )}
        </label>
      </div>

      {/* Input slot */}
      <div
        style={{
          "--input-height": isCompact ? "36px" : "56px",
          "--input-font": isCompact ? "var(--ot-text-body-size)" : "1rem",
        } as React.CSSProperties}
      >
        {children}
      </div>

      {/* Hata mesajı */}
      {error && (
        <p
          role="alert"
          style={{
            fontSize: "var(--ot-text-caption-size)",
            color: "var(--ot-danger)",
            lineHeight: "var(--ot-text-caption-lh)",
          }}
        >
          {error}
        </p>
      )}

      {/* İpucu metni */}
      {hint && !error && (
        <p
          style={{
            fontSize: "var(--ot-text-caption-size)",
            color: "var(--ot-text-muted)",
            lineHeight: "var(--ot-text-caption-lh)",
          }}
        >
          {hint}
        </p>
      )}
    </div>
  );
}