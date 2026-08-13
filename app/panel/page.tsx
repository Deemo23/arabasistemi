import { verifySession } from "@/lib/dal";
import YoneticiAnaSayfa from "@/app/panel/yonetici-ana-sayfa";
import UstaAnaSayfa from "@/app/panel/usta-ana-sayfa";

export default async function PanelSayfasi({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const session = await verifySession();

  if (session.role === "ADMIN") {
    return <YoneticiAnaSayfa />;
  }

  return <UstaAnaSayfa searchParams={searchParams} />;
}
