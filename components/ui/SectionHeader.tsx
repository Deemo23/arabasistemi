import React from "react";

interface SectionHeaderProps {
  title: string;
  description?: string;
  action?: React.ReactNode;    /* Sağ tarafa yerleşecek buton vb. */
  className?: string;
  style?: React.CSSProperties;
}

export default function SectionHeader({
  title,
  description,
  action,
  className = "",
  style,
}: SectionHeaderProps) {
  return (
    <div className={`flex items-start justify-between gap-4 ${className}`} style={style}>
      <div>
        <h2
          style={{
            fontSize: "var(--ot-text-label-size)",
            fontWeight: "var(--ot-text-label-weight)" as React.CSSProperties["fontWeight"],
            letterSpacing: "var(--ot-text-label-spacing)",
            textTransform: "uppercase",
            color: "var(--ot-text-muted)",
            lineHeight: "var(--ot-text-label-lh)",
          }}
        >
          {title}
        </h2>
        {description && (
          <p
            style={{
              fontSize: "var(--ot-text-caption-size)",
              color: "var(--ot-text-muted)",
              marginTop: "2px",
            }}
          >
            {description}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}