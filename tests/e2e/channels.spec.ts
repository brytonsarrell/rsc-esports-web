import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { adminDb, expectNotFound, login } from "./helpers";

test.describe.configure({ mode: "serial" });

const PHANTOM = "00000000-0000-4000-b000-000000000001";

const channelNav = (page: Page) => page.getByRole("navigation", { name: "Channels" });
const composer = (page: Page, channel: string) => page.getByLabel(`Message #${channel}`);

test("members chat in #general and receive each other's messages live", async ({ browser }) => {
  const ember = await browser.newPage();
  await login(ember, "member", "/members/channels");
  await expect(ember.getByRole("heading", { level: 1, name: "general" })).toBeVisible();

  const nightjar = await browser.newPage();
  await login(nightjar, "player", "/members/channels");
  await expect(nightjar.getByRole("heading", { level: 1, name: "general" })).toBeVisible();

  const text = `E2E hello ${Date.now()}`;
  await composer(ember, "general").fill(text);
  await composer(ember, "general").press("Enter");
  await expect(ember.getByRole("log").getByText(text)).toBeVisible();
  await expect(composer(ember, "general")).toHaveValue("");

  // Arrives over Realtime, without a reload.
  await expect(nightjar.getByRole("log").getByText(text)).toBeVisible({ timeout: 15_000 });
});

test("members delete their own messages but not other people's", async ({ page }) => {
  await login(page, "member", "/members/channels");
  const log = page.getByRole("log");
  const text = `E2E delete me ${Date.now()}`;
  await composer(page, "general").fill(text);
  await page.getByRole("button", { name: "Send" }).click();
  const mine = log.getByRole("listitem").filter({ hasText: text });
  await expect(mine).toBeVisible();

  const others = log.getByRole("listitem").filter({ hasText: "Welcome to the RSC channels" });
  await expect(others.getByRole("button", { name: /^Delete/ })).toHaveCount(0);

  page.once("dialog", (dialog) => dialog.accept());
  await mine.getByRole("button", { name: /^Delete/ }).click();
  await expect(log.getByText(text)).toHaveCount(0);
});

test("team channels are visible only to the roster", async ({ browser }) => {
  const { data: chat } = await adminDb()
    .from("channels")
    .select("id")
    .eq("team_id", PHANTOM)
    .eq("kind", "text")
    .single();

  const player = await browser.newPage();
  await login(player, "player", "/members/channels");
  await expect(channelNav(player).getByText("RSC Phantom")).toBeVisible();
  await expect(channelNav(player).getByText("RSC Eclipse")).toHaveCount(0);
  await channelNav(player).getByRole("link", { name: "team-chat" }).click();
  await expect(player.getByRole("heading", { level: 1, name: "team-chat" })).toBeVisible();
  await expect(player.getByText("Scrim block moved to Thursday")).toBeVisible();

  const member = await browser.newPage();
  await login(member, "member", "/members/channels");
  await expect(channelNav(member).getByText("RSC Phantom")).toHaveCount(0);
  await expectNotFound(member, `/members/channels/${chat!.id}`);
});

test("owners create and delete org-wide channels", async ({ page }) => {
  const name = `e2e-${Date.now()}`;
  await login(page, "owner", "/members/admin/channels");
  await page.getByLabel("Name", { exact: true }).fill(name.toUpperCase().replace("-", " "));
  await page.getByRole("button", { name: "Create channel" }).click();
  await expect(page.getByText("Channel created.")).toBeVisible();

  // Text channel names are normalised to slugs.
  await page.goto("/members/channels");
  await expect(page.getByRole("heading", { level: 1, name: "general" })).toBeVisible(); // redirect done
  await expect(channelNav(page).getByRole("link", { name })).toBeVisible();

  await page.goto("/members/admin/channels");
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: `Delete ${name}` }).click();
  await expect(page.getByRole("button", { name: `Delete ${name}` })).toHaveCount(0);
});

test("channel pages pass axe", async ({ page }) => {
  await login(page, "member", "/members/channels");
  await expect(page.getByRole("heading", { level: 1, name: "general" })).toBeVisible();
  const text = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(text.violations).toEqual([]);

  await channelNav(page).getByRole("link", { name: "Lobby" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Lobby" })).toBeVisible();
  const voice = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(voice.violations).toEqual([]);
});
