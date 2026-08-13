import { ARAC_DURUM_ETIKET, type AracDurum } from "@/lib/arac-durum";

export default function DurumEtiketi({ durum }: { durum: AracDurum | string }) {
  const stil =
    durum === "CLOSED"
      ? "bg-emerald-50 text-emerald-800"
      : durum === "READY"
        ? "bg-sky-50 text-sky-800"
        : durum === "WAITING_PARTS"
          ? "bg-amber-50 text-amber-800"
          : durum === "IN_REPAIR"
            ? "bg-orange-50 text-orange-800"
            : "bg-zinc-100 text-zinc-700";

  return (
    <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${stil}`}>
      {ARAC_DURUM_ETIKET[durum as AracDurum] ?? durum}
    </span>
  );
}
