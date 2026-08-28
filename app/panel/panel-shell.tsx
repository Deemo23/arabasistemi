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

// ── SVG İkon bileşenleri (16×16, stroke tabanlı) ─────────────────
const IkonEv        = () => <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>;
const IkonArac      = () => <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M5 17H3a2 2 0 01-2-2V9a2 2 0 012-2h1l3-4h10l3 4h1a2 2 0 012 2v6a2 2 0 01-2 2h-2"/><circle cx="7.5" cy="17" r="2.5"/><circle cx="16.5" cy="17" r="2.5"/></svg>;
const IkonAracEkle  = () => <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>;
const IkonTamamlanan= () => <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>;
const IkonStok      = () => <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10"/></svg>;
const IkonStokAlim  = () => <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 01-8 0"/></svg>;
const IkonDisiParca = () => <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.07 4.93l-1.41 1.41M4.93 19.07l-1.41-1.41M4.93 4.93l1.41 1.41M19.07 19.07l-1.41-1.41M12 2v2M12 20v2M2 12h2M20 12h2"/></svg>;
const IkonUyari     = () => <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>;
const IkonCiro      = () => <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/></svg>;
const IkonFatura    = () => <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>;
const IkonKasa      = () => <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>;
const IkonUstalar   = () => <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg>;
const IkonTedarikci = () => <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2"/><line x1="12" y1="12" x2="12" y2="17"/><line x1="9.5" y1="14.5" x2="14.5" y2="14.5"/></svg>;
const IkonGecmis    = () => <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>;
const IkonGuvenlik  = () => <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>;
const IkonSifre     = () => <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0110 0v4"/></svg>;

const MENU_IKONLAR: Record<string, React.ReactNode> = {
  "/panel":                    <IkonEv />,
  "/panel/araclar":            <IkonArac />,
  "/panel/araclar/yeni":       <IkonAracEkle />,
  "/panel/tamamlanan-araclar": <IkonTamamlanan />,
  "/panel/stok":               <IkonStok />,
  "/panel/stok-alim":          <IkonStokAlim />,
  "/panel/stok-disi-parcalar": <IkonDisiParca />,
  "/panel/uyarilar":           <IkonUyari />,
  "/panel/ciro":               <IkonCiro />,
  "/panel/faturalar":          <IkonFatura />,
  "/panel/kasa-musteri":       <IkonKasa />,
  "/panel/ustalar":            <IkonUstalar />,
  "/panel/tedarikciler":       <IkonTedarikci />,
  "/panel/gecmis":             <IkonGecmis />,
  "/panel/guvenlik-loglari":   <IkonGuvenlik />,
  "/panel/sifre":              <IkonSifre />,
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
        {/* Logo — sticky, alt ayraçlı */}
        <div
          className="sticky top-0 z-10 px-3 pt-4 pb-3"
          style={{
            background: "var(--theme-sidebar)",
            borderBottom: "1px solid var(--theme-border)",
          }}
        >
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
        <nav className="flex flex-col overflow-y-auto px-2 py-3" style={{ scrollbarWidth: "none", gap: "var(--ot-space-1)" }}>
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
        className="mb-1 px-2 text-[10px] font-black uppercase tracking-[0.12em]"
        style={{ color: "var(--theme-text)", opacity: 0.55 }}
      >
        {title}
      </p>
      <div className="flex flex-col" style={{ gap: "1px" }}>{children}</div>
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
      className="group flex items-center gap-2 rounded-md px-2 py-1.5 text-xs font-semibold transition-all"
      style={
        aktif
          ? {
              background: "color-mix(in srgb, var(--theme-accent) 12%, transparent)",
              color: "var(--theme-text)",
              borderLeft: "2px solid var(--theme-accent)",
              paddingLeft: "calc(0.5rem - 2px)",
            }
          : {
              color: "var(--theme-text)",
              borderLeft: "2px solid transparent",
              paddingLeft: "calc(0.5rem - 2px)",
              opacity: 0.7,
            }
      }
      onMouseEnter={(e) => {
        if (!aktif) {
          const el = e.currentTarget as HTMLElement;
          el.style.opacity = "1";
          el.style.background = "color-mix(in srgb, var(--theme-text) 6%, transparent)";
        }
      }}
      onMouseLeave={(e) => {
        if (!aktif) {
          const el = e.currentTarget as HTMLElement;
          el.style.opacity = "0.7";
          el.style.background = "transparent";
        }
      }}
    >
      {ikon && (
        <span
          className="shrink-0 flex items-center"
          style={{ color: aktif ? "var(--theme-accent)" : "currentColor", opacity: aktif ? 1 : 0.65 }}
        >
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