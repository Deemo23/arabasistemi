import { verifyAdmin } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { tarihSaatYaz } from "@/lib/tarih";
import {
  GUVENLIK_ACIKLAMA,
  GUVENLIK_AKSIYONLARI,
  LOG_ETIKET,
  guvenlikAksiyonuMu,
} from "@/lib/activity-log";

const AKSIYON_RENK: Record<string, string> = {
  GIRIS_BASARISIZ: "bg-amber-50 text-amber-800",
  GIRIS_KILITLI: "bg-orange-50 text-orange-800",
  YETKI_REDDI: "bg-red-50 text-red-800",
  UPLOAD_REDDI: "bg-violet-50 text-violet-800",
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
    action: turGecerli
      ? turGecerli
      : { in: [...GUVENLIK_AKSIYONLARI] },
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
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-4">
      <div>
        <p className="text-xs font-bold text-[var(--theme-muted)]">Sistem</p>
        <h1 className="text-xl font-black text-zinc-900">Güvenlik Logları</h1>
        <p className="mt-1 text-xs text-zinc-500">
          {toplam} kayıt · Salt okunur denetim izi. Şifre veya oturum anahtarı
          burada tutulmaz; kayıtlar silinemez / düzenlenemez.
        </p>
      </div>

      <div className="rounded-2xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-xs text-zinc-600">
        <p className="font-bold text-zinc-800">Ne görürsünüz?</p>
        <ul className="mt-1 list-inside list-disc space-y-0.5">
          <li>Yanlış şifre ile giriş denemeleri (bilinen hesaplar)</li>
          <li>Kilitliyken tekrar denenen girişler</li>
          <li>Yetkisiz araç / kayıt erişim denemeleri</li>
          <li>Reddedilen veya şüpheli dosya yükleme / okuma denemeleri</li>
        </ul>
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTRELER.map((f) => (
          <a
            key={f.value || "tumu"}
            href={`/panel/guvenlik-loglari?tur=${f.value}`}
            className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-colors ${
              turGecerli === f.value
                ? "bg-zinc-900 text-white"
                : "bg-white text-zinc-600 shadow-sm hover:bg-zinc-50"
            }`}
          >
            {f.label}
          </a>
        ))}
      </div>

      <div className="overflow-hidden rounded-2xl bg-white shadow-sm">
        {kayitlar.length === 0 ? (
          <p className="p-6 text-center text-sm text-zinc-400">
            Henüz güvenlik kaydı yok.
          </p>
        ) : (
          <div className="divide-y divide-zinc-100">
            {kayitlar.map((log) => {
              const aksiyon = guvenlikAksiyonuMu(log.action)
                ? log.action
                : null;
              const baslik = aksiyon
                ? LOG_ETIKET[aksiyon]
                : log.action;
              const aciklama = aksiyon ? GUVENLIK_ACIKLAMA[aksiyon] : null;

              return (
                <article
                  key={log.id}
                  className="flex flex-col gap-1.5 px-4 py-3 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="flex min-w-0 flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-black ${
                          AKSIYON_RENK[log.action] ?? "bg-zinc-100 text-zinc-600"
                        }`}
                      >
                        {baslik}
                      </span>
                    </div>
                    {aciklama && (
                      <p className="text-xs text-zinc-500">{aciklama}</p>
                    )}
                    {log.entityName && (
                      <p className="text-xs font-semibold text-zinc-700">
                        Hedef: {log.entityName}
                      </p>
                    )}
                    {log.detail && (
                      <p className="text-xs text-zinc-500">{log.detail}</p>
                    )}
                    <p className="text-[11px] text-zinc-400">
                      {log.userName
                        ? `İlgili kullanıcı: ${log.userName}`
                        : "İlgili kullanıcı: —"}
                    </p>
                  </div>
                  <time
                    dateTime={log.createdAt.toISOString()}
                    className="shrink-0 text-[11px] text-zinc-400"
                  >
                    {tarihSaatYaz(log.createdAt)}
                  </time>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {sayfaSayisi > 1 && (
        <div className="flex items-center justify-center gap-2">
          {sayfaNo > 1 && (
            <a
              href={`/panel/guvenlik-loglari?tur=${turGecerli}&sayfa=${sayfaNo - 1}`}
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
              href={`/panel/guvenlik-loglari?tur=${turGecerli}&sayfa=${sayfaNo + 1}`}
              className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold text-zinc-600 hover:bg-zinc-50"
            >
              Sonraki
            </a>
          )}
        </div>
      )}

      {/* Salt okunur: sil / düzenle / dışa aktar aksiyonu yok */}
    </div>
  );
}
