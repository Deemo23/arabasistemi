import { redirect } from "next/navigation";
import { getOptionalSession } from "@/lib/dal";

export default async function AnaSayfa() {
  const session = await getOptionalSession();

  if (session) {
    redirect("/panel");
  }

  redirect("/giris");
}
