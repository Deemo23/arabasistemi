import { redirect } from "next/navigation";

// Eski sayfa: fiyat/işçilik bilgisi içeriyordu.
// Usta araç listesi artık /panel altındaki "Araçlarım" görünümünde.
export default function AraclarimSayfasi() {
  redirect("/panel");
}
