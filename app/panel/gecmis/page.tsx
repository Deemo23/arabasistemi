import Link from "next/link";
import { verifyAdmin } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { LOG_ETIKET } from "@/lib/activity-log";
import type { LogAction } from "@/lib/activity-log";
import EmptyState from "@/components/ui/EmptyState";

const ENTITY_TOKEN: Record<string, { color: string; bg: string; label: string }> = {
  StockItem:     { color: "var(--ot-info)",    bg: "var(--ot-info-subtle)",    label: "Stok" },
  StockPurchase: { color: "var(--ot-info)",    bg: "var(--ot-info-subtle)",    label: "Stok Alımı" },
  Supplier:      { color: "var(--ot-warning)", bg: "var(--ot-warning-subtle)", label: "Tedarikçi" },
  Vehicle:       { color: "var(--ot-brand)",   bg: "var(--ot-brand-subtle)",   label: "Araç" },
  Part:          { color: "var(--ot-success)", bg: "var(--ot-success-subtle)", label: "Parça" },
  User:          { color: "var(--ot-text-muted)", bg: "var(--ot-surface-overlay)", label: "Personel" },
  Invoice:       { color: "var(--ot-danger)",  bg: "var(--ot-danger-subtle)",  label: "Fatura" },
};

const ACTION_TOKEN: Record<string, { color: string; bg: string }> = {
  ARAC_EKLENDI:           { color: "var(--ot-brand)",   bg: "var(--ot-brand-subtle)" },
  ARAC_GUNCELLENDI:       { color: "var(--ot-brand)",   bg: "var(--ot-brand-subtle)" },
  ARAC_SILINDI:           { color: "var(--ot-danger)",  bg: "var(--ot-danger-subtle)" },
  ARAC_BITTI:             { color: "var(--ot-success)", bg: "var(--ot-success-subtle)" },
  ARAC_FIYATLANDIRILDI:   { color: "var(--ot-info)",    bg: "var(--ot-info-subtle)" },
  ARAC_ODEME_ALINDI:      { color: "var(--ot-success)", bg: "var(--ot-success-subtle)" },
  PARCA_EKLENDI:          { color: "var(--ot-success)", bg: "var(--ot-success-subtle)" },
  PARCA_SILINDI:          { color: "var(--ot-danger)",  bg: "var(--ot-danger-subtle)" },
  PARCA_FIYAT_GUNCELLENDI:{ color: "var(--ot-success)", bg: "var(--ot-success-subtle)" },
  STOK_EKLENDI:           { color: "var(--ot-info)",    bg: "var(--ot-info-subtle)" },
  STOK_GUNCELLENDI:       { color: "var(--ot-info)",    bg: "var(--ot-info-subtle)" },
  STOK_SILINDI:           { color: "var(--ot-danger)",  bg: "var(--ot-danger-subtle)" },
  STOK_ALIM_KAYDEDILDI:   { color: "var(--ot-info)",    bg: "var(--ot-info-subtle)" },
  TEDARIKCI_EKLENDI:      { color: "var(--ot-warning)", bg: "var(--ot-warning-subtle)" },
  TEDARIKCI_GUNCELLENDI:  { color: "var(--ot-warning)", bg: "var(--ot-warning-subtle)" },
  TEDARIKCI_SILINDI:      { color: "var(--ot-danger)",  bg: "var(--ot-danger-subtle)" },
  TEDARIKCI_BORC_ODENDI:  { color: "var(--ot-warning)", bg: "var(--ot-warning-subtle)" },
  USTA_EKLENDI:           { color: "var(--ot-text-muted)", bg: "var(--ot-surface-overlay)" },
  USTA_GUNCELLENDI:       { color: "var(--ot-text-muted)", bg: "var(--ot-surface-overlay)" },
  USTA_SILINDI:           { color: "var(--ot-danger)",  bg: "var(--ot-danger-subtle)" },
  FATURA_EKLENDI:         { color: "var(--ot-danger)",  bg: "var(--ot-danger-subtle)" },
  FATURA_SILINDI:         { color: "var(--ot-danger)",  bg: "var(--ot-danger-subtle)" },
};

