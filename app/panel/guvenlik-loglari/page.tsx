import { verifyAdmin } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { tarihSaatYaz } from "@/lib/tarih";
import {
  GUVENLIK_ACIKLAMA,
  GUVENLIK_AKSIYONLARI,
  LOG_ETIKET,
  guvenlikAksiyonuMu,
} from "@/lib/activity-log";
import EmptyState from "@/components/ui/EmptyState";

const GuvenlikIkon = () => (
  <svg width="40" height="40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
  </svg>
);

const AKSIYON_TOKEN: Record<string, { color: string; bg: string }> = {
  GIRIS_BASARISIZ: { color: "var(--ot-warning)", bg: "var(--ot-warning-subtle)" },
  GIRIS_KILITLI:   { color: "var(--ot-danger)",  bg: "var(--ot-danger-subtle)" },
  YETKI_REDDI:     { color: "var(--ot-danger)",  bg: "var(--ot-danger-subtle)" },
  UPLOAD_REDDI:    { color: "var(--ot-info)",     bg: "var(--ot-info-subtle)" },
  SIFRE_DEGISTIRILDI: { color: "var(--ot-success)", bg: "var(--ot-success-subtle)" },
};

const FILTRELER: { value: string; label: string }[] = [
  { value: "", label: "Tümü" },
  { value: "GIRIS_BASARISIZ", label: "Başarısız giriş" },
  { value: "GIRIS_KILITLI", label: "Kilitli deneme" },
  { value: "YETKI_REDDI", label: "Yetki reddi" },
  { value: "UPLOAD_REDDI", label: "Yükleme reddi" },
];

