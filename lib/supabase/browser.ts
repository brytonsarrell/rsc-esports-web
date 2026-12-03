import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "@/lib/database.types";
import { AUTH_COOKIE_NAME, supabaseKey, supabaseUrl } from "./config";

let client: ReturnType<typeof createBrowserClient<Database>> | undefined;

/** Browser client — used only for the Realtime notification badge. */
export function getBrowserClient() {
  client ??= createBrowserClient<Database>(supabaseUrl, supabaseKey, {
    cookieOptions: { name: AUTH_COOKIE_NAME },
  });
  return client;
}
