import { verifyAdmin } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { tarihSaatYaz } from "@/lib/tarih";
import { LOG_ETIKET } from "@/lib/activity-log";
import type { LogAction } from "@/lib/activity-log";

/* ── Renk & grup eşlemeleri ──────────────────────────────────────── */
const ENTITY_RENK: Record<string, string> = {
  StockItem: "bg-blue-50 text-blue-700",
  StockPurchase: "bg-indigo-50 text-indigo-700",
  Supplier: "bg-purple-50 text-purple-700",
  Vehicle: "bg-amber-50 text-amber-800",
  Part: "bg-emerald-50 text-emerald-700",
  User: "bg-zinc-100 text-zinc-700",
};

const ENTITY_LABEL: Record<string, string> = {
  StockItem: "Stok",
  StockPurchase: "Stok Alımı",
  Supplier: "Tedarikçi",
  Vehicle: "Araç",
  Part: "Parça",
  User: "Personel",
};

const ACTION_RENK: Record<string, string> = {
  ARAC_EKLENDI: "bg-amber-100 text-amber-800",
  ARAC_GUNCELLENDI: "bg-amber-50 text-amber-700",
  ARAC_SILINDI: "bg-red-50 text-red-700",
  ARAC_BITTI: "bg-emerald-50 text-emerald-700",
  ARAC_FIYATLANDIRILDI: "bg-blue-50 text-blue-700",
  ARAC_ODEME_ALINDI: "bg-green-100 text-green-800",
  PARCA_EKLENDI: "bg-emerald-50 text-emerald-700",
  PARCA_SILINDI: "bg-red-50 text-red-600",
  PARCA_FIYAT_GUNCELLENDI: "bg-emerald-50 text-emerald-600",
  STOK_EKLENDI: "bg-blue-50 text-blue-700",
  STOK_GUNCELLENDI: "bg-blue-50 text-blue-600",
  STOK_SILINDI: "bg-red-50 text-red-700",
  STOK_ALIM_KAYDEDILDI: "bg-indigo-50 text-indigo-700",
  TEDARIKCI_EKLENDI: "bg-purple-50 text-purple-700",
  TEDARIKCI_GUNCELLENDI: "bg-purple-50 text-purple-600",
  TEDARIKCI_SILINDI: "bg-red-50 text-red-600",
  USTA_EKLENDI: "bg-zinc-100 text-zinc-700",
  USTA_GUNCELLENDI: "bg-zinc-100 text-zinc-600",
  USTA_SILINDI: "bg-red-50 text-red-600",
};

const GRUPLAR = [
  {
    baslik: "Araç İşlemleri",
    entityler: ["Vehicle", "Part"],
    aksiyonlar: [
      "ARAC_EKLENDI","ARAC_GUNCELLENDI","ARAC_SILINDI",
      "ARAC_BITTI","ARAC_FIYATLANDIRILDI","ARAC_ODEME_ALINDI",
      "PARCA_EKLENDI","PARCA_SILINDI","PARCA_FIYAT_GUNCELLENDI",
    ],
  },
  {
    baslik: "Stok İşlemleri",
    entityler: ["StockItem", "StockPurchase", "Supplier"],
    aksiyonlar: [
      "STOK_EKLENDI","STOK_GUNCELLENDI","STOK_SILINDI",
      "STOK_ALIM_KAYDEDILDI","TEDARIKCI_EKLENDI",
      "TEDARIKCI_GUNCELLENDI","TEDARIKCI_SILINDI",
    ],
  },
  {
    baslik: "Personel İşlemleri",
    entityler: ["User"],
    aksiyonlar: ["USTA_EKLENDI","USTA_GUNCELLENDI","USTA_SILINDI"],
  },
];

const FILTRE_SECENEKLERI = [
  { value: "", label: "Tümü" },
  { value: "arac", label: "Araç" },
  { value: "stok", label: "Stok" },
  { value: "personel", label: "Personel" },
];

