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
- Seed targets: 40 guests, 26 welcome offers redeemed, 16 came back, average rating about 4.6, 11 sent to Google (12 once Mary rates 5 stars).
- Seeded guests who reach their birthday month also get a "Free dessert" offer valid to the end of that month.
- A text that would land after its offer expires is not planned (matters only if the owner shortens the offer).
- Role and demo-session cookies are not signed: roles are a demo convenience and the session id is unguessable. This removed the planned `SESSION_SECRET`.
- The proxy (Next 16's name for middleware) gives every browser a `cl_demo` cookie and redirects owner and waiter pages to sign-in with `?next=`.
- The `?next=` redirect only accepts same-site paths the chosen role may open.
- The mock-up brief is kept in a git-ignored `.brief/` folder because the GitHub repo is public and the spec names a person.
- Migrations run in the Vercel build (`vercel-build` script), followed by a seed only when the database is empty.
