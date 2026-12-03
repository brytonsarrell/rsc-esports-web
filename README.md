# Rogue Shadow Company — Esports Website

Public site and members-only platform for RSC, built from the *RSC Esports Website Style Guide & Functional Blueprint*.

- **Public:** Home (live aggregate metrics and growth chart), Divisions (CoD and R6), Casual Gaming, Membership Structure, Recruitment, Privacy. Social links appear in the footer only.
- **Members** (approved accounts only):
  - Dashboard with a read-only activity feed
  - Member directory
  - Player profiles
  - Team pages
  - Captain tools: roster, schedule, results, attendance, announcements, achievements
  - Competitive schedules and match history
  - On-site notifications
  - Channels: Discord-style text and voice channels (org-wide, plus a private pair per team)
  - Leadership tools: applications, members, teams, feed, channels, settings

## Stack

| Layer | Choice |
|---|---|
| App | Next.js 16 (App Router, Cache Components, Server Actions), React 19, TypeScript |
| Styling | Tailwind CSS v4, with brand tokens in `app/globals.css` |
| Data, auth, files | Supabase: Postgres + Row-Level Security, Discord OAuth, private Storage, `pg_cron`, Realtime |
| Voice | LiveKit (WebRTC SFU): LiveKit Cloud or self-hosted; a local container for development |
| Charts | Recharts (palette validated for the dark surface) |
| Tests | Vitest (unit), pgTAP (database permissions), Playwright + axe (E2E and accessibility) |
| Hosting | Vercel (app) + Supabase (database) |

## How permissions work

Permissions follow style guide §7 and are enforced in three layers:

1. **Row-Level Security** on every table is the authority. Privileged changes go through `SECURITY DEFINER` RPCs that check the caller:
   - `approve_application`
   - `set_membership`
   - `roster_*`
   - `set_team_captain`
2. **Server-side checks.** Every page and Server Action calls `requireMember` / `requireOwner` / `requireTeamManager` (`lib/auth/viewer.ts`) and validates input with Zod (`lib/validation/schemas.ts`).
3. **UI hiding** is cosmetic only.

| Role | Can |
|---|---|
| Pending | Sign in, submit one application, edit their own username |
| Member | View members-only areas, edit own profile, set own attendance, chat and talk in org-wide channels and their own teams' channels, delete own messages |
| Team Captain (per team) | Manage own roster (add members directly, remove, promote/demote, set roles), schedule events, record results, post team announcements, record achievements, view team attendance, receive attendance notifications, remove messages in their team's channel |
| Administrator | Review applications, edit any profile, set division affiliation, read the feed (no feed edits), remove messages in org-wide channels |
| Owner | Everything above, plus publish/edit/delete/restore feed posts, change roles and status, create teams, upload logos, assign captains, manage divisions and the preferred-role list, create/rename/delete org-wide channels, use every team's channels |

`supabase/tests/permissions.test.sql` proves this matrix at the database level.

## Definitions (style guide §8: "document how totals are calculated")

### Public metrics

The public site shows aggregates only, from `get_public_metrics()`:

- **Members:** approved memberships. Pending, rejected and former members are excluded.
- **Competitive players:** approved members on at least one *active* team roster (starter or substitute).
- **Game divisions / Competitive teams:** rows flagged `active`.
- **Division totals:** approved members affiliated with each division. Affiliation is picked on the application and editable by leadership.
- **Growth chart:** a daily snapshot is taken by `pg_cron` at 03:30 UTC. The chart shows the last snapshot of each week.

### Team records and attendance

- **Team record:** W-L-D from completed **matches and tournaments**. Scrims appear in history but don't count. There is no cross-team ranking.
- **Attendance %:** "Attending" responses ÷ the team's past, non-cancelled events since the player joined the roster. No response counts as absent. The team % is total attended ÷ total expected. See `lib/attendance.ts`.

### Channels

- **Org-wide channels** (`#general` and the `Lobby` voice channel to start) are open to every approved member. Owners manage them under **Admin → Channels**.
- **Team channels:** every team automatically gets `#team-chat` and a `Team comms` voice channel. Only the team's roster and Owners can see or join them, and they're deleted with the team.
- **Text:** messages arrive live over Supabase Realtime, which applies RLS to each subscriber. Messages are up to 2,000 characters, with no edits. Authors delete their own messages, and moderators (captains in team channels, Admins and Owners in org-wide ones) delete anyone's. Sending more than 8 messages in 10 seconds is blocked in the database.
- **Voice:** audio goes through LiveKit, not the database. The site issues a 10-minute, microphone-only LiveKit token after reading the channel through RLS, so the same policies decide who can join. Members stay connected while browsing the members area. Removing someone from a roster or from RSC, or deleting a team or voice channel, disconnects them from voice. Nothing is recorded.
- **Presence** is shown only inside a voice channel's member list ("who's in Lobby"). There is still no site-wide online status.

