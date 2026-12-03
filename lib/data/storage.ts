import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import { serverSupabaseUrl, supabaseUrl } from "@/lib/supabase/config";

type Bucket = "avatars" | "team-logos";

/** Short-lived signed URLs for private, members-only images. */
export async function signedUrls(
  supabase: SupabaseClient<Database>,
  bucket: Bucket,
  paths: (string | null | undefined)[],
): Promise<Map<string, string>> {
  const unique = [...new Set(paths.filter((p): p is string => Boolean(p)))];
  const map = new Map<string, string>();
  if (unique.length === 0) return map;
  const { data } = await supabase.storage.from(bucket).createSignedUrls(unique, 60 * 60);
  for (const row of data ?? []) {
    if (row.path && row.signedUrl) map.set(row.path, toPublicUrl(row.signedUrl));
  }
  return map;
}

/**
 * Signed URLs are built from the server's Supabase URL. When the server uses a
 * private address (Docker: http://kong:8000), swap in the public one so the
 * browser can load the image.
 */
function toPublicUrl(url: string) {
  return serverSupabaseUrl !== supabaseUrl && url.startsWith(serverSupabaseUrl)
    ? supabaseUrl + url.slice(serverSupabaseUrl.length)
    : url;
}

export async function signedUrl(
  supabase: SupabaseClient<Database>,
  bucket: Bucket,
  path: string | null | undefined,
) {
  if (!path) return null;
  return (await signedUrls(supabase, bucket, [path])).get(path) ?? null;
}
