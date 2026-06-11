# Stara Finance — Build Handoff

> Read this first. It's the single source of truth for continuing the build in a new session.
> This project also has auto-memory at `~/.claude/projects/-Users-bartbouchelion-Desktop-starafinanceapp/memory/`
> (`MEMORY.md` → `starafinance-build.md`, `github-identity.md`) which loads automatically — this file is the detailed version.

---

## 0. ⭐ LATEST STATE — read this first (updated 2026-06-07)

### 🚀 DEPLOY SESSION UPDATE (2026-06-07, later) — APP IS LIVE
- **DEPLOYED & live on Vercel:** **https://starafinance.vercel.app** — verified (landing 200, auth-gating 307→/auth, `/api/*` up, no protection wall). Project `top5007s-projects/starafinance` (Hobby). Deployed via Vercel CLI (`~/.npm-global/bin/vercel` v54.9.1) with a personal token; **every CLI cmd needs `--scope top5007s-projects`**.
- **All 11 secrets** pushed to Vercel **Production** env. `NEXT_PUBLIC_SITE_URL` is intentionally **unset** — checkout/portal fall back to the request origin, cron falls back to `https://starafinance.com`. Set it to `https://starafinance.com` only after the domain is connected.
- **Reset emails DONE + VERIFIED:** Supabase Auth custom SMTP → Resend (`smtp.resend.com:465`, user `resend`, sender `support@starafinance.com`) + recovery template renders the `{{ .Token }}` code. Set via Supabase **Management API** (needs a PAT; one was used + should be revoked). A real reset-code email was delivered to the gmail. ✅
- **Stripe is LIVE in production** 💳 — live secret key + live recurring prices (**$8/mo** `price_1TfuI92NT4qeUjeWsMJlIqCA`, **$72/yr** `price_1TfuI92NT4qeUjeWfvc5aXZp`, product `prod_UfElOtUmQOvpr4`) + live webhook (`https://starafinance.com/api/webhooks`, 3 events), all in **Vercel production** and verified (account `charges_enabled=True`; a real `cs_live_…` subscription session creates fine; webhook route 400s an unsigned POST). **`.env.local` deliberately still holds TEST keys for local dev — do NOT replace them.** Live keys live only in Vercel (encrypted). The old test-mode webhook was deleted.
- **Billing model = 7-day free trial → paywall** (2026-06-08): new signups get full access for **7 days with NO card** (`subscription_status='trialing'`). After 7 days the **middleware paywall** redirects them to `/pricing` until they subscribe. Enforced by `lib/trial.ts` `hasAccess()`/`trialDaysLeft()`, computed from **`profiles.created_at + PRICING.trialDays`** (single source of truth in code — the `trial_ends_at` column is now unused; no DB migration needed). Sidebar + Settings show real days-left dynamically. **Checkout no longer opens a Stripe trial** — subscribing bills immediately (the free period IS the app-level trial; card collected only at subscribe). To change the trial length, edit `PRICING.trialDays` in `lib/constants.ts` (it flows everywhere).
- **Custom domain LIVE:** **https://starafinance.com** (apex `A`→`76.76.21.21`) + `www`→apex **308** redirect, SSL auto-issued. Registrar = **Namecheap** (BasicDNS; left the Resend DKIM/SPF/DMARC TXT records intact). Verified: landing 200, `/dashboard`→307 `/auth`. `NEXT_PUBLIC_SITE_URL` still unset — not needed (apex request-origin is used automatically); pin it to `https://starafinance.com` only if desired (needs a redeploy).
- **GitHub push-to-deploy CONNECTED & WORKING** ✅ — repo `top5007/starafinance` linked, `productionBranch=main`; `git push origin main` auto-builds + promotes to production (verified live). Preferred deploy path.
- **⚠️ CRITICAL — git committer must be GitHub-associated:** commits MUST use an email linked to the `top5007` GitHub account, or Vercel **BLOCKS** the deploy (`readyState: BLOCKED` — *"GitHub could not associate the committer"*; build shows `. [0ms]`, looks like a stuck/UNKNOWN deploy). This repo's git identity is pinned (repo-local) to **`277581615+top5007@users.noreply.github.com`** — do NOT let it fall back to the global `barbouch@iu.edu`, which silently blocked every git deploy this session. Verify: `git config user.email`.
- **⚠️ CLI deploy notes:** `vercel --prod` (upload-based) reliably fails here (`Error: Deployment not found`). For env-only changes (e.g. Stripe key rotation) use `vercel redeploy <prod-deployment-url> --no-wait --scope top5007s-projects` (reuses the build, applies current env, promotes). Every CLI cmd needs `--scope top5007s-projects`.
- **Brand mark = green chevron** (2026-06-08, replaced the star) — `public/logo.png` (navbar/sidebar logo) + favicon set (`app/favicon.ico`/`icon.png`/`apple-icon.png`) + link-preview cards (`app/opengraph-image.png` + `twitter-image.png` = chevron + "starafinance" wordmark on black), all generated from the chevron via Pillow. Layout metadata now sets `metadataBase` + `openGraph`/`twitter`. Deleted the unused `public/starafinance.png`.
- **Still TODO (optional):** revoke tokens pasted this session — Supabase PAT `stara-smtp-setup`, Vercel tokens `stara-deploy`/`stara-git`/`stara-fix`. (Stripe live key already rotated; the new key is in Vercel only.)


