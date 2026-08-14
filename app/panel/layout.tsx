import { verifySession } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import PanelShell from "./panel-shell";

export default async function PanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await verifySession();
  const isYonetici = session.role === "ADMIN";
  const kullaniciAdi = isYonetici ? "Yönetici Girişi" : `${session.name} Usta`;

  // Düşük stok sayısını çek (sadece yöneticiler için)
  let dusukStokSayisi = 0;
  if (isYonetici) {
    dusukStokSayisi = await prisma.stockItem.count({
      where: { businessId: session.businessId, quantity: { lte: 2 } },
    });
  }

  return (
    <PanelShell kullaniciAdi={kullaniciAdi} isYonetici={isYonetici} dusukStokSayisi={dusukStokSayisi}>
      {children}
    </PanelShell>
  );
}
