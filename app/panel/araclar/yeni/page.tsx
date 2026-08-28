import Link from "next/link";
import { verifySession } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import AracEkleForm from "@/app/panel/araclar/yeni/arac-ekle-form";

export default async function AracEklePage() {
  const session = await verifySession();
  const ustalar =
    session.role === "ADMIN"
      ? await prisma.user.findMany({
          where: { businessId: session.businessId, role: "MECHANIC" },
          orderBy: { name: "asc" },
          select: { id: true, name: true, email: true },
        })
      : [];

  return (
    <div
      className="mx-auto flex w-full max-w-2xl flex-col"
      style={{ gap: "var(--ot-space-4)" }}
    >
      <Link
        href={session.role === "ADMIN" ? "/panel/araclar" : "/panel"}
        style={{ fontSize: "var(--ot-text-label-size)", fontWeight: 700, color: "var(--ot-brand)" }}
        className="hover:underline"
      >
        ← Geri
      </Link>

      <div
        className="rounded-2xl p-4"
        style={{
          border: "1px solid var(--ot-border-subtle)",
          background: "var(--ot-surface-raised)",
          boxShadow: "var(--ot-shadow-sm)",
        }}
      >
        <div className="mb-4">
          <p style={{ fontSize: "var(--ot-text-label-size)", fontWeight: 700, letterSpacing: "var(--ot-text-label-spacing)", textTransform: "uppercase", color: "var(--ot-text-muted)" }}>
            Araç İşleri
          </p>
          <h1
            style={{
              fontSize: "var(--ot-text-heading-size)",
              fontWeight: 900,
              color: "var(--ot-text-primary)",
              lineHeight: 1.2,
            }}
          >
            Yeni Araç Kaydı
          </h1>
        </div>
        <AracEkleForm kullaniciRolu={session.role} ustalar={ustalar} />
      </div>
    </div>
  );
}