**The whole app is built and the backend services are wired + verified. What's left is the Resend/Supabase SMTP config and the Vercel deploy.** Everything below is committed + pushed to `main` (`git@github.com:top5007/starafinance.git`). NOTE: §2–§5 and §11 below are older and partly out of date — trust THIS section where they differ.

### Built & verified (in-browser)
- **Full app**: landing (8 feature cards w/ emojis, "Eight tools", updated Hero copy), auth (sign in/up + **forgot-password OTP** flow + show/hide password eye), 3-step onboarding, dashboard, chat (live Claude), spending, debt, goals, settings.
- **Stripe** subscriptions — `/api/checkout`, `/api/portal`, `/api/webhooks` (gated; `lib/stripe.ts`, `lib/supabase/admin.ts`). **Test-mode** keys + Price IDs in `.env.local`; webhook flips `profiles` to active/trialing; full CLI loop verified. Stripe CLI at `~/.local/bin/stripe`.
- **Goals**: add-money + green progress bar + "🎉 you did it!" celebration + delete.
- **Debt**: goals-style "Add payment" + payoff progress bar + "Paid off!" badge. The `debts.starting_balance` column + trigger migration is **DONE** (already run in Supabase; idempotent block also in `supabase/schema.sql`).
- **Spending**: per-purchase **date picker** (sets `logged_at`) + per-row dates + delete; feeds the dashboard chart.
- **Dashboard**: 6-month spending bar chart with $ labels atop bars + "spent $X more/less than last month"; **SpendRing** spent-vs-income gauge (green/yellow/red, light→dark); "Left over" card green / yellow(=$0) / red(negative).
- **Stocks** (`/stocks`): live gainers via Yahoo public API (no key, daily cache; `lib/stocks.ts`).
- **Net worth** (`/net-worth`) + **Credit score** (`/credit-score`) percentile checkers — real data (Fed SCF 2022 by age; national FICO distribution) in `lib/percentiles.ts`; circular `PercentileRing` (≥75 green / ≥25 yellow / <25 red) + always-encouraging messages.
- **Resend weekly digest** — `app/api/cron/weekly-digest/route.ts` (gated) + `vercel.json` cron (Mondays 13:00 UTC). **Resend key set + `starafinance.com` verified**; a test email delivered to support@.
- **Motion**: `PageTransition` (route-change fade) + `Reveal` (scroll fade). **Logo** = green chevron at `public/logo.png` (see §0 brand-mark note; replaced the star). **Money font**: `.num` now renders in Sora (display), not mono.

