import { expect, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { config } from "dotenv";

config({ path: ".env.local", quiet: true });

export const PASSWORD = "rsc-dev-password";

export const accounts = {
  owner: "owner@rsc.test",
  admin: "admin@rsc.test",
  captain: "captain@rsc.test",
  player: "player@rsc.test",
  member: "member@rsc.test",
  pending: "pending@rsc.test",
} as const;

export async function login(page: Page, who: keyof typeof accounts, next = "/members") {
  await page.goto(`/login?next=${encodeURIComponent(next)}`);
  await page.getByLabel("Email").fill(accounts[who]);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Dev sign in" }).click();
  await expect(page).not.toHaveURL(/\/login/);
}

/** Service-role client for test setup only (bypasses RLS). Never used by the app. */
export function adminDb() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false },
  });
}

/**
 * Members pages stream behind a Suspense boundary, so a denied page returns
 * HTTP 200 with the 404 UI (and a noindex tag). Assert on the content.
 */
export async function expectNotFound(page: Page, path: string) {
  await page.goto(path);
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  await expect(page.locator('meta[name="robots"][content*="noindex"]').first()).toBeAttached();
}