const GRUPLAR = [
  { baslik: "Araç İşlemleri", entityler: ["Vehicle", "Part"], aksiyonlar: ["ARAC_EKLENDI","ARAC_GUNCELLENDI","ARAC_SILINDI","ARAC_BITTI","ARAC_FIYATLANDIRILDI","ARAC_ODEME_ALINDI","PARCA_EKLENDI","PARCA_SILINDI","PARCA_FIYAT_GUNCELLENDI"] },
  { baslik: "Stok İşlemleri", entityler: ["StockItem","StockPurchase","Supplier"], aksiyonlar: ["STOK_EKLENDI","STOK_GUNCELLENDI","STOK_SILINDI","STOK_ALIM_KAYDEDILDI","TEDARIKCI_EKLENDI","TEDARIKCI_GUNCELLENDI","TEDARIKCI_SILINDI"] },
  { baslik: "Personel İşlemleri", entityler: ["User"], aksiyonlar: ["USTA_EKLENDI","USTA_GUNCELLENDI","USTA_SILINDI"] },
  { baslik: "Finans İşlemleri", entityler: ["Invoice"], aksiyonlar: ["FATURA_EKLENDI","FATURA_SILINDI"] },
];

const FILTRE_SECENEKLERI = [
  { value: "", label: "Tümü" },
  { value: "arac", label: "Araç" },
  { value: "stok", label: "Stok" },
  { value: "personel", label: "Personel" },
  { value: "finans", label: "Finans" },
];

function grupIdnden(grup: string) {
  if (grup === "arac") return GRUPLAR[0];
  if (grup === "stok") return GRUPLAR[1];
  if (grup === "personel") return GRUPLAR[2];
  if (grup === "finans") return GRUPLAR[3];
  return null;
}

const LogIkon = () => (
  <svg width="40" height="40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
  </svg>
);

