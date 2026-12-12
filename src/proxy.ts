import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

export function proxy(request: NextRequest) {
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
    return request.nextUrl.pathname.startsWith("/api/")
      ? NextResponse.json(
          { error: "Accounts are not configured" },
          { status: 503 },
        )
      : NextResponse.redirect(new URL("/", request.url));
  }
  return updateSession(request);
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/medications/:path*",
    "/health/:path*",
    "/notifications/:path*",
    "/settings/:path*",
    "/profile/:path*",
    "/reports/:path*",
    "/report/:path*",
    "/login",
    "/register",
    "/auth/:path*",
    "/api/:path*",
  ],
};
