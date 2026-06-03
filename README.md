# SameState

Emotion-first social platform. Find people who feel the way you feel — no likes, no followers, no vanity metrics.

## Stack

- **Frontend**: TanStack Start (React 19, Vite 7, TypeScript)
- **Styling**: Tailwind v4 + shadcn/ui, soft-dark blue-gray theme
- **State**: Zustand
- **Validation**: Zod
- **Backend**: Your own Supabase project (Postgres + Auth + Realtime)
- **Hosting**: Deploy frontend to Vercel; Supabase hosts the rest

## 1. Set up your Supabase project

1. Open your Supabase dashboard.
2. **Rotate the service role key now** if it was ever pasted into chat (Project Settings → API → Roll service_role).
3. Go to **SQL Editor** and run `/mnt/documents/samestate-schema.sql` (provided as a downloadable artifact). This creates all tables, enums, RLS policies, triggers, indexes, and registers `messages` + `conversations` with Realtime.
4. (Optional) Auth → Email templates → switch off "Confirm email" for faster MVP testing.
5. (Optional) Auth → URL Configuration → add `https://your-domain/reset-password` to Redirect URLs.

## 2. Configure environment variables

In Lovable, three secrets are already wired:

| Secret | Value |
| --- | --- |
| `EXT_SUPABASE_URL` | Project URL |
| `EXT_SUPABASE_PUBLISHABLE_KEY` | publishable / anon key |
| `EXT_SUPABASE_SERVICE_ROLE_KEY` | service_role key (server-only) |

The browser client currently has the public URL + publishable key embedded in `src/integrations/supabase/client.ts` for convenience. To override (e.g. when forking), set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. See `.env.example`.

## 3. Run locally

```bash
bun install
bun dev
```

## 4. Deploy to Vercel

1. Push the repo to GitHub.
2. Import into Vercel — framework auto-detected (TanStack Start / Vite).
3. Add env vars in Vercel:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_PUBLISHABLE_KEY`
   - `EXT_SUPABASE_URL`
   - `EXT_SUPABASE_SERVICE_ROLE_KEY`
4. Deploy.
5. Add your production domain to Supabase Auth → URL Configuration → Site URL + Redirect URLs.

## Features in this MVP

- Email + password auth, password reset flow, persistent sessions
- 4-step emotional onboarding (state → life stage → causes → optional bio)
- Anonymous handles (`wanderer-xxxxxxxx`, editable)
- Anonymous story feed with title + content + emotional tags
- 4 reaction types: Relatable / I Feel This Too / Been There / Want To Talk
- Matching engine scoring 0–100% based on emotional state (50pts) + life stage (20pts) + Jaccard overlap of causes (30pts)
- One-to-one realtime chat with read receipts and typing indicators (Supabase Realtime: postgres_changes + broadcast)
- Editable profile
- Inline report button on stories and chats (4 reasons)
- Mobile bottom tab bar + desktop top nav
- RLS enforced on every table

## Future (deferred from spec)

- Admin dashboard (route + role check ready: `has_role(auth.uid(), 'admin')`)
- Google OAuth (add via Supabase Auth → Providers, then call `supabase.auth.signInWithOAuth`)
- PostHog + Sentry (env vars structured; add SDK init in `src/routes/__root.tsx`)
- Group chat, community rooms, notifications

## Architecture notes

- `src/routes/_app.tsx` is the protected layout: `ssr: false`, redirects to `/auth` if no session, to `/onboarding` if profile not complete.
- The browser Supabase client is the only source of truth on the client. `src/integrations/supabase/client.server.ts` exposes a service-role client for future server functions/admin tooling — it is server-only and never imported in components.
- Reaction counts and matching are computed client-side over a paged fetch (fine up to ~10k stories / ~1k profiles). Move to a SQL view or materialized view when you outgrow that.
- Realtime: each chat opens a channel `conv:<id>` listening on `postgres_changes` for inserts/updates plus a `broadcast` channel for typing.
