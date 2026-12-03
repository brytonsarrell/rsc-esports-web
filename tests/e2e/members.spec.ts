import { expect, test } from "@playwright/test";
import { adminDb, expectNotFound, login } from "./helpers";

test.describe.configure({ mode: "serial" });

test("pending applicant sees review status, then an admin approves them", async ({ browser }) => {
  const applicant = await browser.newPage();
  await login(applicant, "pending", "/members");
  await expect(applicant).toHaveURL(/\/apply/);
  await expect(applicant.getByRole("heading", { name: "Application received" })).toBeVisible();

  const admin = await browser.newPage();
  await login(admin, "admin", "/members/admin/applications");
  const card = admin.locator("li", { hasText: "Recruit" }).first();
  await card.getByRole("button", { name: "Approve" }).click();
  // The card leaves the queue and the decision shows under "Recently reviewed".
  const reviewed = admin.locator("section", {
    has: admin.getByRole("heading", { name: "Recently reviewed" }),
  });
  await expect(reviewed.locator("li", { hasText: "Recruit" }).getByText("approved")).toBeVisible();

  await applicant.goto("/members");
  await expect(applicant.getByRole("heading", { name: "Welcome back to RSC" })).toBeVisible();
});

test("dashboard greeting is not personalised and the feed has no timestamps", async ({ page }) => {
  await login(page, "member");
  await expect(page.getByRole("heading", { name: "Welcome back to RSC" })).toBeVisible();
  await expect(page.getByText("Spring season sign-ups are open")).toBeVisible();
  await expect(page.getByText("Fall season wrap-up")).toHaveCount(0); // archived (>90 days)
  await expect(page.locator("main time")).toHaveCount(0);
});

test("members edit their own profile but not someone else's", async ({ page }) => {
  await login(page, "member");
  await page.goto("/members/players/Ember/edit");
  await page.getByLabel("Short bio").fill("Siege main. Anchor on defense.");
  await page.getByLabel("Twitch").fill("ember_live");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText("Profile saved.")).toBeVisible();

  await page.goto("/members/players/Ember");
  await expect(page.getByText("Siege main. Anchor on defense.")).toBeVisible();
  await expect(page.getByRole("link", { name: /Twitch/ })).toHaveAttribute(
    "href",
    "https://twitch.tv/ember_live",
  );

  await expectNotFound(page, "/members/players/Vanta/edit");
  await expect(page.getByRole("button", { name: "Save profile" })).toHaveCount(0);
});

test("invalid social links are rejected without losing input", async ({ page }) => {
  await login(page, "member");
  await page.goto("/members/players/Ember/edit");
  await page.getByLabel("Short bio").fill("Keep me");
  await page.getByLabel("Instagram").fill("https://evil.example.com/x");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.locator("#instagram_url-error")).toContainText("instagram.com profile link");
  await expect(page.getByLabel("Short bio")).toHaveValue("Keep me");
});

test("directory filters separate competitive players from general members", async ({ page }) => {
  await login(page, "member");
  await page.goto("/members/directory?type=competitive");
  const list = page.locator("main section");
  await expect(list.getByRole("link", { name: "Nightjar", exact: true })).toBeVisible();
  await expect(list.getByRole("link", { name: "Ember", exact: true })).toHaveCount(0);

  await page.goto("/members/directory?type=general&division=rainbow-six-siege");
  await expect(
    page.locator("main section").getByRole("link", { name: "Ember", exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "Recently joined" })).toBeVisible();
});

test("non-leaders cannot reach admin or captain tools", async ({ page }) => {
  await login(page, "player");
  await expectNotFound(page, "/members/admin");
  await expectNotFound(page, "/members/teams/phantom/manage");
});

test("administrators cannot manage the activity feed", async ({ page }) => {
  await login(page, "admin");
  await expectNotFound(page, "/members/admin/feed");
  await expect(page.getByRole("button", { name: "Publish" })).toHaveCount(0);
});

test("player RSVP notifies the captain", async ({ browser }) => {
  const player = await browser.newPage();
  await login(player, "player", "/members/teams/phantom");
  const upcoming = player.locator("section", {
    has: player.getByRole("heading", { name: "Upcoming" }),
  });
  const firstEvent = upcoming.locator("li", { hasText: "Strat practice" });
  await firstEvent.getByRole("radio", { name: "Unavailable" }).click();
  await expect(firstEvent.getByRole("radio", { name: "Unavailable" })).toHaveAttribute(
    "aria-checked",
    "true",
  );
  await player.waitForTimeout(500);

  const captain = await browser.newPage();
  await login(captain, "captain", "/members/notifications");
  await expect(captain.getByText(/Nightjar is now Unavailable for Strat practice/)).toBeVisible();
});

