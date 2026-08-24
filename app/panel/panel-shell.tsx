"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cikisYap } from "@/app/actions/auth";
import ThemeToggle from "@/app/theme-toggle";

type PanelShellProps = {
  children: React.ReactNode;
  kullaniciAdi: string;
  isYonetici: boolean;
  dusukStokSayisi?: number;
};

// İkon haritası — her href için SVG path veya emoji
const MENU_IKONLAR: Record<string, string> = {
  "/panel":                      "🏠",
  "/panel/araclar":              "🚗",
  "/panel/araclar/yeni":         "➕",
  "/panel/tamamlanan-araclar":   "✅",
  "/panel/stok":                 "📦",
  "/panel/stok-alim":            "🛒",
  "/panel/stok-disi-parcalar":   "🔩",
  "/panel/uyarilar":             "⚠️",
  "/panel/ciro":                 "💰",
  "/panel/faturalar":            "🧾",
  "/panel/kasa-musteri":         "💵",
  "/panel/ustalar":              "👷",
  "/panel/tedarikciler":         "🏭",
  "/panel/gecmis":               "📋",
  "/panel/guvenlik-loglari":     "🔐",
  "/panel/sifre":                "🔑",
};

export default function PanelShell({
  children,
  kullaniciAdi,
  isYonetici,
  dusukStokSayisi = 0,
}: PanelShellProps) {
  const pathname = usePathname();
  const themeClass = temaSinifiBul(pathname, isYonetici);

  return (
    <div
      className={`panel-theme ${themeClass} flex min-h-full flex-1`}
      style={{ background: "var(--theme-bg)", color: "var(--theme-text)" }}
    >
      {/* ── Sidebar ── */}
      <aside
        className="hidden w-56 shrink-0 flex-col md:flex"
        style={{
          background: "var(--theme-sidebar)",
          borderRight: "1px solid var(--theme-border)",
        }}
      >
        {/* Logo — sticky */}
        <div className="sticky top-0 z-10 px-3 pt-5 pb-3"
          style={{ background: "var(--theme-sidebar)", borderBottom: "1px solid var(--theme-border)" }}>
          <Link href="/panel" className="flex items-center gap-2.5">
            <span
              className="flex h-7 w-7 items-center justify-center rounded-xl text-xs font-black"
              style={{ background: "var(--theme-accent)", color: "#0d0d0d" }}
            >
              O
            </span>
            <span className="text-sm font-black tracking-tight" style={{ color: "var(--theme-text)" }}>
              OtoPanel
            </span>
          </Link>
        </div>

        {/* Scrollable nav */}
        <nav className="flex flex-col gap-1 overflow-y-auto px-3 py-4" style={{ scrollbarWidth: "none" }}>
          {isYonetici ? (
            <>
              <MenuGroup title="Genel">
                <MenuLink href="/panel" pathname={pathname}>Ana Sayfa</MenuLink>
              </MenuGroup>
              <GroupDivider />
              <MenuGroup title="Araç İşleri">
                <MenuLink href="/panel/araclar" pathname={pathname}>Araçlar</MenuLink>
                <MenuLink href="/panel/araclar/yeni" pathname={pathname}>Araç Ekle</MenuLink>
                <MenuLink href="/panel/tamamlanan-araclar" pathname={pathname}>Tamamlanan Araçlar</MenuLink>
              </MenuGroup>
              <GroupDivider />
              <MenuGroup title="Stok">
                <MenuLink href="/panel/stok" pathname={pathname}>Stok Listesi</MenuLink>
                <MenuLink href="/panel/stok-alim" pathname={pathname}>Stok Alımı</MenuLink>
                <MenuLink href="/panel/stok-disi-parcalar" pathname={pathname}>Stok Dışı Parçalar</MenuLink>
                <MenuLink href="/panel/uyarilar" pathname={pathname} badge={dusukStokSayisi}>
                  Uyarılar
                </MenuLink>
              </MenuGroup>
              <GroupDivider />
              <MenuGroup title="Finans">
                <MenuLink href="/panel/ciro" pathname={pathname}>Cari Ekstre</MenuLink>
                <MenuLink href="/panel/faturalar" pathname={pathname}>Faturalar</MenuLink>
                <MenuLink href="/panel/kasa-musteri" pathname={pathname}>Kasa Müşterisi</MenuLink>
              </MenuGroup>
              <GroupDivider />
              <MenuGroup title="Kayıt">
                <MenuLink href="/panel/ustalar" pathname={pathname}>Ustalar</MenuLink>
                <MenuLink href="/panel/tedarikciler" pathname={pathname}>Tedarikçiler</MenuLink>
              </MenuGroup>
              <GroupDivider guvenlik />
              <MenuGroup title="Güvenlik">
                <MenuLink href="/panel/gecmis" pathname={pathname}>İşlem Geçmişi</MenuLink>
                <MenuLink href="/panel/guvenlik-loglari" pathname={pathname}>Güvenlik Logları</MenuLink>
                <MenuLink href="/panel/sifre" pathname={pathname}>Şifre Değiştir</MenuLink>
              </MenuGroup>
            </>
          ) : (
            <>
              <MenuGroup title="Araç İşleri">
                <MenuLink href="/panel" pathname={pathname}>Araçlarım</MenuLink>
                <MenuLink href="/panel/araclar/yeni" pathname={pathname}>Araç Ekle</MenuLink>
              </MenuGroup>
              <GroupDivider guvenlik />
              <MenuGroup title="Hesap">
                <MenuLink href="/panel/sifre" pathname={pathname}>Şifre Değiştir</MenuLink>
              </MenuGroup>
            </>
          )}
        </nav>
      </aside>

      {/* ── İçerik alanı ── */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Üst bar */}
        <header
          className="sticky top-0 z-10 backdrop-blur"
          style={{
            background: "color-mix(in srgb, var(--theme-surface) 92%, transparent)",
            borderBottom: "1px solid var(--theme-border)",
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 sm:px-6">
            <Link
              href="/panel"
              className="text-sm font-black md:hidden"
              style={{ color: "var(--theme-text)" }}
            >
              OtoPanel
            </Link>

            <div className="ml-auto flex items-center gap-2">
              <ThemeToggle />
              <span
                className="rounded-full px-3 py-1 text-xs font-black"
                style={{ background: "var(--theme-accent)", color: "#0d0d0d" }}
              >
                {kullaniciAdi}
              </span>
              <form action={cikisYap}>
                <button
                  type="submit"
                  className="rounded-lg px-2.5 py-1 text-xs font-bold transition hover:opacity-80"
                  style={{
                    border: "1px solid var(--theme-border)",
                    background: "transparent",
                    color: "var(--theme-muted)",
                  }}
                >
                  Çıkış Yap
                </button>
              </form>
            </div>
          </div>

          {/* Mobil yatay menü */}
          <nav className="flex gap-1 overflow-x-auto px-4 pb-2 text-xs md:hidden">
            {isYonetici ? (
              <>
                <MenuLink href="/panel" pathname={pathname}>Ana Sayfa</MenuLink>
                <MenuLink href="/panel/araclar" pathname={pathname}>Araçlar</MenuLink>
                <MenuLink href="/panel/araclar/yeni" pathname={pathname}>Araç Ekle</MenuLink>
                <MenuLink href="/panel/tamamlanan-araclar" pathname={pathname}>Tamamlanan</MenuLink>
                <MenuLink href="/panel/stok" pathname={pathname}>Stok</MenuLink>
                <MenuLink href="/panel/stok-alim" pathname={pathname}>Alım</MenuLink>
                <MenuLink href="/panel/uyarilar" pathname={pathname} badge={dusukStokSayisi}>Uyarılar</MenuLink>
                <MenuLink href="/panel/ciro" pathname={pathname}>Cari Ekstre</MenuLink>
                <MenuLink href="/panel/faturalar" pathname={pathname}>Faturalar</MenuLink>
                <MenuLink href="/panel/kasa-musteri" pathname={pathname}>Kasa</MenuLink>
                <MenuLink href="/panel/ustalar" pathname={pathname}>Ustalar</MenuLink>
                <MenuLink href="/panel/tedarikciler" pathname={pathname}>Tedarikçiler</MenuLink>
                <MenuLink href="/panel/gecmis" pathname={pathname}>Geçmiş</MenuLink>
                <MenuLink href="/panel/guvenlik-loglari" pathname={pathname}>Güvenlik</MenuLink>
                <MenuLink href="/panel/sifre" pathname={pathname}>Şifre</MenuLink>
              </>
            ) : (
              <>
                <MenuLink href="/panel" pathname={pathname}>Araçlarım</MenuLink>
                <MenuLink href="/panel/araclar/yeni" pathname={pathname}>Araç Ekle</MenuLink>
                <MenuLink href="/panel/sifre" pathname={pathname}>Şifre</MenuLink>
              </>
            )}
          </nav>
        </header>

        <main className="flex flex-1 flex-col px-4 py-5 sm:px-6">{children}</main>
      </div>
    </div>
  );
}

function GroupDivider({ guvenlik }: { guvenlik?: boolean }) {
  return (
    <div
      className="my-1"
      style={{
        height: "1px",
        background: guvenlik ? "var(--theme-accent-soft)" : "var(--theme-border)",
        opacity: guvenlik ? 0.6 : 0.8,
      }}
    />
  );
}

function temaSinifiBul(pathname: string, isYonetici: boolean) {
  if (pathname.startsWith("/panel/uyarilar")) return "theme-home";
  if (pathname.startsWith("/panel/stok-alim")) return "theme-add";
  if (pathname.startsWith("/panel/araclar/yeni")) return "theme-add";
  if (pathname.startsWith("/panel/stok")) return "theme-add";
  if (pathname.startsWith("/panel/sifre")) return "theme-home";
  if (pathname.startsWith("/panel/ustalar")) return "theme-mechanics";
  if (pathname.startsWith("/panel/tedarikciler")) return "theme-add";
  if (pathname.startsWith("/panel/ciro")) return "theme-home";
  if (pathname.startsWith("/panel/gecmis")) return "theme-home";
  if (pathname.startsWith("/panel/guvenlik-loglari")) return "theme-home";
  if (pathname.startsWith("/panel/araclar")) return "theme-vehicles";
  return isYonetici ? "theme-home" : "theme-vehicles";
}

function MenuGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p
        className="mb-1.5 px-2 text-[10px] font-black uppercase tracking-[0.12em]"
        style={{ color: "var(--theme-text)", opacity: 0.45 }}
      >
        {title}
      </p>
      <div className="flex flex-col gap-0.5">{children}</div>
    </div>
  );
}

