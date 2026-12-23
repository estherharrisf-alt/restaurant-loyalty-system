# Corex Loyalty demo: handoff guide

This is the single document to read before working on this project. It explains what the product is, what is already built, how every part works, and what is left to do. It is written so another developer or AI agent can continue without any earlier conversation.

**Read in this order:**

1. This file.
2. `AGENTS.md`: rules for this Next.js version (it differs from older Next.js; read the bundled docs in `node_modules/next/dist/docs/` before writing Next.js code).
3. `PLAN.md`: the agreed plan, phase checklists and acceptance criteria.
4. `DECISIONS.md`: every build decision, one line each, by phase. Don't undo a decision without a reason.
5. `docs/brief/` (in the handoff zip only, see below): the original brief, the MVP spec, the mock-up screenshots and HTML, and the original build prompt.

> `docs/brief/` is not in the GitHub repository on purpose: the repository is public and the spec names a person. It ships in the handoff zip. Locally it was kept in a git-ignored `.brief/` folder.

---

## 1. What this is

**Corex Loyalty** is a restaurant loyalty product by Corex Digital Solutions (Monrovia, Liberia). This repository is its **public pitch demo**: a working copy on sample data for a fictional restaurant, **Sinkor Bistro**, with one-click role sign-in and a nightly reset. Nothing a visitor does reaches a real person: text messages are simulated on screen.

