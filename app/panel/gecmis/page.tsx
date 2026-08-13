import { verifyAdmin } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { tarihSaatYaz } from "@/lib/tarih";
import { LOG_ETIKET } from "@/lib/activity-log";
import type { LogAction } from "@/lib/activity-log";

const ENTITY_RENK: Record<string, string> = {
  StockItem: "bg-blue-50 text-blue-700",
  StockPurchase: "bg-red-50 text-red-700",
  Supplier: "bg-purple-50 text-purple-700",
  Vehicle: "bg-amber-50 text-amber-700",
  Part: "bg-green-50 text-green-700",
  User: "bg-zinc-100 text-zinc-700",
};

export default async function GecmisPage({
  searchParams,
}: {
  searchParams: Promise<{ sayfa?: string; entity?: string }>;
}) {
  const session = await verifyAdmin();
  const { sayfa = "1", entity = "" } = await searchParams;
  const sayfaNo = Math.max(1, parseInt(sayfa, 10) || 1);
  const kayitBasina = 50;

  const where = {
    businessId: session.businessId,
    entity: { not: "Security" },
    ...(entity ? { entity } : {}),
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

  const entityler = [
    { value: "", label: "Tümü" },
    { value: "StockItem", label: "Stok" },
    { value: "StockPurchase", label: "Alımlar" },
    { value: "Supplier", label: "Tedarikçiler" },
    { value: "Vehicle", label: "Araçlar" },
    { value: "Part", label: "Parçalar" },
    { value: "User", label: "Ustalar" },
  ];

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-4">
      <div>
        <p className="text-xs font-bold text-[var(--theme-muted)]">Sistem</p>
        <h1 className="text-xl font-black text-zinc-900">İşlem Geçmişi</h1>
        <p className="mt-1 text-xs text-zinc-500">
          {toplam} kayıt · Stok, araç ve personel işlemleri. Güvenlik olayları için{" "}
          <a
            href="/panel/guvenlik-loglari"
            className="font-semibold text-zinc-700 underline hover:text-zinc-900"
          >
            Güvenlik Logları
          </a>
          .
        </p>
      </div>

      {/* Filtreler */}
      <div className="flex flex-wrap gap-2">
        {entityler.map((e) => (
          <a
            key={e.value}
            href={`/panel/gecmis?entity=${e.value}`}
            className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-colors ${
              entity === e.value
                ? "bg-zinc-900 text-white"
                : "bg-white text-zinc-600 shadow-sm hover:bg-zinc-50"
            }`}
          >
            {e.label}
          </a>
        ))}
      </div>

      {/* Log listesi */}
      <div className="overflow-hidden rounded-2xl bg-white shadow-sm">
        {kayitlar.length === 0 ? (
          <p className="p-6 text-center text-sm text-zinc-400">Henüz kayıt yok.</p>
        ) : (
          <div className="divide-y divide-zinc-100">
            {kayitlar.map((log) => (
              <div key={log.id} className="flex flex-wrap items-start justify-between gap-2 px-4 py-3">
                <div className="flex flex-col gap-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-black ${
                        ENTITY_RENK[log.entity] ?? "bg-zinc-100 text-zinc-600"
                      }`}
                    >
                      {log.entity}
                    </span>
                    <p className="text-sm font-bold text-zinc-800">
                      {LOG_ETIKET[log.action as LogAction] ?? log.action}
                    </p>
                  </div>
                  {log.entityName && (
                    <p className="text-xs font-semibold text-zinc-600">{log.entityName}</p>
                  )}
                  {log.detail && (
                    <p className="text-xs text-zinc-400">{log.detail}</p>
                  )}
                  {log.userName && (
                    <p className="text-[11px] text-zinc-400">İşlemi yapan: {log.userName}</p>
                  )}
                </div>
                <p className="shrink-0 text-[11px] text-zinc-400">
                  {tarihSaatYaz(log.createdAt)}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Sayfalama */}
      {sayfaSayisi > 1 && (
        <div className="flex items-center justify-center gap-2">
          {sayfaNo > 1 && (
            <a
              href={`/panel/gecmis?entity=${entity}&sayfa=${sayfaNo - 1}`}
              className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold text-zinc-600 hover:bg-zinc-50"
            >
              Önceki
            </a>
          )}
          <span className="text-xs text-zinc-500">
            {sayfaNo} / {sayfaSayisi}
          </span>
          {sayfaNo < sayfaSayisi && (
            <a
              href={`/panel/gecmis?entity=${entity}&sayfa=${sayfaNo + 1}`}
              className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold text-zinc-600 hover:bg-zinc-50"
            >
              Sonraki
            </a>
          )}
        </div>
      )}
    </div>
  );
}