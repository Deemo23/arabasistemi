import { verifySession } from "@/lib/dal";
import PanelShell from "./panel-shell";

export default async function PanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await verifySession();
  const isYonetici = session.role === "ADMIN";
  const kullaniciAdi = isYonetici ? "Yönetici Girişi" : `${session.name} Usta`;

  return (
    <PanelShell kullaniciAdi={kullaniciAdi} isYonetici={isYonetici}>
      {children}
    </PanelShell>
  );
}
