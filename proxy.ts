import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { decryptSessionToken, SESSION_COOKIE_NAME } from "@/lib/session";

const PUBLIC_ROUTES = ["/giris"];

export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const isPublicRoute = PUBLIC_ROUTES.includes(path);

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = await decryptSessionToken(token);

  if (!isPublicRoute && path !== "/" && !session) {
    return NextResponse.redirect(new URL("/giris", request.url));
  }

  if (isPublicRoute && session) {
    return NextResponse.redirect(new URL("/panel", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|.*\\.(?:png|jpg|jpeg|svg|ico)$).*)"],
};
