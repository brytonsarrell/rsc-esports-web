import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const PUBLIC_PAGES = [
  "/",
  "/divisions",
  "/divisions/call-of-duty",
  "/divisions/rainbow-six-siege",
  "/casual-gaming",
  "/membership",
  "/recruitment",
  "/privacy",
  "/login",
];

// Seeded usernames that must never appear on public pages (no leadership roster / member showcase).
const MEMBER_NAMES = ["Wraith", "Specter", "Vanta", "Halcyon", "Nightjar"];

for (const path of PUBLIC_PAGES) {
  test(`${path} renders, exposes no member data, and passes axe`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.locator("h1").first()).toBeVisible();

    const text = await page.locator("body").innerText();
    for (const name of MEMBER_NAMES) expect(text).not.toContain(name);

    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
    const serious = results.violations.filter(
      (v) => v.impact === "serious" || v.impact === "critical",
    );
    expect(
      serious,
      JSON.stringify(
        serious.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target) })),
        null,
        2,
      ),
    ).toEqual([]);
  });
}

test("home shows aggregate metrics and the growth chart", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Competitive players").first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "Membership growth" })).toBeVisible();
  await expect(page.getByText("View data table")).toBeVisible();
});

test("casual gaming has the community CTA and no Discord invite", async ({ page }) => {
  await page.goto("/casual-gaming");
  await expect(page.getByRole("link", { name: "Join the RSC Community" })).toHaveAttribute(
    "href",
    "/recruitment",
  );
  expect(await page.locator('a[href*="discord.gg"], a[href*="discord.com/invite"]').count()).toBe(
    0,
  );
});

test("pages have no horizontal overflow", async ({ page }) => {
  for (const path of PUBLIC_PAGES) {
    await page.goto(path);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, path).toBeLessThanOrEqual(1);
  }
});

test("members area requires sign-in", async ({ page }) => {
  await page.goto("/members/directory");
  await expect(page).toHaveURL(/\/login\?next=%2Fmembers%2Fdirectory/);
});
