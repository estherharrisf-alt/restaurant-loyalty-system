# Corex Loyalty demo

A working pitch demo of **Corex Loyalty**, the restaurant loyalty product by Corex Digital Solutions (Monrovia, Liberia). It runs on sample data for a fictional restaurant, Sinkor Bistro.

The story: Mary scans the QR code on table 4, joins the guest list and gets a free appetizer code valid for 14 days. She asks the AI menu questions and rates her visit. Simulated text messages bring her back, a waiter redeems her code, and the owner watches it all on a live dashboard.

Nothing a visitor does reaches a real person: texts appear on screen only, and the data resets every night.

- **Handoff guide (start here):** [`HANDOFF.md`](HANDOFF.md)
- **Plan and architecture:** [`PLAN.md`](PLAN.md)
- **Decisions log:** [`DECISIONS.md`](DECISIONS.md)

## Stack

Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · Drizzle ORM on Postgres (Neon in production) · Claude API with a scripted fallback · Vitest and Playwright.

## Run locally

Requirements: Node 22+, pnpm 10, and a Postgres 16 database.

```bash
pnpm install
cp .env.example .env          # then set DATABASE_URL
pnpm db:migrate               # create the tables
pnpm db:seed                  # load Sinkor Bistro and 40 sample guests
pnpm dev                      # http://localhost:3000
```

A quick local database:

```bash
sudo -u postgres psql -c "create user corex with password 'corex' createdb;"
sudo -u postgres createdb -O corex corex_loyalty
```

## Useful scripts

| Command                                        | What it does                                                                                        |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `pnpm dev`                                     | Development server                                                                                  |
| `pnpm build && pnpm start`                     | Production build and server                                                                         |
| `pnpm db:generate`                             | Create a migration after changing `src/lib/db/schema.ts`                                            |
| `pnpm db:migrate`                              | Apply migrations                                                                                    |
| `pnpm db:seed` / `pnpm db:reset`               | Wipe everything (all visitors' demo sessions too) and reload the sample data                        |
| `pnpm test`                                    | Unit tests (Vitest)                                                                                 |
| `pnpm test:e2e`                                | End-to-end test of Mary's story (Playwright; starts its own server on port 3100, or set `BASE_URL`) |
| `pnpm lint` · `pnpm typecheck` · `pnpm format` | Code quality                                                                                        |
| `pnpm screenshots <phase>`                     | HD screenshots (light and dark) into `screenshots/` from a running server                           |

## How the demo works

- **Roles:** the start page signs you in as Customer, Owner or Waiter in one tap. It's a demo convenience, not real security.
- **Private demo per browser:** each browser gets its own demo session. The 40 sample guests are shared and read-only; your Mary, her texts and your clock belong to you.
- **Demo clock:** the owner can fast-forward 1, 7 or 14 days. Scheduled texts fire as the clock passes their due time.
- **AI menu:** with `ANTHROPIC_API_KEY` set, answers come from Claude using only the menu data. Without a key, a scripted engine answers from the same menu data. No code change is needed to switch.

## Presenting

- **Presenter mode:** on the start page, tap "Pitching on a laptop? Open presenter mode" (or Owner → Presenter mode). Mary's phone and the owner dashboard sit side by side and share one demo. The strip at the top is the 5-step pitch script; "Restart pitch" clears the story.
- **Try it on your own phone:** the presenter's QR code joins the same demo from a real phone, so the guest appears on the dashboard.
- **Table QR cards:** Owner → Table QR cards prints eight A4 cards (tables 1 to 8).
- **Bring a friend:** Mary's reward card links to her share page; a friend who opens the link joins the same demo and Mary earns a free drink.

## Reset

- **Nightly:** Vercel Cron calls `/api/cron/reset` at 03:00 UTC, protected by `CRON_SECRET`.
- **By hand, production:** `curl -H "Authorization: Bearer $CRON_SECRET" https://<your-app>.vercel.app/api/cron/reset`
- **By hand, locally:** `pnpm db:reset`

## Deploy (Vercel + Neon)

1. Import the GitHub repo as a Vercel project. Production branch: `main`.
2. In the project, open **Storage → Create Database → Neon** (Free plan) and connect it. This adds `DATABASE_URL` and `DATABASE_URL_UNPOOLED`.
3. Add environment variables: `CRON_SECRET` (a long random string) and `NEXT_PUBLIC_SITE_URL` (the production URL).
4. Deploy. The `vercel-build` script runs migrations, seeds an empty database, then builds.
5. Optional, for live AI answers: add `ANTHROPIC_API_KEY`. To use free Vercel AI Gateway credits instead, set `ANTHROPIC_API_KEY` to an AI Gateway key, `ANTHROPIC_BASE_URL=https://ai-gateway.vercel.sh` and `ANTHROPIC_MODEL=anthropic/claude-haiku-5-5`. Redeploy after changing variables.

See [`.env.example`](.env.example) for every variable.