### Env (`.env.local`) — ALL set locally
Supabase URL/anon/service ✅ · `ANTHROPIC_API_KEY` ✅ · Stripe **test** secret/publishable + `STRIPE_PRICE_MONTHLY` (`price_1TeRZ62NT4qeUjeWqe9hQ3ZU`, $8) + `STRIPE_PRICE_YEARLY` (`price_1TeRa82NT4qeUjeW3VFwQC5p`, $72) + `STRIPE_WEBHOOK_SECRET` (CLI secret) ✅ · `RESEND_API_KEY` ✅ (domain verified) · `CRON_SECRET` ✅.

### Misc
- Test login: **`demo-20249@stara.test` / `StaraDemo_4270`** (a real account `bartbouchelion@gmail.com` also exists).
- Scheduled remote routine `trig_0175ARvybqGCez3KaepZcpoe` auto-refreshes net-worth data when the **2025 SCF** publishes (~Nov 2026); GitHub is connected to claude.ai for it.

### ✅ REMAINING WORK (in order)
**1. Finish Resend email (Supabase dashboard):**
- (Optional) test a digest: `curl -H "Authorization: Bearer $CRON_SECRET" localhost:3000/api/cron/weekly-digest` (emails active users, incl. the real gmail).
- **Password-reset codes from support@**: Supabase → Auth → **SMTP Settings** → custom SMTP: host `smtp.resend.com`, port `465`, user `resend`, password = a Resend API key, sender `support@starafinance.com`.
- Supabase → Auth → **Email Templates → "Reset Password"** → include the code: `Your Stara reset code is {{ .Token }}`.

**2. Vercel deploy:**
- Import repo `top5007/starafinance` in Vercel; add **every** `.env.local` var to Vercel env; set `NEXT_PUBLIC_SITE_URL` to the prod URL.
- Deploy → Stripe Dashboard → **Webhooks** → add endpoint `https://<deployed>/api/webhooks` for `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted` → copy signing secret → set `STRIPE_WEBHOOK_SECRET` in Vercel → redeploy.
- Connect domain `starafinance.com` (Vercel → Domains + registrar DNS); set `NEXT_PUBLIC_SITE_URL=https://starafinance.com`.
- **Real payments**: Stripe is in **test mode** now. For live charges, create **live** recurring prices ($8/mo, $72/yr) and put live `sk_`/`pk_` keys + live Price IDs + live webhook secret in Vercel. (OK to deploy in test mode first, then swap.)

**To continue in a new chat:** say *"Read HANDOFF.md and continue — start with [Resend SMTP / Vercel deploy]."*

---

## 1. What it is
**Stara Finance** — an AI personal-finance coaching web app. Users get a conversational AI advisor that helps them
budget, set savings goals, understand spending, plan debt payoff, and get a weekly digest. Educational only, **not**
licensed financial advice (disclaimer shown on AI output + footer).

## 2. Stack & key decisions
- **Next.js 14** (App Router, TypeScript) · **Tailwind 3.4** · **Supabase** (`@supabase/ssr` auth + Postgres) ·
  **Anthropic Claude** (streamed chat) · **Stripe** (wired/gated — needs keys + Price IDs) · **Resend** (contact wired/gated, digest TODO) · deploy target **Vercel**.
- **Design = green + "technical" fonts** (these OVERRIDE the original written spec which said blue/modern):
  - Accent **green `#22c55e`** (gradient utilities `bg-grad-accent` / `bg-grad-accent-hover`; text gradient via `.text-gradient`).
  - Fonts via `next/font`: **Sora** (display/headings), **IBM Plex Sans** (body), **IBM Plex Mono** (money figures, `.num`).
  - Tokens in `tailwind.config.ts`; ambient bg/grain/animations in `app/globals.css`; all copy + AI prompt/model in `lib/constants.ts`.
