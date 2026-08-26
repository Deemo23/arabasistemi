import React from "react";

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

/* Varsayılan ikon — boş belge */
const DefaultIcon = () => (
  <svg width="36" height="36" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <rect x="8" y="4" width="32" height="40" rx="4" />
    <path d="M16 16h16M16 24h16M16 32h10" />
  </svg>
);

export default function EmptyState({
  icon,
  title,
  description,
  action,
  className = "",
}: EmptyStateProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center text-center ${className}`}
      style={{
        padding: "var(--ot-space-12) var(--ot-space-6)",
        color: "var(--ot-text-muted)",
        gap: "var(--ot-space-3)",
      }}
    >
      <div style={{ opacity: 0.4 }}>
        {icon ?? <DefaultIcon />}
      </div>
      <p
        style={{
          fontSize: "var(--ot-text-body-size)",
          fontWeight: 600,
          color: "var(--ot-text-secondary)",
        }}
      >
        {title}
      </p>
      {description && (
        <p style={{ fontSize: "var(--ot-text-caption-size)", color: "var(--ot-text-muted)", maxWidth: "28ch" }}>
          {description}
        </p>
      )}
      {action && <div style={{ marginTop: "var(--ot-space-2)" }}>{action}</div>}
    </div>
  );
}