function MenuLink({
  href,
  children,
  pathname,
  badge,
}: {
  href: string;
  children: React.ReactNode;
  pathname: string;
  badge?: number;
}) {
  const aktif = (() => {
    if (href === "/panel") return pathname === "/panel";
    if (pathname === href) return true;
    if (pathname.startsWith(href + "/")) {
      const sonEk = pathname.slice(href.length + 1);
      const statikSegmentler = ["yeni", "stok-alim"];
      if (statikSegmentler.some((s) => sonEk === s || sonEk.startsWith(s + "/"))) return false;
      return true;
    }
    return false;
  })();

  const ikon = MENU_IKONLAR[href];

  return (
    <Link
      href={href}
      className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-bold transition-all"
      style={
        aktif
          ? {
              background: "var(--theme-accent-soft)",
              color: "var(--theme-accent)",
              borderLeft: "3px solid var(--theme-accent)",
              paddingLeft: "calc(0.625rem - 3px)",
            }
          : {
              color: "var(--theme-text)",
              borderLeft: "3px solid transparent",
              paddingLeft: "calc(0.625rem - 3px)",
              opacity: 0.85,
            }
      }
      onMouseEnter={(e) => {
        if (!aktif) {
          (e.currentTarget as HTMLElement).style.opacity = "1";
          (e.currentTarget as HTMLElement).style.background = "var(--theme-surface-soft)";
        }
      }}
      onMouseLeave={(e) => {
        if (!aktif) {
          (e.currentTarget as HTMLElement).style.opacity = "0.85";
          (e.currentTarget as HTMLElement).style.background = "transparent";
        }
      }}
    >
      {ikon && (
        <span className="text-[13px] leading-none shrink-0" style={{ opacity: aktif ? 1 : 0.6 }}>
          {ikon}
        </span>
      )}
      <span className="flex flex-1 items-center justify-between">
        {children}
        {badge !== undefined && badge > 0 && (
          <span
            className="ml-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-black"
            style={{ background: "#ef4444", color: "#fff" }}
          >
            {badge}
          </span>
        )}
      </span>
    </Link>
  );
}