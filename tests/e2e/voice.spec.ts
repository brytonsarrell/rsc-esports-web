import { expect, test, type Page } from "@playwright/test";
import { login } from "./helpers";

/**
 * Voice channels end to end. Needs a LiveKit server (`npm run voice:up`) and
 * LIVEKIT_* in .env.local; skipped otherwise (including the Docker E2E run,
 * whose browser can't reach LiveKit's media ports). Chrome's fake microphone
 * stands in for real audio.
 */
test.skip(!process.env.LIVEKIT_URL, "LiveKit is not configured");
test.use({
  launchOptions: {
    args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"],
  },
});

const room = (page: Page) => page.getByRole("list", { name: "People in Lobby", exact: true });

test("members join voice, see each other, mute, and stay connected across pages", async ({
  browser,
}) => {
  const joinLobby = async (who: "member" | "player") => {
    const page = await browser.newPage({ permissions: ["microphone"] });
    await login(page, who, "/members/channels");
    await page
      .getByRole("navigation", { name: "Channels" })
      .getByRole("link", { name: "Lobby" })
      .click();
    await page.getByRole("button", { name: "Join voice" }).click();
    await expect(
      page.getByRole("region", { name: "Voice connection" }).getByText("Voice connected"),
    ).toBeVisible({ timeout: 20_000 });
    return page;
  };

  const ember = await joinLobby("member");
  const nightjar = await joinLobby("player");

  await expect(room(ember).getByText("Nightjar")).toBeVisible({ timeout: 15_000 });
  await expect(room(nightjar).getByText("Ember")).toBeVisible();

  // Muting shows on the other side.
  const mute = ember.getByRole("main").getByRole("button", { name: "Mute", exact: true });
  await mute.click();
  await expect(mute).toHaveAttribute("aria-pressed", "true");
  await expect(
    room(nightjar).getByRole("listitem").filter({ hasText: "Ember" }).getByText("Muted"),
  ).toBeAttached({ timeout: 10_000 });

  // The call survives navigation within the members area.
  const dock = ember.getByRole("region", { name: "Voice connection" });
  await ember
    .getByRole("navigation", { name: "Members" })
    .getByRole("link", { name: "Teams" })
    .click();
  await expect(ember).toHaveURL(/\/members\/teams/);
  await expect(dock.getByText("Voice connected")).toBeVisible();

  await dock.getByRole("button", { name: "Disconnect from voice" }).click();
  await expect(dock).toHaveCount(0);
  await expect(room(nightjar).getByText("Ember")).toHaveCount(0, { timeout: 15_000 });
});
