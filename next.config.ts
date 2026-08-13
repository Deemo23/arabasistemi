import type { NextConfig } from "next";

/**
 * Tarayıcıya gönderilen güvenlik kuralları.
 * HSTS yalnızca production + HTTPS ortamında eklenir (localhost HTTP'yi bozmasın).
 */
const guvenlikHeaderlari: { key: string; value: string }[] = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "same-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  {
    key: "Content-Security-Policy",
    // frame-ancestors: clickjacking. Diğerleri Next.js (inline script/style) ile uyumlu.
    value: [
      "frame-ancestors 'none'",
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob:",
      "font-src 'self' data:",
      "connect-src 'self'",
    ].join("; "),
  },
];

if (process.env.NODE_ENV === "production") {
  guvenlikHeaderlari.push({
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  });
}

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: guvenlikHeaderlari,
      },
    ];
  },
};

export default nextConfig;