function grupIdnden(grup: string) {
  if (grup === "arac") return GRUPLAR[0];
  if (grup === "stok") return GRUPLAR[1];
  if (grup === "personel") return GRUPLAR[2];
  return null;
}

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
    ? {
        OR: [
          { entityName: { contains: ara.trim(), mode: "insensitive" as const } },
          { userName: { contains: ara.trim(), mode: "insensitive" as const } },
          { detail: { contains: ara.trim(), mode: "insensitive" as const } },
        ],
      }
    : {};

  const where = {
    businessId: session.businessId,
    entity: seciliGrup
      ? { in: seciliGrup.entityler }
      : { not: "Security" },
    ...araFiltreleri,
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

  const sayfaSayisi = Math.ceil(toplam / kayitBasina);

  // Tarihe göre gruplandır (aynı gün altında)
  const gunler: { tarih: string; loglar: typeof kayitlar }[] = [];
  for (const log of kayitlar) {
    const tarih = new Date(log.createdAt).toLocaleDateString("tr-TR", {
      day: "2-digit", month: "long", year: "numeric",
    });
    const son = gunler[gunler.length - 1];
    if (son && son.tarih === tarih) {
      son.loglar.push(log);
    } else {
      gunler.push({ tarih, loglar: [log] });
    }
  }

  const araUrl = (params: Record<string, string>) => {
    const p = new URLSearchParams({ grup, ara, sayfa: "1", ...params });
    return `/panel/gecmis?${p.toString()}`;
  };

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-4">
      <div>
        <p className="text-xs font-bold text-[var(--theme-muted)]">Güvenlik</p>
        <h1 className="text-xl font-black text-zinc-900">İşlem Geçmişi</h1>
        <p className="mt-0.5 text-xs text-zinc-500">
          {toplam} kayıt · Güvenlik olayları için{" "}
          <a
            href="/panel/guvenlik-loglari"
            className="font-semibold text-zinc-700 underline hover:text-zinc-900"
          >
            Güvenlik Logları
          </a>{" "}
          sayfasına bakın.
        </p>
      </div>

      {/* ── Arama + filtre ───────────────────────────────────────── */}
      <div className="flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-sm">
        {/* Arama */}
        <form method="get" action="/panel/gecmis" className="flex gap-2">
          <input type="hidden" name="grup" value={grup} />
          <input
            name="ara"
            defaultValue={ara}
            placeholder="Araç plakası, usta adı, parça adı..."
            className="flex-1 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm outline-none focus:border-zinc-400 focus:bg-white"
          />
          <button
            type="submit"
            className="rounded-lg bg-zinc-900 px-4 py-2 text-xs font-bold text-white hover:bg-zinc-700"
          >
            Ara
          </button>
          {ara && (
            <a
              href={araUrl({ ara: "" })}
              className="rounded-lg border border-zinc-200 px-3 py-2 text-xs font-semibold text-zinc-600 hover:bg-zinc-50"
            >
              Temizle
            </a>
          )}
        </form>

        {/* Grup filtreleri */}
        <div className="flex flex-wrap gap-2">
          {FILTRE_SECENEKLERI.map((f) => (
            <a
              key={f.value}
              href={araUrl({ grup: f.value, sayfa: "1" })}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-colors ${
                grup === f.value
                  ? "bg-zinc-900 text-white"
                  : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
              }`}
            >
              {f.label}
            </a>
          ))}
        </div>

        {/* Aktif arama göstergesi */}
        {ara && (
          <p className="text-xs text-zinc-500">
            <span className="font-semibold text-zinc-800">&ldquo;{ara}&rdquo;</span> için{" "}
            {toplam} sonuç
          </p>
        )}
      </div>

      {/* ── Log listesi — günlere göre gruplanmış ────────────────── */}
      {kayitlar.length === 0 ? (
        <div className="rounded-2xl bg-white p-10 text-center shadow-sm">
          <p className="text-sm text-zinc-400">Kayıt bulunamadı.</p>
          {ara && (
            <a href={araUrl({ ara: "" })} className="mt-2 block text-xs font-semibold text-zinc-600 underline">
              Aramayı temizle
            </a>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {gunler.map(({ tarih, loglar: gunLoglar }) => (
            <div key={tarih} className="overflow-hidden rounded-2xl bg-white shadow-sm">
              <div className="border-b border-zinc-100 bg-zinc-50 px-4 py-2">
                <p className="text-xs font-black text-zinc-500">{tarih}</p>
              </div>
              <div className="divide-y divide-zinc-50">
                {gunLoglar.map((log) => {
                  const actionRenk = ACTION_RENK[log.action] ?? "bg-zinc-100 text-zinc-600";
                  const entityRenk = ENTITY_RENK[log.entity] ?? "bg-zinc-100 text-zinc-600";
                  return (
                    <div key={log.id} className="flex flex-wrap items-start justify-between gap-2 px-4 py-3 hover:bg-zinc-50/50">
                      <div className="flex flex-col gap-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-black ${entityRenk}`}>
                            {ENTITY_LABEL[log.entity] ?? log.entity}
                          </span>
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${actionRenk}`}>
                            {LOG_ETIKET[log.action as LogAction] ?? log.action}
                          </span>
                        </div>
                        {log.entityName && (
                          <p className="text-sm font-bold text-zinc-800">{log.entityName}</p>
                        )}
                        {log.detail && (
                          <p className="text-xs text-zinc-500">{log.detail}</p>
                        )}
                        {log.userName && (
                          <p className="text-[11px] text-zinc-400">
                            İşlemi yapan: <span className="font-semibold text-zinc-600">{log.userName}</span>
                          </p>
                        )}
                      </div>
                      <p className="shrink-0 text-[11px] tabular-nums text-zinc-400">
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

      {/* ── Sayfalama ─────────────────────────────────────────────── */}
      {sayfaSayisi > 1 && (
        <div className="flex items-center justify-center gap-2">
          {sayfaNo > 1 && (
            <a
              href={araUrl({ sayfa: String(sayfaNo - 1) })}
              className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold text-zinc-600 hover:bg-zinc-50"
            >
              ← Önceki
            </a>
          )}
          <span className="text-xs text-zinc-500">
            {sayfaNo} / {sayfaSayisi}
          </span>
          {sayfaNo < sayfaSayisi && (
            <a
              href={araUrl({ sayfa: String(sayfaNo + 1) })}
              className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold text-zinc-600 hover:bg-zinc-50"
            >
              Sonraki →
            </a>
          )}
        </div>
      )}
    </div>
  );
}