### Feed archiving

Feed posts archive 90 days after `live_since` (nightly at 03:15 UTC). Restoring a post resets `live_since`.

## Local development

Prerequisites: Node 20+, Docker.

```bash
npm install
npm run db:start            # starts local Supabase in Docker (first run pulls images)
cp .env.example .env.local  # then paste values from: npx supabase status -o env
npm run db:reset            # applies migrations + supabase/seed.sql
npm run dev                 # http://localhost:3000
```

### Seeded test accounts

These come from `supabase/seed.sql` and `supabase/seeds/`, and are usable only where the dev sign-in form is enabled (`NEXT_PUBLIC_ENABLE_DEV_LOGIN=true`) and Supabase email login is on. The password is `rsc-dev-password` unless noted.

> **Never load seed files into a hosted project.** `admin`/`admin` is an Owner account. Don't pass `--include-seed` to `supabase db push`, and keep the Email provider disabled in production.

| Email | Role |
|---|---|
| **`admin`** (password **`admin`**) | Owner: the default login, with every Owner permission |
| owner@rsc.test | Owner |
| admin@rsc.test | Administrator |
| captain@rsc.test | Captain of RSC Phantom (CoD) |
| captain2@rsc.test | Captain of RSC Eclipse (R6) |
| player@rsc.test | Player on Phantom |
| member@rsc.test | General member |
| pending@rsc.test | Applicant awaiting review |

### Discord login locally (optional)

1. Create an application at <https://discord.com/developers/applications> → OAuth2.
2. Add the redirect URI `http://127.0.0.1:54321/auth/v1/callback`.
3. Put the client ID and secret in `supabase/.env`, then restart with `npm run db:stop && npm run db:start`.

### Voice channels locally (optional)

Text channels work without this. For voice, run a local LiveKit server in Docker:

```bash
npm run voice:up   # LiveKit on ws://localhost:7880 (media on 7881/tcp and 7882/udp)
```

`.env.example` already holds the matching `LIVEKIT_URL`, `LIVEKIT_API_KEY` and `LIVEKIT_API_SECRET`. Copy them into `.env.local` and restart `npm run dev`. To try voice between two accounts, sign in from a normal window and a private window. The local server advertises `127.0.0.1`, so only browsers on this machine can connect. See `LIVEKIT_NODE_IP` in `.env.example` for testing from a phone.

## Running everything in Docker

`docker-compose.yml` runs the whole stack: the production website build, a self-hosted Supabase (Postgres, Auth, REST API, Realtime, Storage, and the Kong gateway), and a LiveKit server for voice. You need Docker and nothing else. Node and the Supabase CLI aren't required.

```bash
docker compose up --build        # or: npm run docker:up  (detached, waits until healthy)
```

| What | URL |
|---|---|
| Website | http://localhost:3000 |
| Supabase API | http://localhost:8000 |
| Supabase Studio (optional) | `docker compose --profile studio up` → http://localhost:3001 |
| Postgres | `127.0.0.1:54329` (user `postgres`, password `postgres`) |
| LiveKit (voice) | `ws://localhost:7880`, plus `7881/tcp` and `7882/udp` for audio |

How it starts up:

1. **First start:** a one-shot `migrate` container applies `supabase/migrations/` and loads `supabase/seed.sql` and `supabase/seeds/`.
2. **Later starts:** it applies only new migrations and seed files; ones already loaded are skipped.
3. **Signing in:** use the seeded test accounts with the **Dev sign in** form, as listed in the table above.
4. **Discord login:** optional. Register `http://localhost:8000/auth/v1/callback` in the Discord developer portal and set `DISCORD_CLIENT_ID` / `DISCORD_SECRET`.

| Command | What it does |
|---|---|
| `npm run docker:up` | Build and start everything in the background, waiting until healthy |
| `npm run docker:logs` | Follow the website and migration logs |
| `npm run docker:down` | Stop the stack and keep its data |
| `npm run docker:reset` | Stop the stack and **wipe** the database and uploads |
| `npm run docker:test` | Wipe, rebuild, and run the full Playwright suite in a container against the Docker stack |

### Notes