export default async function GecmisPage({
  searchParams,
}: {
  searchParams: Promise<{ sayfa?: string; grup?: string; ara?: string }>;
}) {
  const session = await verifyAdmin();
  const { sayfa = "1", grup = "", ara = "" } = await searchParams;
  const sayfaNo = Math.max(1, parseInt(sayfa, 10) || 1);
  const kayitBasina = 50;

  const seciliGrup = grupIdnden(grup);

  const araFiltreleri = ara.trim()
    ? { OR: [{ entityName: { contains: ara.trim(), mode: "insensitive" as const } }, { userName: { contains: ara.trim(), mode: "insensitive" as const } }, { detail: { contains: ara.trim(), mode: "insensitive" as const } }] }
    : {};

  const where = {
    businessId: session.businessId,
    entity: seciliGrup ? { in: seciliGrup.entityler } : { not: "Security" },
    ...araFiltreleri,
  };

  const [kayitlar, toplam] = await Promise.all([
    prisma.activityLog.findMany({ where, orderBy: { createdAt: "desc" }, skip: (sayfaNo - 1) * kayitBasina, take: kayitBasina }),
    prisma.activityLog.count({ where }),
  ]);

  const sayfaSayisi = Math.ceil(toplam / kayitBasina);

  const gunler: { tarih: string; loglar: typeof kayitlar }[] = [];
  for (const log of kayitlar) {
    const tarih = new Date(log.createdAt).toLocaleDateString("tr-TR", { day: "2-digit", month: "long", year: "numeric" });
    const son = gunler[gunler.length - 1];
    if (son && son.tarih === tarih) son.loglar.push(log);
    else gunler.push({ tarih, loglar: [log] });
  }

  const araUrl = (params: Record<string, string>) => {
    const p = new URLSearchParams({ grup, ara, sayfa: "1", ...params });
    return `/panel/gecmis?${p.toString()}`;
  };

  return (
    <div
      className="mx-auto flex w-full max-w-4xl flex-col"
      data-density="compact"
      style={{ gap: "var(--ot-space-4)" }}
    >
      {/* ── Başlık ──────────────────────────────────────────────── */}
      <div>
        <p style={{
          fontSize: "var(--ot-text-label-size)",
          fontWeight: 700,
          letterSpacing: "var(--ot-text-label-spacing)",
          textTransform: "uppercase",
          color: "var(--ot-text-muted)",
        }}>
          Güvenlik
        </p>
        <h1 style={{
          fontSize: "var(--ot-text-display-size)",
          fontWeight: "var(--ot-text-display-weight)" as React.CSSProperties["fontWeight"],
          color: "var(--ot-text-primary)",
          lineHeight: "var(--ot-text-display-lh)",
        }}>
          İşlem Geçmişi
        </h1>
        <p style={{ marginTop: "2px", fontSize: "var(--ot-text-caption-size)", color: "var(--ot-text-muted)" }}>
          {toplam} kayıt · Güvenlik olayları için{" "}
          <Link
            href="/panel/guvenlik-loglari"
            style={{
              fontWeight: 700,
              color: "var(--ot-brand)",
              textDecoration: "underline",
              textUnderlineOffset: "2px",
            }}
          >
            Güvenlik Logları
          </Link>{" "}
          sayfasına bakın.
        </p>
      </div>

      {/* ── Arama + Filtre — tek blok ──────────────────────────── */}
      <div
        className="flex flex-col rounded-2xl"
        style={{
          background: "var(--ot-surface-raised)",
          border: "1px solid var(--ot-border-subtle)",
          boxShadow: "var(--ot-shadow-sm)",
          overflow: "hidden",
        }}
      >
        {/* Arama satırı */}
        <form method="get" action="/panel/gecmis" className="flex gap-2 px-4 pt-4 pb-3">
          <input type="hidden" name="grup" value={grup} />
          <input
            name="ara"
            defaultValue={ara}
            placeholder="Araç plakası, usta adı, parça adı..."
            className="flex-1 rounded-lg px-3 py-2 text-sm outline-none"
            style={{
              border: "1px solid var(--ot-border-subtle)",
              background: "var(--ot-surface-sunken)",
              color: "var(--ot-text-primary)",
            }}
          />
          <button
            type="submit"
            className="rounded-lg px-4 py-2 text-xs font-bold transition hover:opacity-80"
            style={{ background: "var(--ot-brand)", color: "var(--ot-brand-text)" }}
          >
            Ara
          </button>
          {ara && (
            <a
              href={araUrl({ ara: "" })}
              className="rounded-lg px-3 py-2 text-xs font-semibold transition hover:opacity-80"
              style={{
                border: "1px solid var(--ot-border-strong)",
                color: "var(--ot-text-secondary)",
                background: "transparent",
              }}
            >
              Temizle
            </a>
          )}
        </form>

        {/* Filtre butonları — arama ile ayrı çizgi değil, iç içe */}
        <div
          className="flex flex-wrap gap-2 px-4 pb-3"
          style={{ borderTop: "1px solid var(--ot-border-subtle)", paddingTop: "var(--ot-space-3)" }}
        >
          {FILTRE_SECENEKLERI.map((f) => {
            const secili = grup === f.value;
            return (
              <a
                key={f.value}
                href={araUrl({ grup: f.value, sayfa: "1" })}
                className="rounded-xl px-3 py-1.5 text-xs font-bold transition-all"
                style={{
                  background: secili ? "var(--ot-brand)" : "var(--ot-surface-sunken)",
                  color: secili ? "var(--ot-brand-text)" : "var(--ot-text-secondary)",
                  border: secili
                    ? "1px solid var(--ot-brand)"
                    : "1px solid var(--ot-border-subtle)",
                  boxShadow: secili ? "0 0 0 2px var(--ot-brand-subtle)" : "none",
                }}
              >
                {f.label}
              </a>
            );
          })}
        </div>

        {ara && (
          <p
            className="px-4 pb-3"
            style={{ fontSize: "var(--ot-text-caption-size)", color: "var(--ot-text-muted)" }}
          >
            <span style={{ fontWeight: 700, color: "var(--ot-text-primary)" }}>"{ara}"</span> için {toplam} sonuç
          </p>
        )}
      </div>

      {/* ── Log listesi / Boş durum ────────────────────────────── */}
      {kayitlar.length === 0 ? (
        <div
          className="rounded-2xl"
          style={{
            background: "var(--ot-surface-raised)",
            border: "1px solid var(--ot-border-subtle)",
            boxShadow: "var(--ot-shadow-sm)",
          }}
        >
          <EmptyState
            icon={<LogIkon />}
            title={ara ? `"${ara}" için kayıt bulunamadı.` : "Henüz işlem kaydı yok."}
            description={
              ara
                ? "Farklı bir arama terimi deneyin veya filtreyi temizleyin."
                : "İşlemler gerçekleştikçe burada listelenir."
            }
            action={
              ara ? (
                <a
                  href={araUrl({ ara: "" })}
                  className="rounded-lg px-4 py-2 text-xs font-semibold transition hover:opacity-80"
                  style={{
                    border: "1px solid var(--ot-border-strong)",
                    color: "var(--ot-text-secondary)",
                    background: "transparent",
                  }}
                >
                  Aramayı temizle
                </a>
              ) : undefined
            }
          />
        </div>
      ) : (
        <div className="flex flex-col" style={{ gap: "var(--ot-space-3)" }}>
          {gunler.map(({ tarih, loglar: gunLoglar }) => (
            <div
              key={tarih}
              className="overflow-hidden rounded-2xl"
              style={{
                background: "var(--ot-surface-raised)",
                border: "1px solid var(--ot-border-subtle)",
                boxShadow: "var(--ot-shadow-sm)",
              }}
            >
              <div
                className="px-4 py-2"
                style={{ borderBottom: "1px solid var(--ot-border-subtle)", background: "var(--ot-surface-sunken)" }}
              >
                <p style={{ fontSize: "var(--ot-text-caption-size)", fontWeight: 800, color: "var(--ot-text-muted)" }}>
                  {tarih}
                </p>
              </div>
              <div className="flex flex-col divide-y" style={{ borderColor: "var(--ot-border-subtle)" }}>
                {gunLoglar.map((log) => {
                  const eTok = ENTITY_TOKEN[log.entity] ?? { color: "var(--ot-text-muted)", bg: "var(--ot-surface-overlay)", label: log.entity };
                  const aTok = ACTION_TOKEN[log.action] ?? { color: "var(--ot-text-muted)", bg: "var(--ot-surface-overlay)" };
                  return (
                    <div
                      key={log.id}
                      className="flex flex-wrap items-start justify-between gap-2 px-4 py-3 hover:bg-[var(--ot-surface-sunken)] transition-colors"
                    >
                      <div className="flex flex-col gap-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span style={{ borderRadius: "999px", padding: "1px 8px", fontSize: "10px", fontWeight: 800, background: eTok.bg, color: eTok.color }}>
                            {eTok.label}
                          </span>
                          <span style={{ borderRadius: "999px", padding: "1px 8px", fontSize: "10px", fontWeight: 700, background: aTok.bg, color: aTok.color }}>
                            {LOG_ETIKET[log.action as LogAction] ?? log.action}
                          </span>
                        </div>
                        {log.entityName && (
                          <p style={{ fontSize: "var(--ot-text-body-size)", fontWeight: 700, color: "var(--ot-text-primary)" }}>
                            {log.entityName}
                          </p>
                        )}
                        {log.detail && (
                          <p style={{ fontSize: "var(--ot-text-caption-size)", color: "var(--ot-text-secondary)" }}>
                            {log.detail}
                          </p>
                        )}
                        {log.userName && (
                          <p style={{ fontSize: "11px", color: "var(--ot-text-muted)" }}>
                            İşlemi yapan:{" "}
                            <span style={{ fontWeight: 700, color: "var(--ot-text-secondary)" }}>{log.userName}</span>
                          </p>
                        )}
                      </div>
                      <p style={{ fontSize: "11px", fontVariantNumeric: "tabular-nums", color: "var(--ot-text-muted)", flexShrink: 0 }}>
                        {new Date(log.createdAt).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" })}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Sayfalama ──────────────────────────────────────────── */}
      {sayfaSayisi > 1 && (
        <div className="flex items-center justify-center gap-2">
          {sayfaNo > 1 && (
            <a
              href={araUrl({ sayfa: String(sayfaNo - 1) })}
              className="rounded-lg px-3 py-2 text-xs font-semibold transition hover:opacity-80"
              style={{ border: "1px solid var(--ot-border-strong)", color: "var(--ot-text-secondary)", background: "transparent" }}
            >
              ← Önceki
            </a>
          )}
          <span style={{ fontSize: "var(--ot-text-caption-size)", color: "var(--ot-text-muted)" }}>
            {sayfaNo} / {sayfaSayisi}
          </span>
          {sayfaNo < sayfaSayisi && (
            <a
              href={araUrl({ sayfa: String(sayfaNo + 1) })}
              className="rounded-lg px-3 py-2 text-xs font-semibold transition hover:opacity-80"
              style={{ border: "1px solid var(--ot-border-strong)", color: "var(--ot-text-secondary)", background: "transparent" }}
            >
              Sonraki →
            </a>
          )}
        </div>
      )}
    </div>
  );
}