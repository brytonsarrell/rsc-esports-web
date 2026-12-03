import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { connection } from "next/server";
import type { Database } from "@/lib/database.types";
import { AUTH_COOKIE_NAME, assertSupabaseConfig, serverSupabaseUrl, supabaseKey } from "./config";

/**
 * Request-scoped Supabase client acting as the signed-in user, so every query
 * is subject to Row-Level Security. Never use the secret key for user actions.
 */
export async function createClient() {
  assertSupabaseConfig();
  // Session handling compares token expiry with the current time, so it must
  // run at request time — never inside a prerender.
  await connection();
  const cookieStore = await cookies();

  return createServerClient<Database>(serverSupabaseUrl, supabaseKey, {
    cookieOptions: { name: AUTH_COOKIE_NAME },
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Called from a Server Component, where cookies are read-only.
          // The proxy refreshes the session, so this is safe to ignore.
        }
      },
    },
  });
}