- **Ports:** they're configurable (`WEB_PORT`, `KONG_HTTP_PORT`, …). See the Docker section of `.env.example`. The Docker stack and the CLI stack (`npm run db:start`) use different ports, so both can run at once. The dev server and the Docker site both default to port 3000, though.
- **Rebuilding:** the website image is a production build, so code changes need `docker compose up --build`. For day-to-day development, use `npm run dev` with the CLI stack.
- **Public metrics:** the database isn't reachable while the image is being built, so the metrics on public pages load on the first request instead of being prerendered. Deployments that can reach Supabase at build time prerender them as usual.
- **This machine only:** ports are bound to `127.0.0.1`. Setting `BIND_ADDRESS=0.0.0.0` opens the stack, including the `admin`/`admin` Owner login, to your network.
- **Local testing only:** the stack uses Supabase's public demo JWT secret and keys, plus a demo LiveKit key running in LiveKit's dev mode. Don't expose it to the internet or reuse those values anywhere.
- **Voice E2E:** `tests/e2e/voice.spec.ts` is skipped in `npm run docker:test`, because the test container's browser can't reach LiveKit's media ports. Run it locally with `npm run voice:up`.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` / `build` / `start` | Next.js |
| `npm run lint` / `typecheck` / `format` | Code quality |
| `npm test` | Unit tests: attendance math, validation (including channel names and messages), redirect safety |
| `npm run db:test` | Resets the local database, then runs the pgTAP permission matrix |
| `npm run test:e2e` | Playwright + axe. **Resets the local database first** (set `E2E_SKIP_DB_RESET=1` to skip) |
| `npm run db:types` | Regenerates `lib/database.types.ts` after schema changes |
| `npm run bootstrap-owner -- <username>` | Promotes an existing account to Owner (first-time setup) |
| `npm run voice:up` | Starts the local LiveKit voice server (Docker) for `npm run dev` |

## Deploying

1. **Create a Supabase project** with Postgres 17. Then:
   - Link the project and push migrations:
     ```bash
     npx supabase link --project-ref <ref>
     npx supabase db push
     ```
     This also schedules the cron jobs and creates the storage buckets. **Never run the seed files in production.**
   - Under Auth → Providers, enable **Discord** (client ID and secret) and **disable Email**.
   - Under Auth → URL Configuration, set the Site URL to your domain and add `https://<domain>/auth/callback` (plus preview URLs if needed) to the redirect allow-list.
   - In the Discord developer portal, add the redirect `https://<project-ref>.supabase.co/auth/v1/callback`.
2. **Create a Vercel project** from this repo and set its environment variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `NEXT_PUBLIC_SITE_URL`
   - For voice: `LIVEKIT_URL` (`wss://…`), `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`. These are server-only, so never add a `NEXT_PUBLIC_` prefix. The easiest source is a [LiveKit Cloud](https://cloud.livekit.io) project (Settings → Keys), which includes TURN so strict networks still connect. A self-hosted LiveKit server also works; it needs a domain with TLS and open UDP ports. Leave these unset to ship text channels without voice.

   Do **not** set `NEXT_PUBLIC_ENABLE_DEV_LOGIN`, and do not add `SUPABASE_SECRET_KEY` to Vercel (the app doesn't use it).
3. **Bootstrap leadership:** each Owner signs in with Discord once. Then run `npm run bootstrap-owner -- <their username>` locally, with `.env.local` pointed at production. Owners can promote everyone else from **Admin → Members**.

## Launch checklist (style guide §8)

- [ ] **Founding date:** set `site.foundingDate` in `content/site.ts`. The guide requires it before publication.
- [ ] **Official social links:** fill in `socialLinks` in `content/site.ts`.
- [ ] **Logo:** replace the placeholder mark in `components/brand/Logo.tsx` and `app/favicon.ico`.
- [ ] **Imagery:** use licensed or original operator photography for the heroes (see `HeroBackdrop` in `components/layout/PageHero.tsx`). Keep a dark overlay behind any text, and don't use official game art without rights.
- [ ] **Public copy:** review `content/divisions.ts`, the page copy in `app/(public)`, and the privacy notice (`app/(public)/privacy`, `site.privacyContact`).
- [ ] **Application questions:** confirm them in `content/recruitment.ts`.
- [ ] **Voice:** set the `LIVEKIT_*` variables (see Deploying), or launch with text channels only. Review the default `#general` and `Lobby` channels under **Admin → Channels**.
- [ ] **Growth history (optional):** backfill `metric_snapshots` if historical counts exist. Otherwise the chart starts at launch.
- [ ] **Production auth:** confirm Email auth is disabled and the dev login is unset.
- [ ] **Release checks:** run `npm run lint && npm run typecheck && npm test && npm run db:test && npm run test:e2e` before each release.

## Intentionally not built (style guide exclusions)

- No public leadership roster, competitive records, achievements, event dates, or media.
- No media gallery, private messaging (direct messages), member reports, or site-wide online status. Group text and voice channels exist; see [Channels](#channels).
- No comments, reactions, timestamps, or pins on feed posts.
- No profile banners, visibility toggle, or featured player.
- No team standings or leaderboard, and no individual K/D/A stats.
- No attendance export.
- No personalized greeting and no dashboard quick-access panel.
- No username search and no role filter in the directory.
- No Discord invite on Casual Gaming.