export default async function GuvenlikLoglariPage({
  searchParams,
}: {
  searchParams: Promise<{ sayfa?: string; tur?: string }>;
}) {
  const session = await verifyAdmin();
  const { sayfa = "1", tur = "" } = await searchParams;
  const sayfaNo = Math.max(1, parseInt(sayfa, 10) || 1);
  const kayitBasina = 40;

  const turGecerli =
    tur && (GUVENLIK_AKSIYONLARI as readonly string[]).includes(tur) ? tur : "";

  const where = {
    businessId: session.businessId,
    entity: "Security",
    action: turGecerli ? turGecerli : { in: [...GUVENLIK_AKSIYONLARI] },
  };

  const [kayitlar, toplam] = await Promise.all([
    prisma.activityLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (sayfaNo - 1) * kayitBasina,
      take: kayitBasina,
    }),
    prisma.activityLog.count({ where }),
  ]);

  const sayfaSayisi = Math.max(1, Math.ceil(toplam / kayitBasina));

  return (
    <div
      className="mx-auto flex w-full max-w-4xl flex-col"
      data-density="compact"
      style={{ gap: "var(--ot-space-4)" }}
    >
      {/* ── Başlık ──────────────────────────────────────────────── */}
      <div>
        <p style={{ fontSize: "var(--ot-text-label-size)", fontWeight: 700, letterSpacing: "var(--ot-text-label-spacing)", textTransform: "uppercase", color: "var(--ot-text-muted)" }}>
          Sistem
        </p>
        <h1 style={{ fontSize: "var(--ot-text-display-size)", fontWeight: "var(--ot-text-display-weight)" as React.CSSProperties["fontWeight"], color: "var(--ot-text-primary)", lineHeight: "var(--ot-text-display-lh)" }}>
          Güvenlik Logları
        </h1>
        <p style={{ marginTop: "2px", fontSize: "var(--ot-text-caption-size)", color: "var(--ot-text-muted)" }}>
          {toplam} kayıt · Salt okunur denetim izi. Şifre veya oturum anahtarı burada tutulmaz; kayıtlar silinemez / düzenlenemez.
        </p>
      </div>

      {/* ── Bilgi kutusu — kompakt ──────────────────────────────── */}
      <div
        className="rounded-2xl"
        style={{
          background: "var(--ot-info-subtle)",
          border: "1px solid color-mix(in srgb, var(--ot-info) 30%, transparent)",
          padding: "var(--ot-space-3) var(--ot-space-4)",
        }}
      >
        <p style={{ fontSize: "var(--ot-text-label-size)", fontWeight: 800, color: "var(--ot-info)", marginBottom: "var(--ot-space-2)" }}>
          Ne görürsünüz?
        </p>
        <ul style={{
          fontSize: "var(--ot-text-caption-size)",
          color: "var(--ot-text-secondary)",
          listStyleType: "disc",
          listStylePosition: "inside",
          display: "flex",
          flexDirection: "column",
          gap: "var(--ot-space-1)",
        }}>
          <li>Yanlış şifre ile giriş denemeleri (bilinen hesaplar)</li>
          <li>Kilitliyken tekrar denenen girişler</li>
          <li>Yetkisiz araç / kayıt erişim denemeleri</li>
          <li>Reddedilen veya şüpheli dosya yükleme / okuma denemeleri</li>
        </ul>
      </div>

      {/* ── Filtreler + Log listesi — tek kapsayıcı ────────────── */}
      <div
        className="overflow-hidden rounded-2xl"
        style={{ background: "var(--ot-surface-raised)", border: "1px solid var(--ot-border-subtle)", boxShadow: "var(--ot-shadow-sm)" }}
      >
        {/* Filtre butonları — kart içinde üst bant */}
        <div
          className="flex flex-wrap gap-2 px-4 py-3"
          style={{ borderBottom: "1px solid var(--ot-border-subtle)", background: "var(--ot-surface-sunken)" }}
        >
          {FILTRELER.map((f) => {
            const secili = turGecerli === f.value;
            return (
              <a
                key={f.value || "tumu"}
                href={`/panel/guvenlik-loglari?tur=${f.value}`}
                className="rounded-xl px-3 py-1.5 text-xs font-bold transition-all"
                style={{
                  background: secili ? "var(--ot-brand)" : "var(--ot-surface-raised)",
                  color: secili ? "var(--ot-brand-text)" : "var(--ot-text-secondary)",
                  border: secili ? "1px solid var(--ot-brand)" : "1px solid var(--ot-border-subtle)",
                  boxShadow: secili ? "0 0 0 2px var(--ot-brand-subtle)" : "none",
                }}
              >
                {f.label}
              </a>
            );
          })}
        </div>

        {/* Log listesi / Boş durum */}
        {kayitlar.length === 0 ? (
          <EmptyState
            icon={<GuvenlikIkon />}
            title="Henüz güvenlik kaydı yok."
            description="Şüpheli giriş denemeleri ve yetkisiz erişim olayları burada görünür."
          />
        ) : (
          <ul className="flex flex-col divide-y" style={{ borderColor: "var(--ot-border-subtle)" }}>
            {kayitlar.map((log) => {
              const aksiyon = guvenlikAksiyonuMu(log.action) ? log.action : null;
              const baslik = aksiyon ? LOG_ETIKET[aksiyon] : log.action;
              const aciklama = aksiyon ? GUVENLIK_ACIKLAMA[aksiyon] : null;
              const tok = AKSIYON_TOKEN[log.action] ?? { color: "var(--ot-text-muted)", bg: "var(--ot-surface-overlay)" };

              return (
                <article
                  key={log.id}
                  className="flex flex-col gap-1.5 px-4 py-3 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="flex min-w-0 flex-col gap-1">
                    <div>
                      <span
                        style={{
                          borderRadius: "999px",
                          padding: "2px 10px",
                          fontSize: "10px",
                          fontWeight: 800,
                          background: tok.bg,
                          color: tok.color,
                        }}
                      >
                        {baslik}
                      </span>
                    </div>
                    {aciklama && (
                      <p style={{ fontSize: "var(--ot-text-caption-size)", color: "var(--ot-text-secondary)" }}>{aciklama}</p>
                    )}
                    {log.entityName && (
                      <p style={{ fontSize: "var(--ot-text-caption-size)", color: "var(--ot-text-secondary)" }}>
                        Hedef: <span style={{ fontWeight: 700 }}>{log.entityName}</span>
                      </p>
                    )}
                    {log.detail && (
                      <p style={{ fontSize: "var(--ot-text-caption-size)", color: "var(--ot-text-muted)", fontFamily: "monospace" }}>{log.detail}</p>
                    )}
                    <p style={{ fontSize: "11px", color: "var(--ot-text-muted)" }}>
                      {log.userName ? `İlgili kullanıcı: ${log.userName}` : "İlgili kullanıcı: —"}
                    </p>
                  </div>
                  <time
                    dateTime={log.createdAt.toISOString()}
                    style={{ fontSize: "11px", fontVariantNumeric: "tabular-nums", color: "var(--ot-text-muted)", flexShrink: 0 }}
                  >
                    {tarihSaatYaz(log.createdAt)}
                  </time>
                </article>
              );
            })}
          </ul>
        )}
      </div>

      {/* ── Sayfalama ──────────────────────────────────────────── */}
      {sayfaSayisi > 1 && (
        <div className="flex items-center justify-center gap-2">
          {sayfaNo > 1 && (
            <a
              href={`/panel/guvenlik-loglari?tur=${turGecerli}&sayfa=${sayfaNo - 1}`}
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
              href={`/panel/guvenlik-loglari?tur=${turGecerli}&sayfa=${sayfaNo + 1}`}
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