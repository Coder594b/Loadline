# Loadline

Spot overload early and protect focus time on Google Calendar.

People do a 20-second daily check-in (mood, energy, workload, sleep). Loadline turns that into a load score and books focus blocks and breaks around their meetings. Skipping a block is always allowed, but the app shows what it costs, and after 5 skips in two weeks it offers a pre-written note to the person's manager that they choose to send. Managers only see anonymous weekly team trends, for weeks where at least 5 people checked in.

**Stack:** Next.js 16 (App Router) on Vercel, Supabase (Google sign-in + Postgres with row level security), Google Calendar API.

## What's in the MVP

| Page | What it does |
| --- | --- |
| `/` | Landing page |
| `/login` | Sign in with Google, asking for calendar events access |
| `/today` | Check-in, load score with reasons, upcoming focus blocks with Skip (and its cost), skip nudges, the opt-in manager message |
| `/settings` | Name, time zone, working hours, focus block length and count, manager email, opt-in alert sharing |
| `/team` | Create or join a team with an invite code. Managers see anonymous trends and only the alerts people chose to share |
| `/api/cron/plan` | Weekday-morning job (Vercel Cron) that plans focus time for everyone |

Key logic lives in small, tested files in `src/lib`: `score.ts` (load score), `nudges.ts` (skip escalation and manager message), `planner.ts` (finding free slots), `plan.ts` (syncs with Google, then plans), `google.ts` (Calendar API). The privacy rules are enforced in the database: see `supabase/migrations/0001_init.sql`.

## Setup

### 1. Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor**, paste the contents of `supabase/migrations/0001_init.sql`, and run it.
3. From **Project Settings > API**, copy the project URL, the anon (or publishable) key, and the service role key.

### 2. Google Cloud (Calendar access)

1. In [Google Cloud Console](https://console.cloud.google.com), create a project and enable the **Google Calendar API**.
2. **OAuth consent screen:** user type External, publishing status **Testing**. Add the scope `.../auth/calendar.events`. Add yourself and early users as test users (up to 100).
3. **Credentials > Create OAuth client ID > Web application.** Add this authorized redirect URI: `https://YOUR-PROJECT.supabase.co/auth/v1/callback`.
4. Copy the client ID and secret.

### 3. Connect Google to Supabase

In Supabase, **Authentication > Sign In / Providers > Google**: turn it on and paste the client ID and secret. Under **Authentication > URL Configuration**, set the Site URL to your app URL and add `http://localhost:3000/**` and `https://YOUR-APP.vercel.app/**` to the redirect URLs.

### 4. Run locally

```bash
cp .env.example .env.local   # fill in the values
npm install
npm run dev                  # http://localhost:3000
npm test                     # unit tests
```

### 5. Deploy on Vercel

1. At [vercel.com/new](https://vercel.com/new), import this GitHub repository. The defaults for Next.js are right.
2. Add every variable from `.env.example` under **Environment Variables**, with `NEXT_PUBLIC_SITE_URL` set to the Vercel URL.
3. Deploy. Every push to `main` redeploys. The cron in `vercel.json` runs at 05:00 UTC on weekdays and sends `CRON_SECRET` automatically.

Vercel's free Hobby plan is for non-commercial use. Move to Pro before charging customers.

## Privacy model

- Check-ins, notes, focus blocks and scores are readable only by their owner (row level security).
- Managers never query personal rows. `team_trends()` returns weekly averages and drops any week with fewer contributors than the team's minimum (default 5, never below 3).
- A person's load level reaches their manager only if they turn on sharing in Settings.
- Nothing is sent to a manager automatically. The manager message opens in the person's own email app.
- Google refresh tokens sit in a table no client can read; only the server uses them.

## Next up

- Weekly email summary (Resend)
- Stripe billing for Pro and Team
- Move focus blocks instead of only adding them when a meeting lands on one
- Google app verification before going past 100 test users
