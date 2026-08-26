"use client";

import React from "react";

export interface DataColumn<T> {
  key: string;
  header: string;
  width?: string;
  align?: "left" | "center" | "right";
  render: (row: T, index: number) => React.ReactNode;
}

interface DataTableProps<T> {
  columns: DataColumn<T>[];
  rows: T[];
  keyExtractor: (row: T, index: number) => string;
  /* Toplam satırı için her sütunun değeri (undefined = boş) */
  totals?: Record<string, React.ReactNode>;
  emptyMessage?: string;
  zebra?: boolean;
  stickyHeader?: boolean;
  className?: string;
}

export default function DataTable<T>({
  columns,
  rows,
  keyExtractor,
  totals,
  emptyMessage = "Kayıt bulunamadı.",
  zebra = true,
  stickyHeader = true,
  className = "",
}: DataTableProps<T>) {
  const headerStyle: React.CSSProperties = {
    background: "var(--ot-surface-sunken)",
    borderBottom: "2px solid var(--ot-border-strong)",
    ...(stickyHeader ? { position: "sticky", top: 0, zIndex: 10 } : {}),
  };

  const cellBase: React.CSSProperties = {
    padding: "var(--ot-space-2) var(--ot-space-3)",
    fontSize: "var(--ot-text-body-size)",
    color: "var(--ot-text-primary)",
    borderBottom: "1px solid var(--ot-border-subtle)",
    fontVariantNumeric: "tabular-nums",
  };

  const labelStyle: React.CSSProperties = {
    fontSize: "var(--ot-text-label-size)",
    fontWeight: 700,
    letterSpacing: "var(--ot-text-label-spacing)",
    textTransform: "uppercase",
    color: "var(--ot-text-muted)",
    padding: "var(--ot-space-2) var(--ot-space-3)",
    whiteSpace: "nowrap",
  };

  return (
    <div
      className={`rounded-[var(--ot-radius-md)] overflow-hidden ${className}`}
      style={{
        border: "1px solid var(--ot-border-subtle)",
        background: "var(--ot-surface-raised)",
        boxShadow: "var(--ot-shadow-sm)",
      }}
    >
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          {/* Başlık */}
          <thead style={headerStyle}>
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  style={{
                    ...labelStyle,
                    width: col.width,
                    textAlign: col.align ?? "left",
                  }}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>

          {/* Satırlar */}
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  style={{ ...cellBase, textAlign: "center", color: "var(--ot-text-muted)", padding: "var(--ot-space-8)" }}
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              rows.map((row, i) => (
                <tr
                  key={keyExtractor(row, i)}
                  style={{
                    background: zebra && i % 2 === 1
                      ? "var(--ot-surface-overlay)"
                      : "var(--ot-surface-raised)",
                    transition: "background 0.1s ease",
                  }}
                  onMouseEnter={(e) => {
                    (e.currentTarget as HTMLTableRowElement).style.background = "var(--ot-surface-sunken)";
                  }}
                  onMouseLeave={(e) => {
                    (e.currentTarget as HTMLTableRowElement).style.background =
                      zebra && i % 2 === 1 ? "var(--ot-surface-overlay)" : "var(--ot-surface-raised)";
                  }}
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      style={{ ...cellBase, textAlign: col.align ?? "left" }}
                    >
                      {col.render(row, i)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>

          {/* Toplam satırı */}
          {totals && rows.length > 0 && (
            <tfoot>
              <tr
                style={{
                  background: "var(--ot-surface-sunken)",
                  borderTop: "2px solid var(--ot-border-strong)",
                }}
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    style={{
                      ...cellBase,
                      fontWeight: 800,
                      borderBottom: "none",
                      textAlign: col.align ?? "left",
                      color: totals[col.key] ? "var(--ot-text-primary)" : "var(--ot-text-muted)",
                    }}
                  >
                    {totals[col.key] ?? ""}
                  </td>
                ))}
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
}