# Decisions log

Minor build decisions, one line each. Bigger decisions agreed with Esther are in `PLAN.md`.

## Phase 0: Foundations

- Next.js 16.5 with Cache Components and Partial Prefetching on (the `create-next-app` defaults): static shells, per-visitor data streamed inside `<Suspense>`.
- pnpm as package manager; Prettier (no semicolons, single quotes, 100 columns) with the Tailwind class sorter.
- `pg` (node-postgres) driver everywhere, with `attachDatabasePool` on Vercel, so local and production share one driver.
- Theme lives on `<html data-theme>`, set by an inline head script from `localStorage` (`corex-theme`) before first paint; light is the server default.
- Theme toggle is a 44 px round icon button at the right of each header (the mock-ups don't show one); it makes the sign-in header row 8 px taller than the mock-up.
- A `storage` listener keeps the theme in sync across frames, so the presenter view's two iframes switch together.
- Focus ring uses `--accent-text` (dark teal in light mode) because the bright accent is under 3:1 on the light background.
- Added a `--bad` colour token (#B42318 light, #FDA29B dark) for error states such as an expired code; both pass 4.5:1.
- Icons are inline SVGs traced from the mock-ups, coloured with `currentColor` so they follow the theme (the mock-ups hard-code the light-mode teal).
- Menu has 19 items (5 starters, 9 mains, 2 desserts, 3 drinks) mixing Liberian dishes with burgers, pizza, wings and a club sandwich.
- Menu items have readable slug ids (`spicy-fried-plantain`) and a short `highlight` used on the AI menu cards ("Starter · pepper sauce · vegetarian").
- Allergen vocabulary: gluten, dairy, egg, peanut, fish, sesame. Dietary tags: spicy, vegetarian, vegan, gluten-free.
- Offer codes: 2 letters + dash + 4 characters from an alphabet without I, O, 0 and 1; the first letter is the guest's initial when possible; each code holds at least one digit and one letter.
- Birthday codes keep the guest's prefix and start with B (MJ-B7KR); referral slugs are `firstname-xxx`.
- Seed is deterministic (fixed PRNG seed) and relative to the moment it runs; the 5 most recent guests match the dashboard mock-up (Kebeh, Emmanuel, Musu, James, Fatu).
- Seed targets match the dashboard mock-up once Mary joins and rates 5 stars: 41 joined, 27 redeemed (66%), 16 came back (39%), average 4.6, 12 sent to Google.
- Seeded guests who reach their birthday month also get a "Free dessert" offer valid to the end of that month.
- A text that would land after its offer expires is not planned (matters only if the owner shortens the offer).
- Role and demo-session cookies are not signed: roles are a demo convenience and the session id is unguessable. This removed the planned `SESSION_SECRET`.
- The proxy (Next 16's name for middleware) gives every browser a `cl_demo` cookie and redirects owner and waiter pages to sign-in with `?next=`.
- The `?next=` redirect only accepts same-site paths the chosen role may open.
- The mock-up brief is kept in a git-ignored `.brief/` folder because the GitHub repo is public and the spec names a person.
- Migrations run in the Vercel build (`vercel-build` script), followed by a seed only when the database is empty.

## Phase 1: Customer flow

- Offers run to the end of their last calendar day (14 days from Dec 21 = usable through Jan 4, as in the mock-up), so a 14-day fast-forward still leaves the code valid for the waiter; days left count calendar days and show "Last day to use it" on day 14.
- "Live" screens re-fetch their server data every 3 s with `router.refresh()` (an `AutoRefresh` component) instead of separate JSON state routes: one rendering path, same polling cost. It pauses when the tab is hidden or after 10 minutes idle, with a "Live updates paused · Resume" chip.
- Texts fire lazily inside page renders and clock changes; rows are locked with `FOR UPDATE SKIP LOCKED` so two polls never send a text twice.
- Text bodies are rendered when they fire, from the session's current templates, and carry their due date as the sent date.
- A birthday text issues a "Free dessert" offer valid to the end of that month.
- The browser remembers which guest it shows in a `cl_guest` cookie; it must belong to the visitor's demo session.
- Joining again with the same phone number (digits compared) in the same demo session returns the existing guest and code.
- Join form validation: first name 1 to 40 letters; phone free-form with at least 4 digits; birthday month required. Errors show under each field and typed values are kept.
- Already-joined visitors who open a table link go straight to their reward card.
- The reward screen has a third, quiet link "Texts from Sinkor Bistro (n)" so the thread is reachable outside the story order.
- The rating is saved the moment a star is tapped (the owner sees it live); a new tap updates the same rating; "Post a Google review" marks it sent to Google, private feedback stores the note.
- The texts screen shows the welcome text too (the mock-up starts at day 10), and an inline "Fast-forward 14 days" card while texts are still scheduled, so a solo visitor can see texts arrive without the owner dashboard.
- "Mary returns" signs the browser in as Waiter and opens the redeem screen with the code filled in.
- Button copy uses "redeem the code" instead of "redeem her code", since guests can type any name.
- The AI chat starts with a greeting and four suggested questions; the course chips ask "What starters do you have?" etc. and are 44 px tall (the mock-up's are 34 px) to meet the touch-target rule.
- AI answers appear after a typing indicator and are revealed word by word (instantly with reduced motion), whichever engine wrote them; a hidden live region announces each full answer.
- Only `**bold**` formatting is rendered from AI answers (as React text, never HTML); Claude output that bolds anything other than a real dish name is unbolded.
- Claude call: model from `ANTHROPIC_MODEL` (default `claude-haiku-5-5`), structured output `{text, itemIds}` via `messages.parse` + zod, effort `low`, no retries, 8 s timeout; unknown item ids are dropped. Any failure falls back to the scripted engine and logs only the error kind.
- The menu system prompt block is marked for prompt caching; guest details go in a second, uncached block.
- Scripted engine order: answer bank (8 entries for the likely pitch questions and off-menu topics), greeting, allergy questions (always ending with the server reminder), free appetizer, named dishes, filters, house picks, then a polite "I can only help with the menu".
- In allergy questions, the allergen word ("fish allergy") is not treated as a dish name.
- Drinks only appear in filtered lists when drinks are asked for (otherwise "vegan" would list every drink).
- "House picks" for recommendations are a fixed list (plantain, jollof, palm butter, kanya); the engine never claims a dish is "popular".
- AI rate limit: 20 questions per demo session per hour in real time, counted atomically in Postgres; 300-character questions; last 6 turns sent as history.
- Starter cards show a FREE badge while the guest's welcome code is unused (screen readers hear the usual price too).
- Code review fixes: chat history is trimmed to the last 6 turns (client and server) instead of rejected; joins lock the demo session row so a double-tapped submit can't create two guests; "Post a Google review" requires a 4 to 5 star rating to exist.

## Phase 2: Owner and waiter

- The owner sees the 40 shared sample guests plus the visitor's own guests; the visitor's guests get a NEW badge and the Overview's "Texts for …" panel follows the most recent one.
- "Offers redeemed" counts redeemed welcome offers over welcome offers sent; "Came back" counts guests with 2+ visits; the average uses each guest's latest rating; "+N today" uses the demo clock's calendar day.
- The demo clock bar appears on every owner page, not only the Overview, so the presenter can move time from any screen.
- Reset needs a second tap ("Confirm reset", 4 s) and removes the visitor's guests (with their offers, texts and ratings), sets the clock back to today and forgets the phone's guest; template edits are kept.
- Offer and text edits are stored per demo session; the offer change applies to new guests, text wording applies when a text is sent. Placeholders are checked against the known list; "Restore the original wording" clears the edits.
- The bring-a-friend template stays hidden in the editor until referrals are built.
- Signing in never downgrades the role: an owner who taps "Mary returns" or "Customer" stays owner (owners may open the waiter screen). Found while testing: the downgrade froze a dashboard open in the same browser.
- Waiter results: Valid, Redeemed (with the date), Expired, Not found, wrong format, and "Sample guest" (sample codes are read-only so visitors can't change shared data). Other visitors' codes read as Not found.
- Redeeming locks the offer row, adds a visit, and cancels the welcome offer's pending reminder and last-chance texts; birthday codes can be redeemed too.
- Owner nav: a 240 px side menu from 1024 px wide, a horizontal row of links below that (tablet and presenter iframe). The nav's active state reads the URL inside a Suspense boundary (Next 16 requirement for dynamic routes).
- Star distribution bars use a chart colour (#0E8C7E light, #20B2A0 dark) that passed the dataviz palette validator on both surfaces; the brand teals failed its chroma and lightness checks. Each bar shows its count, so colour carries nothing alone.
- Live updates also pause in background tabs by design; on screen and in presenter mode both views stay live.
- Pure dashboard maths lives in `src/lib/owner/stats.ts` (no database import), so it is unit-tested and safe to share.

## Phase 3: Presenter and polish

- Presenter mode is two same-origin iframes (phone scaled to fit the height, dashboard filling the rest), so both views share the browser's demo session; "Restart pitch" runs the demo reset and reloads both frames.
- Pages inside the presenter frames get a `data-embedded` flag (set before paint); the owner menu hides there to give the dashboard the full height. "Exit" opens the normal dashboard.
- The pitch script strip names the 5 steps (Join, Ask, Rate, Time, Return) so a first-time presenter can follow the story.
- "Try it on your own phone" is a QR code to `/join/<session id>`, which moves that phone into the presenter's demo as a new guest. The session id is unguessable, so sharing it only exposes that one demo.
- The start page has a "Pitching on a laptop? Open presenter mode" link that signs in as Owner and opens the presenter view.
- Stat tiles go to 4 across from 768 px (they fit in the presenter's dashboard frame at 1280 px).
- QR cards are always black on white (also in dark mode) so phone cameras and printers read them; 2 × 4 cards per A4 sheet with dashed cut lines.
- The cron reset route compares the bearer token in constant time and returns 401 without it (or when `CRON_SECRET` isn't set). Schedule: `0 3 * * *` (03:00 UTC).
- Security headers on every page: `X-Frame-Options: SAMEORIGIN` and `frame-ancestors 'self'` (only the presenter view can frame the app), `nosniff`, a strict referrer policy and a minimal permissions policy; the `X-Powered-By` header is off.
- Custom 404 ("We can't find that page", mentions the nightly reset), a root error screen with "Try again", and a self-contained global error page.
- Referrals (stretch goal, built): new guests get a bring-a-friend text on day 5 with their link `/r/<name-xxx>`. The link moves the friend's browser into the referrer's demo, shows "MARY INVITED YOU", and on joining gives the referrer a "Free drink" code valid 30 days. Sample guests' links work but earn nothing (shared data stays read-only). A referrer who opens their own link lands on their share page.
- The reward card lists extra live rewards (birthday dessert, free drinks) under the welcome offer, and its quiet links became "Texts (n)" and "Bring a friend".
- The share page uses the phone's native share sheet where available, otherwise copies the link.
- The end-to-end test walks the whole pitch, including the referral from a second browser, in about 13 seconds.
- The presenter's phone bezel is a fixed dark grey in both themes so it always reads as a device.

## Phase 4: Deploy

- Security review (done by hand: the security-review skill needs a diff against `origin/HEAD`, and `main` already equals the working branch). Two fixes before going public:
  - Referral codes now have 8 random characters (`mary-7k2m9qxp`, ~10^12 options), because a referral link moves the browser into the referrer's demo; 3 characters could be brute-forced.
  - AI questions are also limited per network address (60 an hour) in a new `rate_limit` table, keyed by a salted SHA-256 of the IP (raw addresses are never stored), so scripts that drop cookies can't drain the AI credit. The per-session limit (20 an hour) moved to the same table and the old `demo_session` counter columns were dropped.
- Owner and waiter Server Actions don't check the role cookie: by design, every action only touches the caller's own demo session, so a direct call can't affect other visitors.
- The migrate script prints the underlying database error (it shows up in Vercel build logs).
- Vercel project `corex-loyalty-demo`, linked to the GitHub repo; production branch `main` (each push to `main` deploys). Preview builds for the `claude/*` working branches are turned off in `vercel.json`.
- Vercel Authentication now protects preview deployments only (the new-project default protected every `*.vercel.app` URL, which would have hidden the public demo).
- Node 24 LTS; functions run in Frankfurt (`fra1`), the closest region to Monrovia offered; Neon should be created in Frankfurt (eu-central-1) to sit next to them.
- `CRON_SECRET` is a random 43-character value stored as a sensitive variable (production and preview); it is not kept anywhere else.
- `NEXT_PUBLIC_SITE_URL` is not set: on Vercel the app uses `VERCEL_PROJECT_PRODUCTION_URL`, so QR codes and links always point at the production address.
- Live AI through Vercel AI Gateway: `ANTHROPIC_API_KEY` = a Gateway key valid 1 year with a $5 monthly budget (alerts at 75% and 100%), `ANTHROPIC_BASE_URL=https://ai-gateway.vercel.sh`, `ANTHROPIC_MODEL=anthropic/claude-haiku-5-5` (supports structured output on the Gateway). When the budget or free credit runs out, the scripted engine answers.