**The story the demo tells (Mary's journey):**

1. **Scan:** Mary scans the QR code on table 4 and lands on Sinkor Bistro's page (no app).
2. **Join:** she enters first name, phone and birthday month and unlocks a welcome gift.
3. **Welcome offer:** a free appetizer with a unique code (like `MJ-7K24`), valid 14 days, with a countdown.
4. **AI menu:** she asks questions ("Is the chicken gluten-free?", "Something spicy and vegetarian?") and gets answers drawn only from the menu.
5. **Rate:** 4 to 5 stars sends her to a Google review page (a placeholder in the demo); 1 to 3 stars opens private feedback to the owner.
6. **Owner view:** the owner watches Mary appear live on the dashboard, with her code, rating and scheduled texts.
7. **Fast-forward:** the presenter moves the demo clock ahead; simulated texts land on Mary's phone (reminder, birthday treat, last-chance nudge).
8. **Return visit:** a waiter redeems her code; her visit count goes to 2 and the dashboard updates.
9. **Referral:** Mary shares her link; a friend joins the same demo and Mary earns a free drink.

**Roles:** Customer (phone-first web app), Owner (dashboard), Waiter (redeem screen), plus a **Presenter mode** showing the phone and dashboard side by side.

**Success test:** someone who has never seen it understands the whole journey in under 3 minutes.

---

## 2. Status (as of Dec 23, 2026)

| Phase                   | Scope                                                                     | Status                           |
| ----------------------- | ------------------------------------------------------------------------- | -------------------------------- |
| 0. Foundations          | Next.js app, tokens, theme toggle, schema, seed, sign-in                  | Done                             |
| 1. Customer flow        | QR entry, join, reward card, AI menu, rating, texts                       | Done                             |
| 2. Owner and waiter     | Dashboard, demo clock, templates, redeem, live updates                    | Done                             |
| 3. Presenter and polish | Presenter mode, QR cards, nightly reset, error pages, referrals, e2e test | Done                             |
| 4. Deploy               | Vercel + Neon, env vars, cron, production smoke test                      | **Partly done** (see 2.1)        |
| 5. UX audit             | Audit, fixes, final screenshots                                           | **Not started** (see section 13) |

**Quality gates passing on the last commit:** TypeScript strict, ESLint, Prettier, 69 unit tests (Vitest), 1 end-to-end test of the full story (Playwright, ~13 s), production build.

### 2.1 Deployment state

- A Vercel project **`corex-loyalty-demo`** exists, linked to the GitHub repo `estherharrisf-alt/restaurant-loyalty-system`, production branch `main`. Node 24, functions in Frankfurt (`fra1`). Vercel login protection applies to preview deployments only (production will be public).
- Environment variables already set in Vercel (production and preview): `CRON_SECRET`, `ANTHROPIC_API_KEY` (a Vercel AI Gateway key, 1 year, $5 monthly budget), `ANTHROPIC_BASE_URL=https://ai-gateway.vercel.sh`, `ANTHROPIC_MODEL=anthropic/claude-haiku-5-5`.
- **Missing:** the Neon Postgres database. Nothing has been deployed yet, because the build runs migrations and needs `DATABASE_URL`.
- `vercel.json` disables builds for `claude/*` branches; only `main` deploys.
- The latest work is on the `claude/cool-albattani-5b2xsq` branch. `main` lags it by the last docs and `vercel.json` commits (held back so `main` doesn't trigger a Vercel build that fails without the database). Merge the branch into `main` when deploying.

**To finish deployment:** see section 12.

---

## 3. Quick start (local)

Requirements: Node 22+ (24 LTS recommended), pnpm 10, Postgres 16.

```bash
pnpm install
cp .env.example .env            # set DATABASE_URL; CRON_SECRET can be any string locally
pnpm db:migrate                 # create tables (db/migrations)
pnpm db:seed                    # Sinkor Bistro, 19 menu items, 40 sample guests
pnpm dev                        # http://localhost:3000
```

A local database:

```bash
sudo -u postgres psql -c "create user corex with password 'corex' createdb;"
sudo -u postgres createdb -O corex corex_loyalty
# DATABASE_URL=postgres://corex:corex@localhost:5432/corex_loyalty
```

Without `ANTHROPIC_API_KEY` the AI menu uses scripted answers; everything else works the same.

| Command                                          | Purpose                                                                                                                                 |
| ------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm dev` / `pnpm build && pnpm start`          | Dev server / production build and server                                                                                                |
| `pnpm typecheck`                                 | `next typegen && tsc --noEmit` (typegen creates the global `PageProps`, `LayoutProps`, `RouteContext` types)                            |
| `pnpm lint`, `pnpm format`, `pnpm format:check`  | ESLint 10 flat config, Prettier                                                                                                         |
| `pnpm test`                                      | Vitest unit tests (`tests/unit`)                                                                                                        |
| `pnpm test:e2e`                                  | Playwright end-to-end test; builds and starts its own server on port 3100, or set `BASE_URL=http://localhost:3000` to use a running one |
| `pnpm db:generate`                               | New migration after editing `src/lib/db/schema.ts`                                                                                      |
| `pnpm db:migrate`, `pnpm db:seed` (= `db:reset`) | Apply migrations; wipe and reload all demo data                                                                                         |
| `pnpm screenshots <phase>`                       | HD screenshots, light and dark, into `screenshots/` from a running server (phases `0` to `3` defined in `scripts/screens.ts`)           |

**Demo walkthrough by hand:** open `/`, tap **Customer** (Mary's details are prefilled), unlock the gift, ask the AI menu, rate 5 stars, post to Google, see the texts, then in another tab tap **Owner**, press **Fast-forward 14 days**, go back to Mary's texts, tap **Mary returns: redeem the code**, mark as redeemed, and watch the dashboard. Or use **presenter mode** from the start page.

---

## 4. Tech stack and framework notes

| Area            | Choice                                                                                                                                                               |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Framework       | **Next.js 16.5** (App Router, React 19.3), **Cache Components** and **Partial Prefetching** on                                                                       |
| Language        | TypeScript strict                                                                                                                                                    |
| Styling         | Tailwind CSS 4 (`@theme inline` tokens in `src/app/globals.css`, loaded via `@tailwindcss/turbopack`)                                                                |
| Database        | Postgres (Neon in production), **Drizzle ORM** with SQL migrations, `pg` driver (+ `attachDatabasePool` on Vercel)                                                   |
| Validation      | zod 4 on every Server Action and route                                                                                                                               |
| AI              | `@anthropic-ai/sdk` (structured output via `messages.parse` + `zodOutputFormat`), Claude Haiku 5.5, through Vercel AI Gateway or an Anthropic key; scripted fallback |
| QR codes        | `qrcode` (inline SVG)                                                                                                                                                |
| Tests           | Vitest 5, Playwright 1.63 (pinned to match the pre-installed Chromium), axe-core available                                                                           |
| Package manager | pnpm                                                                                                                                                                 |

**Next.js 16 specifics that matter here (read `AGENTS.md`):**

- **Cache Components:** any component that reads cookies, headers, params, searchParams or the database at request time must sit inside `<Suspense>`, or the build fails with "blocking route". Every page in this app has a static shell and streams its data (`<Suspense fallback={<ScreenSkeleton/>}>`).
- **Client hooks that read the URL** (`usePathname`, `useSearchParams`) also need a `<Suspense>` boundary on dynamic routes (see `src/app/owner/layout.tsx`).
- **Middleware is now `src/proxy.ts`.**
- `refresh()` from `next/cache` inside a Server Action re-renders the current page.
- `PageProps<'/route'>`, `LayoutProps`, `RouteContext` are generated globals (run `next typegen`).
- Next 16 keeps the previous route mounted but hidden after a client navigation (React Activity). Test selectors should target visible text or `main`, or they may match hidden copies.
- `create-next-app` regenerates the managed blocks in `AGENTS.md`; keep them.

---

## 5. Feature catalogue (screens)

Mock-up numbers refer to `docs/brief/mockups/` (`screenshots/light|dark/NN-*.png` and `html/NN-*.html` with exact CSS).

### Customer (phone, 390 px design width, max 440 px column)

| Screen               | Route        | Main files                                                                                                    | Behaviour and states                                                                                                                                                                                                                                                                          |
| -------------------- | ------------ | ------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sign-in (mock-up 01) | `/`          | `src/app/page.tsx`, `src/actions/auth.ts`                                                                     | Three role buttons (Customer, Owner, Waiter) set the `cl_role` cookie. "Pitching on a laptop? Open presenter mode" signs in as Owner and opens `/presenter`. Carries `?next=` back after a guarded redirect.                                                                                  |
| Welcome + join (02)  | `/t/[table]` | `src/app/t/[table]/page.tsx`, `src/components/customer/join-form.tsx`, `joinAction` in `src/actions/guest.ts` | Gift card + form (first name, phone, birthday month). `?demo=mary` prefills Mary (used by the Customer button). `?ref=<code>` shows "MARY INVITED YOU". Field errors under each input; values kept. Already joined → redirect to `/me`. Invalid table → 404.                                  |
| Reward card (03)     | `/me`        | `src/app/me/page.tsx`, `countdown.tsx`                                                                        | Offer title and description (owner-editable), unique code, calendar-day countdown with one dash per day, "Last day to use it" on day 14, Redeemed / Expired states, extra rewards list (birthday dessert, free drinks), buttons: Ask the AI menu, Rate your visit, Texts (n), Bring a friend. |
| AI menu (04)         | `/me/menu`   | `src/app/me/menu/page.tsx`, `menu-chat.tsx`, `src/app/api/ai/menu/route.ts`                                   | Greeting, 4 suggested questions, course chips (ask "What starters do you have?"), typing indicator, word-by-word reveal (instant with reduced motion), menu cards (FREE badge on starters while the welcome code is unused), errors in red-bordered bubbles, rate-limit message.              |
| Rate (05)            | `/me/rate`   | `rating-panel.tsx`, `rateAction`, `googleReviewAction`, `feedbackAction`                                      | Rating saved the moment a star is tapped. 4 to 5: Google card → `/review`. 1 to 3: private feedback form → thank-you. Dashed footer with the code and days left.                                                                                                                              |
| Review placeholder   | `/review`    | `src/app/review/page.tsx`                                                                                     | "This is where Google reviews would open"; nothing is posted.                                                                                                                                                                                                                                 |
| Texts (06)           | `/me/texts`  | `src/app/me/texts/page.tsx`, `text-thread.tsx`, `fast-forward-button.tsx`                                     | Demo clock banner, SMS thread with date headers ("Dec 31 · day 10"), refreshes every 3 s, "n more texts are scheduled" card with **Fast-forward 14 days**, "Mary returns: redeem the code" (signs in as waiter, opens `/waiter?code=`), Back to start.                                        |
| Bring a friend       | `/me/refer`  | `src/app/me/refer/page.tsx`, `share-link.tsx`                                                                 | Share link (native share sheet or copy), friends who joined, free drinks earned.                                                                                                                                                                                                              |

### Waiter

| Screen      | Route     | Files                                                                                                                     | Behaviour                                                                                                                                                                                                                                                                                                              |
| ----------- | --------- | ------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Redeem (07) | `/waiter` | `src/app/waiter/page.tsx`, `src/components/waiter/redeem-panel.tsx`, `src/actions/waiter.ts`, `src/lib/loyalty/redeem.ts` | Code input (accepts `mj 7k24`, `MJ7K24`), Check. Results: Valid code (title, guest, expiry, visits, last rating) → Mark as redeemed; Redeemed (date); Expired; Not found; wrong format; Sample guest (read-only). Redeem adds a visit and cancels the welcome offer's pending reminder texts. `?code=` checks on load. |

### Owner (desktop dashboard; side menu from 1024 px, top link row below)

| Screen               | Route                                       | Files                                                                                               | Behaviour                                                                                                                                                                                                                                                                |
| -------------------- | ------------------------------------------- | --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Overview (08)        | `/owner`                                    | `src/app/owner/page.tsx`, `stat-tile`/`Panel` in `parts.tsx`, `guests-table.tsx`, `texts-panel.tsx` | 4 headline tiles (Guests joined + today, Offers redeemed + %, Came back + return rate, Average rating + sent to Google), Latest guests (NEW badge for the visitor's own guests), Texts for Mary (Sent / Scheduled / Cancelled), "See Mary's phone". Refreshes every 3 s. |
| Demo clock bar       | every owner page                            | `clock-bar.tsx`, `src/actions/clock.ts`                                                             | +1 day, +7 days, Fast-forward 14 days, Reset (second tap confirms).                                                                                                                                                                                                      |
| Customers            | `/owner/customers`, `/owner/customers/[id]` | `customers/*`                                                                                       | All guests with phone; detail page with profile (incl. "Referred by"), offers, ratings, texts.                                                                                                                                                                           |
| Offers and texts     | `/owner/offers`                             | `settings-form.tsx`, `src/actions/owner.ts`                                                         | Edit offer name, description, validity (1 to 60 days) and 5 text templates; placeholders validated; "Restore the original wording". Per demo session.                                                                                                                    |
| Reviews and feedback | `/owner/reviews`                            | `rating-bars.tsx`                                                                                   | 4 tiles, star distribution bars (count at the tip), latest feedback with private notes.                                                                                                                                                                                  |
| Menu for the AI      | `/owner/menu`                               | `src/app/owner/menu/page.tsx`                                                                       | Badge "Live Claude" or "Demo answers" + the menu table the AI uses.                                                                                                                                                                                                      |
| Presenter mode       | `/presenter`                                | `src/components/presenter/stage.tsx`                                                                | Phone (iframe, scaled to fit) + dashboard (iframe) side by side, 5-step pitch script, Restart pitch, "Try it on your own phone" QR (joins this demo from a real phone), Exit, theme toggle. Inside frames the owner menu hides (`data-embedded`).                        |
| Table QR cards       | `/qr`                                       | `src/app/qr/page.tsx`                                                                               | 8 printable cards (tables 1 to 8), A4, 2 × 4, black on white.                                                                                                                                                                                                            |

### System routes

| Route                                            | Purpose                                                                                                                 |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| `POST /api/ai/menu`                              | AI menu answers (`{ question, history }` → `{ text, itemIds, source }`); rate limited                                   |
| `GET /api/cron/reset`                            | Nightly reset (Vercel Cron, `Authorization: Bearer $CRON_SECRET`, constant-time check); wipes all demo data and reseeds |
| `GET /join/[token]`                              | Moves a browser into an existing demo session (presenter QR)                                                            |
| `GET /r/[code]`                                  | Referral link: moves the friend into the referrer's demo, opens the join form with `?ref=`                              |
| `not-found.tsx`, `error.tsx`, `global-error.tsx` | 404, error with "Try again", root-layout failure page                                                                   |

### Access rules (`src/lib/demo/cookies.ts`, enforced in `src/proxy.ts`)

- Customer pages are public (a QR scan must work without sign-in).
- `/owner/*`, `/presenter`, `/qr` need role `owner`; `/waiter` needs `waiter` or `owner`. Otherwise redirect to `/?next=`.
- Signing in **never downgrades** (owner stays owner when tapping "Mary returns"), so a dashboard open in the same browser keeps updating.
- Roles are a demo convenience, not security: the cookies aren't signed. All actions only touch the caller's own demo session.

---

## 6. Data model (`src/lib/db/schema.ts`, migrations in `db/migrations`)

Eight tables: the spec's six, plus `demo_session` (per-visitor isolation) and `rate_limit`.

| Table          | Key columns                                                                                                                                           | Notes                                           |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| `restaurant`   | name, slug, logo_url, google_review_url, offer_settings (jsonb), message_templates (jsonb)                                                            | One row (Sinkor Bistro)                         |
| `menu_item`    | id (slug), category (starter/main/dessert/drink), price_cents, description, highlight, tags[], allergens[], sort_order                                | 19 items                                        |
| `demo_session` | id (24-char random token = cookie value), created_at, last_seen_at, clock_offset_minutes, settings (jsonb: owner's offer/template edits)              | One per browser                                 |
| `customer`     | session_id (null = shared sample guest), first_name, phone, birthday_month, joined_at, table_number, visit_count, referred_by, referral_code (unique) |                                                 |
| `offer`        | customer_id, session_id, code (unique), type (welcome/birthday/referral), title, created_at, expires_at, redeemed_at                                  |                                                 |
| `message`      | customer_id, session_id, template (welcome/reminder/last_chance/birthday/referral), due_at, sent_at, cancelled_at, body                               | Simulated texts                                 |
| `rating`       | customer_id, session_id, stars (1 to 5), feedback, sent_to_google, created_at                                                                         |                                                 |
| `rate_limit`   | key, window_start, count                                                                                                                              | AI quotas: `session:<id>`, `ip:<salted sha256>` |

---

## 7. How the core mechanics work

### Demo sessions (visitor isolation)

`src/proxy.ts` gives every browser a `cl_demo` cookie (24 URL-safe random characters). `getDemoContext()` (`src/lib/demo/session.ts`) upserts the `demo_session` row and returns the demo "now". The owner sees the 40 shared sample guests (`session_id IS NULL`) plus the visitor's own guests. Sample data is read-only for visitors. `cl_guest` remembers which guest the phone shows (must belong to the session).

### Demo clock (`src/lib/demo/clock.ts`, pure functions)

`demoNow = realNow + clock_offset_minutes`. Visitor rows are written in demo time. Monrovia is UTC, so the restaurant calendar is the UTC calendar. **Offers expire at the end of their last calendar day** (`offerExpiry`: joined Dec 21 + 14 days → usable through Jan 4), so a 14-day fast-forward still leaves the code valid for the waiter. `daysLeft` counts calendar days. Reset deletes the visitor's guests and sets the offset to 0 (template edits stay).

### Simulated texts (`src/lib/loyalty/scheduler.ts`, `fire.ts`, `texts.ts`, `templates.ts`)

On join, `planTexts` inserts: welcome (sent immediately), referral "bring a friend" (day 5), reminder (day 10), last-chance (day 12), birthday (1st of the birthday month at 10:00, or the next day if the guest joins in that month). Follow-ups that would land after expiry are skipped. **No background worker:** `fireDueTexts(session, now)` runs on every page render that shows texts, every dashboard refresh and every clock change. It locks due rows with `FOR UPDATE SKIP LOCKED`, renders the body from the session's current templates, sets `sent_at = due_at` (so the thread shows the scheduled date), and issues a "Free dessert" offer when the birthday text fires. Redeeming the welcome offer cancels pending reminder and last-chance texts.

### Codes (`src/lib/loyalty/codes.ts`)

Offer codes: 2 letters + dash + 4 characters from an alphabet without I, O, 0, 1 (first letter = guest initial when possible; at least one digit and one letter). Birthday codes `MJ-Bxxx`. Referral codes `firstname-xxxxxxxx` (8 random characters, unguessable, because a referral link joins the referrer's demo). Unique inserts retry on collision.

### Join (`joinGuest` in `src/lib/db/queries/guest.ts`)

One transaction that locks the session row (no double-tap duplicates). The same phone (digits only) in the same session returns the existing guest. Creates customer, welcome offer and planned texts. With a valid referral code from the same session, sets `referred_by` and gives the referrer a "Free drink" offer (30 days).

### Redeem (`src/lib/loyalty/redeem.ts`)

`lookupCode` returns valid / redeemed / expired / not_found / sample / invalid; other visitors' codes read as not found. `redeemCode` locks the offer row, sets `redeemed_at`, adds a visit, cancels reminders.

### Live updates (`src/components/ui/auto-refresh.tsx`)

Owner pages and the texts screen call `router.refresh()` every 3 s. Paused while the tab is hidden and after 10 minutes without input ("Live updates paused · Resume"), to save database compute.

### AI menu (`src/lib/ai/*`)

- `engine.ts` chooses: **Claude** when `ANTHROPIC_API_KEY` (or `ANTHROPIC_AUTH_TOKEN`) is set, otherwise or on any error the **scripted engine**. No code change to switch.
- `claude.ts`: model `ANTHROPIC_MODEL` (default `claude-haiku-5-5`), `messages.parse` with a zod schema `{ text, itemIds }`, effort `low`, no retries, 8 s timeout. System prompt = rules + menu JSON (cache-marked), guest details in a second block. Rules: menu-only facts, end allergy answers with "For a serious allergy, please confirm with your server.", 1 to 3 sentences, decline off-topic. Output guard: unknown item ids dropped, `**bold**` removed from anything that isn't a real dish name.
- Through **Vercel AI Gateway**: `ANTHROPIC_API_KEY=<gateway key>`, `ANTHROPIC_BASE_URL=https://ai-gateway.vercel.sh`, `ANTHROPIC_MODEL=anthropic/claude-haiku-5-5`.
- `scripted.ts` + `answer-bank.json`: intent matching over the menu data (allergens, diets, spicy/mild, categories, prices, cheapest, under $X, kids, free appetizer, house picks, named dishes) and 8 hand-written answers (chicken gluten, identity, hours, booking, delivery, payment, Liberian dishes, thanks). It can only name real dishes and prices; unit tests enforce this.
- `rate-limit.ts`: 20 questions per session per hour and 60 per hashed IP per hour (Postgres), 300-character questions, last 6 turns of history.

### Seed and nightly reset (`src/lib/seed/*`, `scripts/seed.ts`, `src/app/api/cron/reset/route.ts`)

Deterministic (fixed PRNG seed), dates relative to the moment it runs. 40 sample guests over 60 days; the 5 most recent match the dashboard mock-up (Kebeh, Emmanuel, Musu, James, Fatu). With Mary joined and rated 5 stars, the dashboard shows exactly the mock-up's numbers: **41 joined, 27 redeemed (66%), 16 came back (39%), 4.6 average, 12 sent to Google**. The seed truncates every table, so it also wipes all visitors' demos. Vercel Cron runs it at 03:00 UTC (`vercel.json`). The Vercel build runs `migrate` then `seed --if-empty`.

### Security measures

Zod on all input; Drizzle parameterised queries; constant-time cron secret check; open-redirect-safe `?next=`; security headers (`X-Frame-Options: SAMEORIGIN`, `frame-ancestors 'self'`, `nosniff`, strict referrer, minimal permissions policy, no `X-Powered-By`); only inline HTML is server-generated QR SVG; no secrets in the client bundle; raw IPs never stored.

---

## 8. Design system

Source of truth: the mock-ups (`docs/brief/mockups/`) and `docs/brief/mockups/design-tokens.md`.

- **Light mode is the default.** The theme lives on `<html data-theme>`, applied by an inline head script from `localStorage['corex-theme']` before first paint; a `storage` listener keeps presenter frames in sync. Every header has a 44 px theme toggle.
- **Tokens** (`src/app/globals.css`, Tailwind names `bg`, `surface`, `chip`, `bubble`, `line`, `line-strong`, `ink`, `ink-2`, `muted`, `placeholder`, `good`, `bad`, `accent`, `accent-text`, `on-accent`, `star`, `chart`). Accent `#2DD4BF`; accent text `#19746A` light / `#2DD4BF` dark. Added beyond the brief: `bad` (errors) and `chart` (`#0E8C7E` / `#20B2A0`, validated chart colours).
- **Fonts:** Inter (body), Space Grotesk 500/700 (headings, codes, numbers) via `next/font`.
- **Shapes:** cards 16 to 20 px radius, buttons 14 px (primary 52 px tall), inputs 12 px (48 px tall), pills 999 px, touch targets ≥ 44 px, focus ring 2 px `accent-text`.
- **Components:** `src/components/ui/` (Button/LinkButton variants primary, secondary, dark, ghost; Field/Input/Select; icons traced from the mock-ups; BrandMark; ThemeToggle; AutoRefresh), `src/components/customer/screen.tsx` (CustomerScreen column, CustomerHeader, ScreenSkeleton), `src/components/owner/parts.tsx` (Panel, StatTile, TextBadge, NewBadge, EmptyState, table classes).
- **Mock-up to route map:** 01 → `/`, 02 → `/t/4`, 03 → `/me`, 04 → `/me/menu`, 05 → `/me/rate`, 06 → `/me/texts`, 07 → `/waiter`, 08 → `/owner`. Screens without mock-ups (Customers, Offers, Reviews, Menu, presenter, QR, refer, review placeholder, 404) follow the same style.
- Built screenshots for comparison: `screenshots/phase-0` to `phase-3` (phone 390×844 @3x, tablet 820 @2x, laptop 1280×800 @2x, desktop 1440×900 @2x, light and dark).

---

## 9. Content

- **Menu** (`src/lib/seed/menu.ts`): 19 items, USD. Starters: Spicy Fried Plantain $5, Crispy Chicken Wings $8, Goat Pepper Soup $7, Loaded Fries $6, Garden Salad $5. Mains: Grilled Chicken with Jollof $14, Pepper Bean Stew $11, Palm Butter with Rice $15, Cassava Leaf with Rice $13, Grilled Snapper and Plantain $17, Bistro Beef Burger $12, Margherita Pizza $13, Pepper Chicken Pizza $15, Club Sandwich $10. Desserts: Kanya $4, Chocolate Cake $6. Drinks: Homemade Ginger Beer $3, Fresh Pineapple Juice $3, Club Beer $4. Allergen vocabulary: gluten, dairy, egg, peanut, fish, sesame. Tags: spicy, vegetarian, vegan, gluten-free.
- **Text templates** (`src/lib/loyalty/templates.ts`) with placeholders `{firstName} {restaurant} {code} {daysLeft} {birthdayMonth} {birthdayCode} {referralLink}`.
- **Voice:** neutral, friendly standard English; local dish names.

---

## 10. Testing

- **Unit (69, `tests/unit`):** codes, clock and expiry, scheduler and firing rules, text rendering, seed numbers, dashboard stats and labels, settings validation, scripted AI safety (only real dishes and prices, allergy note always present, off-topic refusal, answer bank valid).
- **End-to-end (`tests/e2e/mary.spec.ts`):** the whole pitch in one browser (phone + dashboard tabs), including the low-rating path, fast-forward, redeem, live dashboard update, and a referral from a second browser.
- **Screenshots:** `pnpm screenshots <phase>` with steps in `scripts/screens.ts` (steps whose names start with `_` are setup only).
- Pure logic lives in modules without database imports (`src/lib/demo/clock.ts`, `src/lib/loyalty/*` except `fire.ts`/`redeem.ts`, `src/lib/owner/stats.ts`, `src/lib/ai/scripted.ts`) so it can be unit tested.

---

## 11. Environment variables (`.env.example`)

| Variable                | Required   | Notes                                                                                   |
| ----------------------- | ---------- | --------------------------------------------------------------------------------------- |
| `DATABASE_URL`          | Yes        | Pooled Postgres URL (Neon sets it)                                                      |
| `DATABASE_URL_UNPOOLED` | Production | Direct URL for migrations (Neon sets it)                                                |
| `CRON_SECRET`           | Production | Bearer secret for `/api/cron/reset` (also salts IP hashes)                              |
| `NEXT_PUBLIC_SITE_URL`  | No         | Locally `http://localhost:3000`; on Vercel the app uses `VERCEL_PROJECT_PRODUCTION_URL` |
| `ANTHROPIC_API_KEY`     | No         | Unset → scripted answers. Anthropic key or AI Gateway key                               |
| `ANTHROPIC_BASE_URL`    | No         | `https://ai-gateway.vercel.sh` for the Gateway                                          |
| `ANTHROPIC_MODEL`       | No         | Default `claude-haiku-5-5`; Gateway `anthropic/claude-haiku-5-5`                        |

Never commit `.env` or any key; the GitHub repository is public.

---

## 12. Finishing deployment (Phase 4)

1. **Neon:** in the Vercel project `corex-loyalty-demo` (on a phone, the project menu is the ≡ button in the bottom bar) → Storage → Create Database → Neon → Free plan → region Frankfurt (eu-central-1) → connect to Production and Preview. Or install from vercel.com/marketplace/neon and "Connect Project". This adds `DATABASE_URL` and `DATABASE_URL_UNPOOLED`.
2. **Deploy:** merge the working branch into `main` and push (or redeploy). The `vercel-build` script runs migrations, seeds the empty database, and builds.
3. **Check:** the cron job appears under Settings → Cron Jobs; `/api/cron/reset` returns 401 without the secret.
4. **Smoke test** the live URL (expected `https://corex-loyalty-demo.vercel.app`): the full story, a real Claude answer (the owner's "Menu for the AI" page should say "Live Claude"; Vercel logs show `[ai-menu] Claude unavailable` if the Gateway call fails and scripted answers took over), presenter mode, QR cards. Take production screenshots: `pnpm screenshots 3 --base https://corex-loyalty-demo.vercel.app` (and phases 1 and 2), saved under `screenshots/`.
5. Note: Vercel's Hobby plan is for non-commercial use; move to Pro before pitching to real prospects.

Without the Vercel integration, any Postgres works: set `DATABASE_URL`, run `pnpm db:migrate && pnpm db:seed`, and deploy anywhere that runs Node (schedule the reset with any cron that sends the bearer header).

---

## 13. Remaining work (Phase 5: UX audit)

From the original brief, once the site is live and fully working:

- [ ] **3-minute test:** can a first-time viewer follow Mary's story from scan to return visit without help?
- [ ] **Clarity:** copy, labels, empty, loading and error states, feedback after every action.
- [ ] **Accessibility:** contrast in both themes, keyboard navigation, focus rings, labels, 44 px touch targets, screen reader names (axe-core is installed: `@axe-core/playwright`).
- [ ] **Responsiveness:** 360 px phones, tablets, presenter view on a 1280 px laptop.
- [ ] **Performance:** Lighthouse performance, accessibility, best practices ≥ 90 on the main customer pages (use the Chromium at `/opt/pw-browsers/chromium` or any Chrome).
- [ ] **Polish:** spacing rhythm, alignment, typography, transitions, theme toggle behaviour.
- [ ] Write `UX-AUDIT.md` ranked by impact, fix all high and medium items, redeploy, save final screenshots to `screenshots/final/`, write a closing report (live URL, what changed, limitations, next steps).

**Known limitations and ideas:**

- Roles are not real authentication (by design for the demo).
- One restaurant only; menu editing is read-only (out of scope).
- The nightly reset wipes in-progress demos at 03:00 UTC.
- Live updates use polling, not websockets (by decision).
- Free tiers: Neon compute hours (idle pause protects them) and the AI Gateway's $5 monthly credit.

---

## 14. File map

```
src/
  proxy.ts                 demo-session cookie + role guard
  app/                     routes (see section 5); layout.tsx has fonts + theme script
  actions/                 Server Actions: auth, guest (join/rate/feedback), clock, owner (settings), waiter
  components/ui/           buttons, fields, icons, theme toggle, auto refresh
  components/customer/     phone screens' parts (join form, chat, rating, thread, share link)
  components/owner/        dashboard parts (nav, clock bar, tables, tiles, settings form, rating bars)
  components/presenter/    presenter stage (phone frame, QR popover)
  components/waiter/       redeem panel
  lib/db/                  schema, client, queries (guest, owner, restaurant)
  lib/demo/                clock (pure), cookies (pure), session, guest context
  lib/loyalty/             codes, scheduler, templates, texts (pure); fire, redeem (database)
  lib/ai/                  engine, claude, scripted, answer-bank.json, rate-limit, types
  lib/owner/stats.ts       dashboard numbers and labels (pure)
  lib/seed/                menu, sample guests, PRNG, runSeed
  lib/validation.ts        zod schemas
  lib/qr.ts, site.ts, theme.ts
scripts/                   migrate, seed, screenshots + screens (per-phase steps)
db/migrations/             SQL migrations (drizzle-kit)
tests/unit, tests/e2e      Vitest, Playwright
screenshots/phase-N/       built screens per phase, light and dark
PLAN.md, DECISIONS.md, README.md, HANDOFF.md, AGENTS.md, vercel.json, .env.example
```

---

## 15. Working conventions

- Follow `PLAN.md` phases; keep its checklists current. Log each minor decision in one line in `DECISIONS.md`. Ask before decisions that cost money, can't be undone, change scope or contradict the spec or mock-ups.
- End each phase with: `pnpm format && pnpm lint && pnpm typecheck && pnpm test`, the e2e test, HD screenshots (light and dark) compared with the mock-ups, a commit with a clear message, and a short phase report.
- Small components, typed data access, no dead code, validated input, no secrets in the repository.
