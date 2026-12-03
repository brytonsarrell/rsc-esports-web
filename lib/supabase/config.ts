// NEXT_PUBLIC_* must be referenced literally so Next.js can inline them for the browser.
export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

/**
 * URL the *server* uses to reach Supabase. Defaults to the public URL; set
 * SUPABASE_INTERNAL_URL when the server sits on a private network (Docker
 * Compose: http://kong:8000) while browsers use the public address.
 */
export const serverSupabaseUrl = process.env.SUPABASE_INTERNAL_URL || supabaseUrl;

/**
 * Fixed auth cookie name. By default supabase-js derives it from the URL host,
 * which would differ between the server (internal URL) and the browser.
 */
export const AUTH_COOKIE_NAME = "sb-rsc-auth-token";

export function assertSupabaseConfig() {
  if (!supabaseUrl || !supabaseKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY. Copy .env.example to .env.local.",
    );
  }
}
