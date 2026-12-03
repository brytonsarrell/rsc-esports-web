import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import { assertSupabaseConfig, serverSupabaseUrl, supabaseKey } from "./config";

/**
 * Cookie-less anonymous client for public, cacheable reads (aggregate metrics).
 * Safe inside `'use cache'` because it never touches request data.
 */
export function createPublicClient() {
  assertSupabaseConfig();
  return createClient<Database>(serverSupabaseUrl, supabaseKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
