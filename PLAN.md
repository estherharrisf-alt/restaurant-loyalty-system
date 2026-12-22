# Corex Loyalty pitch demo: build plan

A public demo of Corex Loyalty on sample data (Sinkor Bistro). Mary scans a table QR code, joins, gets a free-appetizer code valid 14 days, asks the AI menu questions, rates her visit, receives simulated texts as the demo clock moves forward, and a waiter redeems her code, while the owner dashboard updates live.

Sources of truth: `MVP-spec.md` for scope, screens, data and story; the mock-ups for look and feel. Agreed answers to the follow-up questions are in [Decisions agreed with Esther](#decisions-agreed-with-esther). Minor build decisions go in `DECISIONS.md`.

---

## Decisions agreed with Esther

| #   | Topic               | Decision                                                                                                                                                                                                                                                                                                                                                              |
| --- | ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Concurrent visitors | Each browser gets a private **demo session**. The 40 sample guests are shared and read-only; the visitor's Mary, her offers, texts, ratings, the clock offset and template edits belong to that session. Adds a 7th table `demo_session`. The dashboard and presenter view show a "Try it on your own phone" QR code that joins the same session from another device. |
| 2   | Birthday text       | Sent on the 1st of the birthday month at 10:00 (Monrovia = UTC). If the chosen month is the current month, sent the next day. Texts: welcome (on join), reminder (day 10), last-chance (day 12), birthday, bring-a-friend (only if referrals are built). Reminders stop once the code is redeemed.                                                                    |
| 3   | Currency            | USD only.                                                                                                                                                                                                                                                                                                                                                             |
| 4   | AI menu voice       | Neutral, friendly standard English with local dish names. Model chosen by env var, default Claude Haiku 5.5. 20 questions per session per hour.                                                                                                                                                                                                                       |
| 5   | Prefill             | The Customer sign-in button opens table 4 with Mary's details prefilled. A real QR scan shows an empty form.                                                                                                                                                                                                                                                          |
| 6   | Owner screens       | Overview, Customers (list + detail), Offers and texts (editable), Reviews and feedback, Menu for the AI (read-only). Referrals only if phase 3 finishes early.                                                                                                                                                                                                        |
| 7   | Git and deploys     | Work on `claude/cool-albattani-5b2xsq` and push to `main` at the end of each phase. Vercel's production branch is `main`.                                                                                                                                                                                                                                             |
| 8   | Hosting plan        | Vercel Hobby (free) for now; move to Pro before showing real prospects (Hobby is for non-commercial use).                                                                                                                                                                                                                                                             |
| 9   | Menu                | ~18 items: Liberian/West African dishes **plus** standard dishes Liberian restaurants serve (burger, pizza, club sandwich, wings, fries).                                                                                                                                                                                                                             |
| 10  | No AI key yet       | Layered AI, see [AI menu](#ai-menu-no-key-today-real-ai-later).                                                                                                                                                                                                                                                                                                       |
| 11  | Neon                | Developed against a local Postgres; Neon provisioned in phase 4, see [Neon](#neon-on-the-free-plan).                                                                                                                                                                                                                                                                  |

---

## 1. Skills, tools and agents

Checked on 21 Dec 2026 with `ListSkills`, `SearchSkills`, `SearchPlugins`, `ListPlugins`. No plugins are enabled on the account; the built-in skills below are installed.

### Installed and used

| Tool                                | Kind       | Used for                                                                                                        | Phases |
| ----------------------------------- | ---------- | --------------------------------------------------------------------------------------------------------------- | ------ |
| `claude-api`                        | Skill      | Correct `@anthropic-ai/sdk` usage: model IDs, effort, structured output, error classes. Already loaded.         | 1      |
| `run`                               | Skill      | Launching the app and driving it in the browser to confirm changes work                                         | All    |
| `code-review`                       | Skill      | Bug review of each phase's diff before the phase commit                                                         | All    |
| `simplify`                          | Skill      | Dead code and duplication cleanup at the end of phases 2 and 3                                                  | 2, 3   |
| `security-review`                   | Skill      | Review before the first production deploy (cron secret, input validation, client bundle)                        | 4      |
| `dataviz`                           | Skill      | Stat tiles and any trend chart on the owner dashboard                                                           | 2      |
| Vercel MCP                          | MCP server | Create the project, link GitHub, set env vars, deployments, build and runtime logs, AI Gateway key              | 4, 5   |
| Playwright + pre-installed Chromium | Local tool | HD screenshots per phase, the end-to-end test, axe-core accessibility scans, Lighthouse (via the same Chromium) | All    |
| Local Postgres 16                   | Local tool | Dev and test databases in this container                                                                        | 0 to 3 |
| `gh` CLI                            | Local tool | Branches and pushes to `estherharrisf-alt/restaurant-loyalty-system`                                            | All    |

### Recommended, not installed (install card shown in chat)

| Plugin                          | What it adds                                                                                                               | Without it                                                                      |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| **frontend-design** (Anthropic) | UI build guidance for polished, non-template screens                                                                       | I work from the mock-ups' exact CSS, which covers most of it                    |
| **Vercel** (Vercel)             | Skills for `vercel-storage`, `marketplace` (Neon), `env-vars`, `vercel-schedules` (cron), `ai-gateway`, `deployments-cicd` | The Vercel MCP covers the same operations; the skills add current best practice |
| **Design** (Anthropic)          | `accessibility-review`, `ux-copy`, `design-critique`                                                                       | Phase 5 audit uses axe-core + Lighthouse + a manual checklist                   |

Plugins enabled mid-session may only load in a new session; nothing in the plan depends on them.

### Subagents

- **Phase 5, fresh-eyes UX audit:** one general-purpose subagent with no build context walks Mary's story from the live URL and reports where it got stuck. That is the "3-minute test" run by someone who has not seen the app.
- The `code-review` skill runs its own reviewer agents. No other subagents: this is a single coherent codebase and context handoffs cost more than they save.

### Engineering skills per phase

| Phase | Skills                                                                                                                                                                                      |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0     | Design tokens and theming (CSS variables, no theme flash), database schema design, deterministic seed data                                                                                  |
| 1     | Mobile-first responsive layout, form UX and server validation (zod), prompt design and grounding for the AI menu, intent matching for the scripted fallback, accessible chat (live regions) |
| 2     | Time-based scheduling with an injectable clock, polling with visibility and idle back-off, data-dense table layout, optimistic UI feedback                                                  |
| 3     | Layout composition (presenter view with iframes), print CSS (QR cards), rate limiting, empty, loading and error states                                                                      |
| 4     | Vercel and Neon provisioning, secrets handling, cron security, production smoke testing                                                                                                     |
| 5     | Accessibility audit (WCAG 2.2 AA), performance (Lighthouse), UX writing, visual polish                                                                                                      |

---

## 2. Architecture

### Stack

Next.js 16 (App Router, React Server Components, Server Actions) · TypeScript strict · Tailwind CSS 4 · Drizzle ORM + `pg` (node-postgres) · zod · `@anthropic-ai/sdk` · `qrcode` · Vitest · Playwright · ESLint + Prettier · pnpm.

`pg` is used both locally and on Vercel (pooled Neon URL plus `attachDatabasePool` from `@vercel/functions`), so dev and prod share one driver.

### Folder structure

```
src/
  app/
    layout.tsx               fonts, theme bootstrap script, <html data-theme>
    page.tsx                 01 sign-in with role buttons
    t/[table]/page.tsx       02/03 welcome gift + join form (QR entry)
    me/page.tsx              04 reward card + countdown
    me/menu/page.tsx         05 AI menu chat
    me/rate/page.tsx         06 rating -> Google path or private feedback
    me/texts/page.tsx        07 simulated SMS thread
    me/refer/page.tsx        08 referral share (stretch)
    r/[code]/page.tsx        referral landing (stretch)
    review/page.tsx          placeholder "Google review" page
    join/[token]/page.tsx    joins an existing demo session from another device
    owner/
      layout.tsx             sidebar shell, demo clock bar
      page.tsx               09 overview: headline numbers, latest guests, texts for Mary
      customers/page.tsx     10 customer list
      customers/[id]/page.tsx   customer detail
      offers/page.tsx        11 offer + message templates (editable)
      reviews/page.tsx       ratings and private feedback
      menu/page.tsx          menu data the AI uses (read-only)
    waiter/page.tsx          12 redeem a code
    presenter/page.tsx       phone + dashboard side by side
    qr/page.tsx              printable QR cards per table
    api/
      ai/menu/route.ts       POST: AI menu answer (Claude or scripted)
      cron/reset/route.ts    GET: nightly reset, Bearer CRON_SECRET
  components/                ui/ (Button, Card, Input, Select, Pill, ThemeToggle, PhoneFrame...)
                             customer/, owner/, waiter/
  lib/
    db/schema.ts             Drizzle schema (7 tables)
    db/client.ts             pg pool + drizzle instance
    db/queries/*.ts          typed data access per area
    demo/session.ts          cookie -> demo_session row, demo "now"
    demo/clock.ts            pure clock maths (offset, days left, formatting)
    loyalty/codes.ts         offer code generation
    loyalty/offers.ts        issue, validate, redeem, expiry
    loyalty/scheduler.ts     plan texts on join; fire due texts; cancel on redeem
    loyalty/templates.ts     template defaults + rendering
    ai/menu-context.ts       menu JSON for the prompt
    ai/claude.ts             Claude call (structured output)
    ai/scripted.ts           scripted engine (intents over menu data + answer bank)
    ai/answer-bank.json      hand-written answers for the common demo questions
    ai/rate-limit.ts         per-session limit stored in Postgres
    validation.ts            zod schemas shared by actions and routes
  actions/                   Server Actions: join, rate, redeem, clock, templates, sign-in
db/migrations/               drizzle-kit SQL migrations
scripts/migrate.ts           run migrations (Vercel build + local)
scripts/seed.ts              seed CLI (calls lib/seed)
scripts/screenshots.ts       phase screenshots, light + dark
tests/unit/*.test.ts         Vitest
tests/e2e/mary.spec.ts       Playwright: Mary's full story
```

### Route map and roles

| Route                                                          | Who         | Access                                                                |
| -------------------------------------------------------------- | ----------- | --------------------------------------------------------------------- |
| `/`                                                            | All         | Public. Role buttons set a `cl_role` cookie (customer, owner, waiter) |
| `/t/[table]`, `/me/*`, `/review`, `/r/[code]`, `/join/[token]` | Customer    | Public (a QR scan must work with no sign-in)                          |
| `/owner/*`, `/presenter`, `/qr`                                | Owner       | Role cookie `owner`; otherwise redirect to `/`                        |
| `/waiter`                                                      | Waiter      | Role cookie `waiter` or `owner`                                       |
| `/api/cron/reset`                                              | Vercel Cron | `Authorization: Bearer $CRON_SECRET`                                  |

Sign-in is a demo convenience, not security: anyone can click Owner, so the cookies are not signed. Real protection is limited to the cron route and to the data scope of the demo session (an unguessable 24-character id).

### Data model (Drizzle)

The spec's six tables, plus `demo_session`. Rows created by a visitor carry `session_id`; seeded rows have `session_id = null` and are shared.

| Table          | Columns                                                                                                                                                                         |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `restaurant`   | id, name, slug, logo_url, google_review_url, offer_settings (jsonb: title, description, value, validity_days), message_templates (jsonb defaults)                               |
| `menu_item`    | id, restaurant_id, name, category (starter, main, dessert, drink), price_cents, description, tags text[] (spicy, vegetarian, vegan, gluten-free), allergens text[], sort_order  |
| `customer`     | id, restaurant_id, session_id?, first_name, phone, birthday_month (1 to 12), joined_at, table_number, visit_count, referred_by?, referral_code                                  |
| `offer`        | id, customer_id, session_id?, code (unique), type (welcome, birthday, referral), title, expires_at, redeemed_at?, created_at                                                    |
| `message`      | id, customer_id, session_id?, template (welcome, reminder, last_chance, birthday, referral), due_at, sent_at?, cancelled_at?, body?                                             |
| `rating`       | id, customer_id, session_id?, stars (1 to 5), feedback?, sent_to_google, created_at                                                                                             |
| `demo_session` | id (random 24-char token, also the cookie value), created_at, last_seen_at, clock_offset_minutes, settings (jsonb: owner's offer and template edits), ai_window_start, ai_count |

The spec puts the clock offset on `restaurant`; it moves to `demo_session` so visitors don't share a clock (decision 1).

### Demo clock

- `demoNow(session) = realNow + clock_offset_minutes`. All customer, offer and message times for session rows are written in demo time.
- Owner buttons: +1 day, +7 days, Fast-forward 14 days, Reset. Reset sets the offset to 0 **and** deletes the session's customers, offers, texts and ratings, so the story can restart.
- Clock maths is pure (`lib/demo/clock.ts`) and takes `now` as an argument, so tests don't depend on the real date.

### Simulated text scheduler

No background worker. Texts are rows in `message`:

1. **On join**, `planTexts(customer, demoNow)` inserts the welcome text (sent at once) and scheduled rows for reminder (+10 d), last-chance (+12 d), birthday (rule in decision 2) and, if built, bring-a-friend.
2. **Firing is lazy**: every dashboard poll, customer poll and clock change calls `fireDueTexts(session, demoNow)`, which locks the due rows (`sent_at IS NULL AND cancelled_at IS NULL AND due_at <= demoNow`, `FOR UPDATE SKIP LOCKED`) and sets `sent_at` and the rendered body. Bodies are rendered at fire time from the session's current templates, so an owner's template edit shows up on the next fast-forward.
3. **On redeem**, the welcome offer's pending reminder and last-chance texts get `cancelled_at`. The birthday text, when it fires, also issues a birthday offer code.
4. `sent_at = due_at` keeps the thread's date labels faithful ("Dec 31 · day 10").

### AI menu: no key today, real AI later

Every answer has one shape, whatever produced it: `{ text, itemIds[], source }`. Text allows **bold** only. `itemIds` render as the menu cards from the mock-up (Spicy Fried Plantain · FREE). The client reveals each answer word by word after a short typing indicator, so both engines feel the same.

The engine is picked per request, in order:

| Layer                  | When                                                                                                                                          | How                                                                                                                                                                                                                                                                                                                                                                                                             |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **A. Claude**          | `ANTHROPIC_API_KEY` is set (an Anthropic key, **or** a Vercel AI Gateway key together with `ANTHROPIC_BASE_URL=https://ai-gateway.vercel.sh`) | `@anthropic-ai/sdk`, model from `ANTHROPIC_MODEL` (default `claude-haiku-5-5`; through the Gateway `anthropic/claude-haiku-5-5`), low effort, short output. Menu JSON and rules in the system prompt; structured output gives `{text, itemIds}`, validated with zod, and unknown IDs are dropped.                                                                                                               |
| **B. Scripted engine** | No key, or Claude errors, times out (6 s) or hits a limit                                                                                     | Intent matcher over the menu data: allergens and gluten, spicy, vegetarian and vegan, cheapest, price of X, what's in X, recommendations, kids, drinks, desserts, the free appetizer, off-topic refusal. Answers come from `answer-bank.json` (hand-written and varied for the common demo questions) or are composed from the menu data, so they can never mention a dish, price or allergen that isn't in it. |

Why this design:

- **It works today for free** and answers the demo questions better than a generic chatbot would.
- **Real AI can be switched on for free:** Vercel's AI Gateway gives every team $5 of credits every 30 days. A gateway key plus the base URL routes the same SDK code to Claude, with no code change. At Haiku prices that is thousands of questions a month. I'll ask before creating the gateway key in phase 4.
- **An Anthropic key later** is one env var change; nothing else changes.
- **Safety in both layers:** grounded only in the menu; any allergy answer ends with "please confirm with your server"; non-menu topics get a polite refusal; a unit test checks that every dish named in the answer bank exists with the right price.
- **Honesty for the presenter:** the owner's "Menu for the AI" page shows which mode is active (Live Claude or Demo answers), so a presenter is never caught out.

Rate limit: 20 questions per session per rolling hour, stored on `demo_session` (works across serverless instances), plus a 300-character question limit.

### Nightly reset

`vercel.json` cron `0 3 * * *` (03:00 UTC = 3 a.m. Monrovia) calls `GET /api/cron/reset`. The route checks `Authorization: Bearer $CRON_SECRET`, then in one transaction truncates all tables and re-runs the seed. Visitors whose session row disappears get a fresh session on their next request. The same seed runs locally with `pnpm db:seed`.

### Seed data

- Sinkor Bistro with ~18 menu items (decision 9).
- 40 past guests spread over the last 60 days with Liberian first names, tables 1 to 8, visit counts 1 to 5, welcome offers (about 2/3 redeemed), sent texts and ratings (mostly 4 to 5 stars, a few private 1 to 3 with feedback).
- Seed dates are relative to the moment the seed runs, using a fixed random seed, so the numbers look the same every night.

### Live updates

The owner dashboard and Mary's texts screen re-fetch their server-rendered data every 3 seconds (`router.refresh()` from a small `AutoRefresh` component; no separate JSON routes). Polling pauses when the tab is hidden and after 10 minutes without input, with a "Live updates paused, resume" chip. This keeps Neon's free compute hours from being used up by a tab left open overnight.

### Theme

Tokens from `design-tokens.md` as CSS variables on `html[data-theme]`, mapped into Tailwind with `@theme inline`. A small inline script in `<head>` applies the saved theme before first paint (no flash). Light is the default; the choice is saved in `localStorage` (`corex-theme`). The toggle is an icon button in every header (decision logged).

---

## Neon on the free plan

How it works:

- **Neon is serverless Postgres.** Compute (CPU and RAM) and storage are separate. Compute starts on the first query and **suspends after 5 minutes idle**; on the Free plan this can't be turned off. The first query after a suspension waits for a cold start (usually well under a second).
- **Free plan limits (current Neon docs):** 1 GB storage and 100 CU-hours of compute per project per month, autoscaling up to 2 CU. At the smallest size (0.25 CU), 100 CU-hours is about 400 hours awake per month. This demo's data is well under 10 MB.
- **Through the Vercel Marketplace**, Neon is billed through Vercel and injects `DATABASE_URL` (pooled), `DATABASE_URL_UNPOOLED` and `PG*` vars into the project automatically. The Free plan costs nothing and needs no card.
- **What uses the budget:** only time awake. The nightly reset wakes it for seconds. A pitch of 10 minutes uses about 0.05 CU-hours. The risk is a dashboard left polling for days, which the visibility and idle pause handles.

Why it is deferred to phase 4: my Vercel tools can't install a Marketplace integration, and this container can't reach Neon directly. Phases 0 to 3 run against a local Postgres 16 with the same schema and driver. In phase 4:

1. I create the Vercel project linked to the GitHub repo.
2. **You** open the project → Storage → Create Database → Neon → Free plan → connect it to the project (one minute). Neon was chosen in the brief; if you'd rather avoid this step, Prisma Postgres on the Marketplace has the same one-click flow.
3. Migrations run in the Vercel build (`scripts/migrate.ts` with `DATABASE_URL_UNPOOLED`), and the seed runs when the database is empty and through the cron route afterwards, so nothing has to reach Neon from this container.

---

## 3. Phases

Each phase ends with: tests green, `code-review` on the diff, screenshots in `screenshots/phase-N/` (light and dark; phone 390×844 @3x, desktop 1440×900 @2x full page) compared against the mock-ups, a commit, a push to the working branch and `main`, and a phase report.

### Phase 0: Foundations

- [x] Next.js 16 + TS strict + Tailwind 4 + pnpm, ESLint + Prettier, Vitest, Playwright config
- [x] Design tokens (light, dark), fonts (Inter, Space Grotesk via `next/font`), theme bootstrap and toggle
- [x] UI primitives needed so far: icons, brand mark, ThemeToggle (form primitives move to phase 1, where the first forms are)
- [x] Drizzle schema (7 tables), first migration, `scripts/migrate.ts`
- [x] Seed: Sinkor Bistro, 19 menu items, 40 past guests over 60 days, offers, texts, ratings
- [x] Demo session cookie and `demo_session` row
- [x] Sign-in screen with one-click role buttons, role cookie, route guards
- [x] `.env.example`, README (run, seed, reset, deploy)
- [x] Screenshot script

**Done when:** the sign-in screen matches mock-up 01 in both themes; `pnpm db:migrate && pnpm db:seed` runs cleanly twice in a row; lint, typecheck and tests pass.

### Phase 1: Customer flow

- [x] `/t/[table]`: welcome gift card + join form (zod-validated server action; Mary prefilled via the Customer button)
- [x] Join creates customer, welcome offer (unique code, 14 days) and planned texts; returning phone number gets the existing card back
- [x] `/me`: reward card with code, days-left countdown and dashed progress bar, expiry date, actions
- [x] `/me/menu`: category chips, chat, typing indicator, item cards, Claude + scripted engines, answer bank, rate limit
- [x] `/me/rate`: stars; 4 to 5 → Google review card → `/review` placeholder; 1 to 3 → private feedback form → thank-you state; code reminder footer
- [x] `/me/texts`: SMS thread with demo clock banner, polling, a Fast-forward 14 days shortcut, "Mary returns: redeem the code" and "Back to start"
- [x] Unit tests: code generation, expiry and days-left, text planning, scripted engine safety

**Done when:** on a 390 px phone, Mary goes scan → join → reward card → AI menu (3 questions answered correctly) → rating (both paths) without errors, and screens 02 to 06 match the mock-ups in both themes.

### Phase 2: Owner and waiter

- [x] Owner shell: sidebar, demo clock bar (+1 day, +7 days, Fast-forward 14 days, Reset)
- [x] Overview: headline numbers (guests joined, offers redeemed, came back + return rate, average rating + sent to Google), latest guests table, texts for Mary with Sent and Scheduled badges, "See Mary's phone"
- [x] Customers list and detail; Reviews and feedback; Menu for the AI (with AI mode badge)
- [x] Offers and texts: edit offer title, description and validity, and each text template (zod-validated, per session, with a reset-to-default option)
- [x] Waiter: check code → valid, expired, redeemed or unknown states; mark as redeemed → visit count +1; cancels pending reminders
- [x] 3-second polling with visibility and idle pause
- [x] Unit tests: scheduler firing and cancellation, clock maths

**Done when:** Fast-forward 14 days makes the reminder, birthday and last-chance texts appear on Mary's phone within 3 seconds; redeeming MJ-xxxx changes the dashboard (offers redeemed +1, Mary's visits 2) within 3 seconds; screens 07 and 08 match the mock-ups.

### Phase 3: Presenter and polish

- [x] `/presenter`: phone frame (customer view) + dashboard side by side, sharing one demo session; "Try it on your own phone" QR
- [x] `/join/[token]` for the second device
- [x] `/qr`: printable QR cards for tables 1 to 8 (A4, 2×4, print CSS)
- [x] Nightly reset route + `vercel.json` cron
- [x] Loading, empty and error states (`loading.tsx`, `error.tsx`, `not-found.tsx`, empty tables)
- [x] AI route rate limiting and input limits verified
- [x] Referral share and landing (stretch, only if time allows)
- [x] Playwright e2e: Mary's full story

**Done when:** a full pitch on `/presenter` runs in under 3 minutes; the e2e test passes; the reset route rejects calls without the secret.

### Phase 4: Deploy

- [x] `security-review` on the codebase
- [x] Vercel project linked to GitHub, production branch `main`
- [ ] Neon Free provisioned through the Marketplace (your one click)
- [x] Env vars: `CRON_SECRET`, AI Gateway key, base URL and model (approved by Esther); `NEXT_PUBLIC_SITE_URL` not needed on Vercel
- [ ] Migrations + seed on first deploy, cron registered
- [ ] Smoke test of the full story on production, screenshots in `screenshots/production/`

**Done when:** the live `*.vercel.app` URL runs Mary's story end to end.

### Phase 5: UX audit

- [ ] 3-minute test (fresh-eyes subagent), clarity, accessibility (axe + keyboard + contrast), responsiveness (360 px, tablet, 1280 px presenter), Lighthouse (performance, accessibility, best practices ≥ 90 on customer pages), polish
- [ ] `UX-AUDIT.md` ranked by impact; fix all high and medium items
- [ ] Redeploy; `screenshots/final/`; closing report

**Done when:** `UX-AUDIT.md` is written and the fixes are live.

---

## 4. Risks and mitigations

| Risk                                                    | Mitigation                                                                                                                                                                 |
| ------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Visitors interfering with each other                    | Per-browser demo sessions; shared sample data is read-only                                                                                                                 |
| Neon free compute used up by an open dashboard          | Polling pauses when hidden or idle; queries are single round trips                                                                                                         |
| Neon cold start makes the first click feel slow         | Skeleton loading states; the presenter view warms the database on load                                                                                                     |
| Scripted AI looks fake on unexpected questions          | Answer bank for the common questions, suggested-question chips, graceful "I can only help with the menu" answer; real Claude available through the free AI Gateway credits |
| AI inventing dishes, prices or allergen facts           | Menu-only system prompt, structured output with ID validation, allergy disclaimer, tests over the answer bank                                                              |
| Nightly reset during a live pitch                       | Runs at 03:00 UTC; affected visitors get a fresh session automatically                                                                                                     |
| Vercel Hobby terms (non-commercial)                     | Flagged: move to Pro before real prospect pitches                                                                                                                          |
| Vercel Hobby cron is daily only, timing within the hour | One nightly run is all that's needed                                                                                                                                       |
| Public GitHub repo                                      | No secrets in code; brief and mock-ups kept out of git; `.env*` ignored                                                                                                    |
| Scope creep (12 screens + presenter)                    | Phases in spec order; referrals only if time allows                                                                                                                        |
| This container can't reach Vercel's API or Neon         | All Vercel work goes through the Vercel MCP; DB work runs in the Vercel build and the cron route                                                                           |

---

## 5. Environment variables

See `.env.example`. Summary:

| Variable                | Where  | Required | Notes                                                              |
| ----------------------- | ------ | -------- | ------------------------------------------------------------------ |
| `DATABASE_URL`          | All    | Yes      | Pooled Postgres URL (Neon injects it)                              |
| `DATABASE_URL_UNPOOLED` | Build  | Prod     | Direct URL for migrations (Neon injects it)                        |
| `CRON_SECRET`           | Server | Prod     | Bearer secret for `/api/cron/reset` (Vercel Cron sends it)         |
| `NEXT_PUBLIC_SITE_URL`  | All    | Prod     | Used in QR codes and referral links                                |
| `ANTHROPIC_API_KEY`     | Server | No       | Unset: scripted answers. Set: Claude                               |
| `ANTHROPIC_BASE_URL`    | Server | No       | Only for the Vercel AI Gateway (`https://ai-gateway.vercel.sh`)    |
| `ANTHROPIC_MODEL`       | Server | No       | Default `claude-haiku-5-5` (Gateway: `anthropic/claude-haiku-5-5`) |