test("captain's notification bell updates live without a reload", async ({ browser }) => {
  const captain = await browser.newPage();
  await login(captain, "captain");
  const bell = captain.getByRole("link", { name: /Notifications/ });
  await expect(bell).toBeVisible();
  const before = await bell.locator("span.sr-only").innerText();
  await captain.waitForTimeout(1500); // allow the Realtime channel to join

  const player = await browser.newPage();
  await login(player, "player", "/members/teams/phantom");
  const event = player.locator("li", { hasText: "Spring Showdown" });
  await event.getByRole("radio", { name: "Attending" }).click();
  await expect(event.getByRole("radio", { name: "Attending" })).toHaveAttribute(
    "aria-checked",
    "true",
  );

  // No reload on the captain's page: the unread count must change via Realtime.
  await expect(bell.locator("span.sr-only")).not.toHaveText(before, { timeout: 10_000 });
});

test("captain manages the roster and records a result", async ({ page }) => {
  await login(page, "captain", "/members/teams/phantom/manage");

  // Add an existing member directly (no acceptance step)
  await page.getByLabel("Member", { exact: true }).selectOption({ label: "Ember" });
  await page.getByRole("button", { name: "Add to roster" }).click();
  await expect(page.getByText("Player added to the roster.")).toBeVisible();

  // Promote the seeded substitute to starter
  const subRow = page.locator("tr", { hasText: "Echo" });
  await subRow.getByRole("button", { name: "Promote to starter" }).click();
  await expect(subRow.getByRole("button", { name: "Move to subs" })).toBeVisible();

  // Schedule an event, then record a result for it once it's in the past
  const db = adminDb();
  const { data: team } = await db.from("teams").select("id").eq("slug", "phantom").single();
  const { data: ev } = await db
    .from("team_events")
    .insert({
      team_id: team!.id,
      kind: "match",
      title: "E2E Match",
      opponent: "Test Squad",
      starts_at: new Date(Date.now() - 3600_000).toISOString(),
    })
    .select("id")
    .single();

  await page.goto("/members/teams/phantom/manage/results");
  const row = page.locator("li", { hasText: "E2E Match" });
  await row.getByLabel("Result").selectOption("win");
  await row.getByLabel("RSC score").fill("3");
  await row.getByLabel("Opponent").fill("1");
  await row.getByRole("button", { name: "Save" }).click();
  // The event moves from "Awaiting results" into "Recorded".
  const recorded = page.locator("section", {
    has: page.getByRole("heading", { name: "Recorded" }),
  });
  await expect(recorded.locator("li", { hasText: "E2E Match" }).getByText("3–1")).toBeVisible();

  await page.goto("/members/competitive/history?team=phantom");
  await expect(page.locator("tr", { hasText: "Test Squad" }).getByText("3–1")).toBeVisible();
  await db.from("team_events").delete().eq("id", ev!.id);
});

test("owner publishes, archive job hides old posts, owner restores", async ({ page }) => {
  await login(page, "owner", "/members/admin/feed");
  await page.getByLabel("Title").fill("E2E announcement");
  await page.getByLabel("Body").fill("Testing the feed.");
  await page.getByRole("button", { name: "Publish" }).click();
  await expect(page.getByRole("heading", { name: "E2E announcement" })).toBeVisible();

  const db = adminDb();
  await db
    .from("feed_posts")
    .update({ live_since: new Date(Date.now() - 91 * 86400_000).toISOString() })
    .eq("title", "E2E announcement");
  await db.rpc("archive_stale_feed_posts");

  await page.goto("/members");
  await expect(page.getByText("E2E announcement")).toHaveCount(0);

  await page.goto("/members/admin/feed?view=archived");
  const archivedRow = page.locator("li", { hasText: "E2E announcement" });
  await archivedRow.getByRole("button", { name: "Restore" }).click();
  await expect(archivedRow).toHaveCount(0); // leaves the archive list once restored
  await page.goto("/members");
  await expect(page.getByText("E2E announcement")).toBeVisible();
});

test("default admin/admin login has every Owner permission", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email or username").fill("admin");
  await page.getByLabel("Password").fill("admin");
  await page.getByRole("button", { name: "Dev sign in" }).click();
  await expect(page.getByRole("heading", { name: "Welcome back to RSC" })).toBeVisible();

  // Owner-only leadership tools
  for (const [path, heading] of [
    ["/members/admin/applications", /Awaiting review/],
    ["/members/admin/teams", "Create a team"],
    ["/members/admin/feed", "New post"],
    ["/members/admin/settings", "Game divisions"],
  ] as const) {
    await page.goto(path);
    await expect(page.getByRole("heading", { name: heading })).toBeVisible();
  }

  // Captain tools on any team, and editing any member's profile
  await page.goto("/members/teams/eclipse/manage");
  await expect(page.getByRole("heading", { name: "Current roster" })).toBeVisible();
  await page.goto("/members/players/Vanta/edit");
  await expect(page.getByRole("button", { name: "Save profile" })).toBeVisible();
});
