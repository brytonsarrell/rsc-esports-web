import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  // Only routes that read the session. Public pages stay static and skip this.
  matcher: [
    "/members/:path*",
    "/apply/:path*",
    "/login",
    "/auth/:path*",
    "/no-access",
    "/api/:path*",
  ],
};
