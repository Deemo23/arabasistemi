import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";

export const verifySession = cache(async () => {
  const session = await getSession();

  if (!session?.userId) {
    redirect("/giris");
  }

  return session;
});

export const verifyAdmin = cache(async () => {
  const session = await verifySession();

  if (session.role !== "ADMIN") {
    redirect("/panel");
  }

  return session;
});

/** Sayfayı kırmadan mevcut oturumu döndürür, yönlendirme yapmaz. */
export const getOptionalSession = cache(async () => {
  return getSession();
});
