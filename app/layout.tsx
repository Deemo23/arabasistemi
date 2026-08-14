import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Script from "next/script";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Tamirci Dükkanı Yönetim Sistemi",
  description: "Tamirci dükkanı için araç ve usta takip sistemi",
};

// Flicker önleme: sayfa render edilmeden önce doğru tema class'ını ekle
const temaScript = `
(function(){
  try {
    var t = localStorage.getItem('tema');
    var koyu = t === 'dark' || (!t && window.matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.classList.add(koyu ? 'dark' : 'light');
  } catch(e) {}
})();
`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="tr"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <Script id="tema-init" strategy="beforeInteractive">
          {temaScript}
        </Script>
        {children}
      </body>
    </html>
  );
}
