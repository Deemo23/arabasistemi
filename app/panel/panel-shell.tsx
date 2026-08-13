"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cikisYap } from "@/app/actions/auth";
import ThemeToggle from "@/app/theme-toggle";

type PanelShellProps = {
  children: React.ReactNode;
  kullaniciAdi: string;
  isYonetici: boolean;
};

export default function PanelShell({
  children,
  kullaniciAdi,
  isYonetici,
}: PanelShellProps) {
  const pathname = usePathname();
  const themeClass = temaSinifiBul(pathname, isYonetici);

  return (
    <div
      className={`panel-theme ${themeClass} flex min-h-full flex-1 bg-[var(--theme-bg)] text-[var(--theme-text)]`}
    >
      <aside className="hidden w-52 shrink-0 flex-col border-r border-[var(--theme-border)] bg-[var(--theme-sidebar)] px-3 py-4 shadow-sm md:flex">
        <Link href="/panel" className="mb-6 flex items-center gap-2 text-base font-black">
          <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-[var(--theme-accent)] text-xs text-[var(--theme-text)]">
            O
          </span>
          OtoPanel
        </Link>

        <nav className="flex flex-col gap-4">
          {isYonetici ? (
            <>
              <MenuGroup title="Genel">
                <MenuLink href="/panel">Ana Sayfa</MenuLink>
                <MenuLink href="/panel/uyarilar">Uyarılar</MenuLink>
              </MenuGroup>
              <MenuGroup title="Araç İşleri">
                <MenuLink href="/panel/araclar">Araçlar</MenuLink>
                <MenuLink href="/panel/araclar/yeni">Araç Ekle</MenuLink>
              </MenuGroup>
              <MenuGroup title="Stok">
                <MenuLink href="/panel/stok">Stok Listesi</MenuLink>
                <MenuLink href="/panel/stok-alim">Stok Alımı</MenuLink>
                <MenuLink href="/panel/tedarikciler">Tedarikçiler</MenuLink>
              </MenuGroup>
              <MenuGroup title="Finans">
                <MenuLink href="/panel/ciro">Cari Ekstre</MenuLink>
                <MenuLink href="/panel/gecmis">İşlem Geçmişi</MenuLink>
                <MenuLink href="/panel/guvenlik-loglari">Güvenlik Logları</MenuLink>
              </MenuGroup>
              <MenuGroup title="Personel">
                <MenuLink href="/panel/ustalar">Ustalar</MenuLink>
              </MenuGroup>
              <MenuGroup title="Hesap">
                <MenuLink href="/panel/sifre">Şifre Değiştir</MenuLink>
              </MenuGroup>
            </>
          ) : (
            <>
              <MenuGroup title="Araç İşleri">
                <MenuLink href="/panel">Araçlarım</MenuLink>
                <MenuLink href="/panel/araclar/yeni">Araç Ekle</MenuLink>
              </MenuGroup>
              <MenuGroup title="Hesap">
                <MenuLink href="/panel/sifre">Şifre Değiştir</MenuLink>
              </MenuGroup>
            </>
          )}
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 border-b border-[var(--theme-border)] bg-[var(--theme-surface)]/90 backdrop-blur">
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 sm:px-5">
            <Link href="/panel" className="text-sm font-black md:hidden">
              OtoPanel
            </Link>

            <div className="ml-auto flex items-center gap-2">
              <ThemeToggle />
              <span className="rounded-full bg-[var(--theme-accent-soft)] px-2.5 py-1 text-xs font-bold text-[var(--theme-text)]">
                {kullaniciAdi}
              </span>
              <form action={cikisYap}>
                <button
                  type="submit"
                  className="rounded-lg border border-[var(--theme-border)] bg-[var(--theme-surface)] px-2.5 py-1 text-xs font-bold text-[var(--theme-text)] transition-colors hover:bg-[var(--theme-surface-soft)]"
                >
                  Çıkış Yap
                </button>
              </form>
            </div>
          </div>

          <nav className="flex gap-1.5 overflow-x-auto px-3 pb-2 text-xs md:hidden">
            {isYonetici ? (
              <>
                <MenuLink href="/panel">Ana Sayfa</MenuLink>
                <MenuLink href="/panel/uyarilar">Uyarılar</MenuLink>
                <MenuLink href="/panel/araclar">Araçlar</MenuLink>
                <MenuLink href="/panel/araclar/yeni">Araç Ekle</MenuLink>
                <MenuLink href="/panel/stok">Stok</MenuLink>
                <MenuLink href="/panel/stok-alim">Alım</MenuLink>
                <MenuLink href="/panel/tedarikciler">Tedarikçi</MenuLink>
                <MenuLink href="/panel/ciro">Cari Ekstre</MenuLink>
                <MenuLink href="/panel/gecmis">Geçmiş</MenuLink>
                <MenuLink href="/panel/guvenlik-loglari">Güvenlik</MenuLink>
                <MenuLink href="/panel/ustalar">Ustalar</MenuLink>
                <MenuLink href="/panel/sifre">Şifre</MenuLink>
              </>
            ) : (
              <>
                <MenuLink href="/panel">Araçlarım</MenuLink>
                <MenuLink href="/panel/araclar/yeni">Araç Ekle</MenuLink>
                <MenuLink href="/panel/sifre">Şifre</MenuLink>
              </>
            )}
          </nav>
        </header>

        <main className="flex flex-1 flex-col px-3 py-4 sm:px-5">{children}</main>
      </div>
    </div>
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

function MenuGroup({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <p className="mb-1.5 px-2 text-[10px] font-black uppercase tracking-widest text-[var(--theme-muted)]">
        {title}
      </p>
      <div className="flex flex-col gap-1">{children}</div>
    </div>
  );
}

function MenuLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="rounded-xl bg-[var(--theme-accent-soft)] px-2.5 py-1.5 text-xs font-bold text-[var(--theme-text)] transition-colors hover:bg-[var(--theme-accent)]"
    >
      {children}
    </Link>
  );
}