- **Logo** = a two-white-triangle mark (▽ upper-left, △ lower-right on black) at `public/logo.png` (1000² RGB).
  Rendered by `components/Logo.tsx` (`LogoMark` = plain `<img>` filling a black rounded box with `object-cover`).
  The old "S" source `public/starafinance.png` (2.3 MB) is **unused and safe to delete**.
- **AI model** = `claude-sonnet-4-6` (the spec's pinned `claude-sonnet-4-20250514` is deprecated; Sonnet fits a fast concise coach). Set in `lib/constants.ts` → `AI_MODEL`.

## 3. STATUS — what works right now
**The entire in-app experience is built and wired to real per-user data. AI is live.** Verified end-to-end.

| Area | Status |
|---|---|
| Landing `/`, `/pricing`, `/contact`, legal/company stubs (`/privacy` `/terms` `/security` `/about` `/blog`) | ✅ built |
| `/auth` (sign up / sign in / sign out) | ✅ wired to Supabase Auth |
| `/onboarding` (3-step) | ✅ saves income→profiles, expenses→budgets, goal→goals |
| `/dashboard` `/goals` `/settings` | ✅ server components reading the user's real rows |
| `/goals` add, `/debt` add+remove | ✅ client writes + `router.refresh()` |
| `/debt` avalanche/snowball | ✅ orders the user's real debts |
| `/chat` (AI coach) | ✅ **LIVE** — streams Claude, persists to `chat_messages`, last-10 history |
| `/spending` analyzer | ✅ **LIVE** — parses pasted purchases → `transactions`, then AI report via `/api/analyze-spending` |
| Middleware auth + paywall gating | ✅ active — protects app routes, redirects to `/auth`, paywall→`/pricing` |
| `/api/contact` (Resend) | ⚙️ built + **gated** (works once `RESEND_API_KEY` + verified domain) |
| Stripe (checkout, portal, webhooks, paywall) | ⚙️ built + **gated** (works once Stripe keys + Price IDs set) |

**Not built yet:** Resend weekly-digest cron, Vercel deploy. (Stripe is built but needs the user's keys + Price IDs to go live — see §11A.) See §11.

## 4. Environment (`.env.local`, gitignored — do NOT commit real keys)
Template is `.env.local.example`. Current state:
- ✅ `NEXT_PUBLIC_SITE_URL=http://localhost:3000`
- ✅ `NEXT_PUBLIC_SUPABASE_URL=https://ryifhrqausxlbvrepdqi.supabase.co`
- ✅ `NEXT_PUBLIC_SUPABASE_ANON_KEY` = a `sb_publishable_...` key (Supabase's NEW key format — works with supabase-js 2.107)
- ✅ `SUPABASE_SERVICE_ROLE_KEY` = a `sb_secret_...` key (works incl. the admin API)
- ✅ `ANTHROPIC_API_KEY` = set, **funded** ($5 credits), verified working
- ✅ `STRIPE_SECRET_KEY` + `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` = **test-mode** keys, set & verified working. `STRIPE_PRICE_MONTHLY` ($8/mo) + `STRIPE_PRICE_YEARLY` ($72/yr) = set & validated against the Stripe API.
- ✅ `STRIPE_WEBHOOK_SECRET` = the **Stripe CLI** signing secret (from `stripe listen`; stable for this account, fine for local dev). For prod, replace with the registered dashboard endpoint's secret in Vercel env.
- ⬜ `RESEND_API_KEY`, `CRON_SECRET` — empty (TODO)
> After editing `.env.local` you MUST restart the dev server (Next reads env at startup). To edit it for the user: `open -e <path>/.env.local`.

## 5. File map
```
app/
  layout.tsx, globals.css, page.tsx (landing)
  auth/page.tsx                       → components/auth/AuthForm.tsx
  onboarding/page.tsx                 (own focused layout, NOT in (app) group)
  pricing/page.tsx, contact/page.tsx, privacy|terms|security|about|blog/page.tsx
  (app)/layout.tsx                    (sidebar shell; route group → URLs have no "(app)")
  (app)/dashboard|goals|spending|debt|settings/page.tsx   (server components, read DB)
  (app)/chat/page.tsx                 → components/app/ChatClient.tsx
  api/chat/route.ts                   (streaming Claude)
  api/analyze-spending/route.ts       (non-streaming Claude spending report)
  api/contact/route.ts                (Resend, gated)
components/
  Logo.tsx, Navbar.tsx, Footer.tsx, Disclaimer.tsx (AiDisclaimer), SiteShell.tsx, SimplePage.tsx
  ui/{Button,Card,ProgressBar}.tsx
  landing/{Hero,ChatPreview,Features,Pricing}.tsx
  auth/AuthForm.tsx
  contact/ContactForm.tsx
  app/{Sidebar,MobileNav,PageTitle,SignOutButton,AddGoal,DebtPlanner,ChatClient,SpendingClient}.tsx
  app/nav.ts (APP_NAV with lucide icons)
lib/
  constants.ts (BRAND, FEATURES, PRICING, FOOTER_LINKS, disclaimers, AI_MODEL, AI_SYSTEM_PROMPT)
  format.ts (money())
  supabase/{client,server,middleware}.ts
middleware.ts (auth + paywall; env-guarded — no-ops if Supabase env missing)
supabase/schema.sql (run already in the live project)
public/logo.png (the triangle mark) · public/starafinance.png (old S, deletable)
.env.local (gitignored) · .env.local.example
.claude/launch.json (preview "dev" server config)
```

## 6. Architecture patterns — FOLLOW THESE
- **Reads = server components** using `createClient()` from `@/lib/supabase/server` (RLS-scoped to the user). Always `const { data:{ user } } = await supabase.auth.getUser(); if (!user) redirect("/auth");` then query `.eq("user_id", user.id)`.
- **Writes = client components** using `createClient()` from `@/lib/supabase/client` (browser), then `router.refresh()` to re-fetch the server data. Set `user_id: user.id` so RLS `with check` passes.
- **AI routes** = `runtime = "nodejs"`, gate on `process.env.ANTHROPIC_API_KEY` (503 if missing), use `AI_MODEL` + `AI_SYSTEM_PROMPT`, system block with `cache_control:{type:"ephemeral"}`. Chat streams (ReadableStream of text deltas); spending is non-streaming `messages.create`.
- **No generated Supabase DB types** — query rows are `any`; cast/annotate as needed (`(rows ?? []) as any` at the page→client boundary is fine, with an eslint-disable comment).
- **Styling**: reuse tokens — `bg-bg`, `bg-surface`, `border-border`, `text-muted`, `text-accent`, `bg-grad-accent`, `rounded-card`, `font-display/sans/num`, `max-w-wrap`, `animate-up/blink`, `.text-gradient`, `.num`.

## 7. Supabase (live project `ryifhrqausxlbvrepdqi`, region us-west-2)
- Schema already run (`supabase/schema.sql`): tables `profiles, budgets, goals, chat_messages, transactions, debts, weekly_digests`, all with **RLS** (user can only touch own rows) and a **signup trigger** that auto-creates a `profiles` row with `subscription_status='trialing'` + an **8-day** `trial_ends_at`.
- New API keys format (`sb_publishable_` / `sb_secret_`) — both work.
- To create a confirmed test user (no email sent) for smoke tests:
  `POST {SUPABASE_URL}/auth/v1/admin/users` with `{email, password, email_confirm:true}` + service-role key in `apikey` + `Authorization: Bearer`. Delete with `DELETE .../admin/users/{id}`.

## 8. AI integration
- `lib/constants.ts`: `AI_MODEL="claude-sonnet-4-6"`, `AI_SYSTEM_PROMPT` (Stara coach persona, <150 words, end with one action).
- `app/api/chat/route.ts`: streams; loads last 10 `chat_messages`, persists user msg + assistant reply.
- `app/api/analyze-spending/route.ts`: loads recent `transactions`, returns `{ report }`.
- When writing more Claude code, the **`/claude-api` skill** is the authority (model IDs, streaming, prompt caching). Don't guess SDK shapes.

## 9. Run & verify
- Dev server is managed by the **Claude Preview** tool: `preview_start` with name `"dev"` (config in `.claude/launch.json`, port 3000). **It recycles between turns and on env changes** — just `preview_start "dev"` again; the `serverId` changes each time.
- Verify routes with `curl` (unauth: app pages 307→/auth, API routes 401). Typecheck with `npx tsc --noEmit`.
- For an authed UI test: create a confirmed test user (§7), in the preview browser `eval` to set `input[name=email/password]` + `form.requestSubmit()`, navigate, screenshot, then delete the test user.

## 10. Gotchas / lessons
- **Dev-server stale compile**: after adding several files fast, the incremental compiler sometimes throws a FALSE `"importing next/headers ... not supported in pages/ directory"` and **500s every route**. It's not a real boundary bug — `preview_start` restart clears it. Confirm no real violation: `for f in $(grep -rl '"use client"' components app); do grep -q lib/supabase/server "$f" && echo VIOLATION $f; done`.
- **Preview screenshots**: if you get a thin sliver or blank, the viewport/scroll is off — `preview_resize` to 1280×900 and `eval` `window.scrollTo(0,0)` (disable smooth-scroll first; `html{scroll-behavior:smooth}` makes scrollY read-backs lag).
- **GitHub** = user `top5007` (NOT "bartbouchelion"); repo `git@github.com:top5007/starafinance.git`; SSH key `~/.ssh/id_ed25519` (no passphrase). Lots of work is **uncommitted** — commit + push before deploy.
- **Node `process.argv[1]` is the script path**, `[2]` is the first real arg (this bit us generating the logo).
- **macOS `base64 -D`** to decode; validate PNGs with a full re-encode (`sips -s format png ... --out`), not just header dims (a corrupt IDAT passes the header check).

---

## 11. WHAT TO DO NEXT — backend phase (in order)

### A) Stripe — subscriptions + paywall  ✅ BUILT (gated) — ⚠️ needs user keys to go live
**Status:** Built, gated, and **verified live with the user's test-mode keys** — both Price IDs validated ($8/mo, $72/yr); an authenticated `/api/checkout` creates real `cs_test_` Checkout sessions for both plans; a signed `customer.subscription.updated` event flips `profiles` from trialing→active (status/plan/customer all written via the service-role client). Test keys + Price IDs + the CLI webhook secret are all in `.env.local`. **Stripe CLI installed** at `~/.local/bin/stripe` (v1.42, via GitHub release tarball — no brew/login; uses `--api-key`), and the **live webhook loop is verified**: `~/.local/bin/stripe listen --api-key $STRIPE_SECRET_KEY --forward-to localhost:3000/api/webhooks` forwards real events (signature-verified → 200) and a genuine `customer.subscription.updated` flipped a test profile trialing→active end-to-end. For prod, register the dashboard webhook and use its secret in Vercel. New files: `lib/stripe.ts` (`getStripe()`, nullable), `lib/supabase/admin.ts` (`createAdminClient()`, service-role, no cookies), `app/api/{checkout,portal,webhooks}/route.ts`, `components/app/ManageBilling.tsx`. Wired: `components/landing/Pricing.tsx` CTA + Settings "Manage billing".
**User still provides:** create two **recurring** prices in the Stripe dashboard — **$8/month** and **$72/year** — and share the two **Price IDs** (safe to paste). Add `STRIPE_SECRET_KEY` + `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` to `.env.local`; put the Price IDs in `STRIPE_PRICE_MONTHLY` / `STRIPE_PRICE_YEARLY`. Then register the webhook (step 5) to get `STRIPE_WEBHOOK_SECRET`.
**What was built (all gated on env presence, like the other services):**
1. `lib/stripe.ts` — `new Stripe(process.env.STRIPE_SECRET_KEY!)`.
2. `app/api/checkout/route.ts` (POST) — auth user; read chosen plan (monthly/yearly); create a Checkout Session: `mode:"subscription"`, line item = the price, `subscription_data:{ trial_period_days: 8 }`, collect payment method up front, `success_url`=`${SITE_URL}/dashboard`, `cancel_url`=`${SITE_URL}/pricing`, set `customer_email` (or reuse `profiles.stripe_customer_id`), `metadata:{ user_id }`. Return `{ url }`.
3. Wire **"Get Stara Pro"** (`components/landing/Pricing.tsx`) and **Start free** CTAs → POST `/api/checkout` (pass the toggle's plan) → `window.location = url`.
4. `app/api/portal/route.ts` (POST) — create a Billing Portal session for the user's `stripe_customer_id`; wire Settings → **"Manage billing"** (currently a disabled placeholder).
5. `app/api/webhooks/route.ts` (POST) — **read the raw body** (`await req.text()`) and verify with `stripe.webhooks.constructEvent(body, sig, STRIPE_WEBHOOK_SECRET)`. Handle:
   - `checkout.session.completed` → set `profiles.subscription_status` to `active` (or `trialing` if in trial), `subscription_plan`, `stripe_customer_id`.
   - `customer.subscription.updated` → re-sync `subscription_status` (trialing/active, else inactive) + `subscription_plan` (keeps the trial→active transition accurate).
   - `customer.subscription.deleted` → set `subscription_status='inactive'`.
   (user matched via `metadata.user_id`, falling back to `stripe_customer_id`; checkout sets that metadata on both the session and the subscription.)
   Use a **service-role** Supabase admin client (create `lib/supabase/admin.ts` with the `SUPABASE_SERVICE_ROLE_KEY`, no cookies) to bypass RLS. Match the user via `metadata.user_id` or `stripe_customer_id`.
6. The **middleware paywall already enforces** `subscription_status ∈ {active,trialing}` for app routes → once webhooks set status, gating just works.
> The webhook signing secret (`STRIPE_WEBHOOK_SECRET`) is generated when you register the endpoint — local testing via Stripe CLI `stripe listen --forward-to localhost:3000/api/webhooks`, production via Stripe Dashboard → Webhooks pointing at the deployed `/api/webhooks` (events: `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`).

### B) Resend — email  ⚠️ needs user
- `/api/contact` is built + gated. **User:** add `RESEND_API_KEY`, and **verify `starafinance.com`** in Resend (add the DNS records). The `from` is `noreply@starafinance.com`; replies go to the visitor; mail lands in the existing `support@starafinance.com` inbox.
- **Weekly digest (build):** `app/api/cron/weekly-digest/route.ts` — protect with `CRON_SECRET` (check `Authorization: Bearer ${CRON_SECRET}`); for each user, summarize their budget/goals/spending via Claude, send via Resend, insert into `weekly_digests`. Add `vercel.json` with a cron (`"schedule":"0 13 * * 1"` = Mondays). Set `CRON_SECRET` in env + Vercel.

### C) Deploy to Vercel  ⚠️ needs user
1. **Commit + push** all work to `git@github.com:top5007/starafinance.git` (main). (Lots is uncommitted.)
2. Import the GitHub repo in Vercel; add **every** `.env.local` var as a Vercel environment variable.
3. Deploy. Then register the **Stripe webhook** at the Vercel URL → copy signing secret into `STRIPE_WEBHOOK_SECRET` (Vercel env) → redeploy.
4. Connect the **domain** `starafinance.com` (Vercel → Domains) + update registrar DNS. Update `NEXT_PUBLIC_SITE_URL` to the real domain.

---

## 12. Immediate next action
**See §0 at the top — it's the authoritative current state.** In short: the app + all services are built, gated, and committed. Remaining: (1) Resend/Supabase **SMTP** config for password-reset emails, then (2) **Vercel deploy**. Stripe is in TEST mode — swap to live keys/prices/webhook for real payments at deploy.
Optional cleanup: delete the unused `public/starafinance.png`.
