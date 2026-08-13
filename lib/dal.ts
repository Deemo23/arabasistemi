import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { deleteSession, getSession } from "@/lib/session";

export type VerifiedSession = {
  userId: string;
  name: string;
  role: "ADMIN" | "MECHANIC";
  businessId: string;
  tokenVersion: number;
};

export const verifySession = cache(async (): Promise<VerifiedSession> => {
  const session = await getSession();

  if (!session?.userId) {
    redirect("/giris");
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      name: true,
      role: true,
      businessId: true,
      tokenVersion: true,
    },
  });

  if (!user || user.tokenVersion !== session.tokenVersion) {
    await deleteSession();
    redirect("/giris");
  }

  return {
    userId: user.id,
    name: user.name,
    role: user.role,
    businessId: user.businessId,
    tokenVersion: user.tokenVersion,
  };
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
  const session = await getSession();
  if (!session?.userId) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      name: true,
      role: true,
      businessId: true,
      tokenVersion: true,
    },
  });

  if (!user || user.tokenVersion !== session.tokenVersion) {
    return null;
  }

  return {
    userId: user.id,
    name: user.name,
    role: user.role,
    businessId: user.businessId,
    tokenVersion: user.tokenVersion,
  };
});
