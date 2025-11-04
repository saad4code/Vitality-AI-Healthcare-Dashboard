## Deploying this Next.js app to Vercel with Supabase

This document lists every step to deploy the project to Vercel and ensure Supabase authentication and database access work correctly after deploy.

## Summary (short)
- This repository is a Next.js app that uses the Supabase browser client (client-side auth & DB calls).
- Deploying to Vercel is recommended because it supports Next.js server features and environment variables easily.
- Required public env vars: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
- Optional server-only env var (never expose to client): `SUPABASE_SERVICE_ROLE` (only for server-side functions).

## Prerequisites
- A Vercel account (https://vercel.com).
- Git repository hosted on GitHub, GitLab, or Bitbucket and connected to Vercel (or you can use the Vercel CLI).
- A Supabase project with the database, tables, RLS policies and triggers applied.

## Step 1 — Prepare Supabase
1. Open your Supabase project dashboard.
2. From Settings → API copy the project URL (example `https://abcd1234.supabase.co`) and the anon public key.
   - The anon key is safe for client usage.
3. Ensure your DB migrations and triggers are applied in Supabase (the repo has `supabase/migrations/`):
   - You can run them via the Supabase SQL editor or supabase CLI if you maintain migrations locally.
4. Auth settings:
   - In Supabase Dashboard → Authentication → Settings:
     - Add your Vercel domain (for example `https://your-app.vercel.app`) to "Site URL" and to "Redirect URLs" if you use email redirects or OAuth.
5. Row Level Security (RLS):
   - If you enabled RLS, make sure policies allow users to read/write their own rows. Example for `profiles`:

```sql
-- enable RLS (if not already)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- allow the authenticated user to SELECT their own profile
CREATE POLICY "Profiles - select own" ON public.profiles
  FOR SELECT USING (auth.uid() = id);

-- allow the authenticated user to UPDATE their own profile
CREATE POLICY "Profiles - update own" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);
```

6. Confirm triggers (for example the trigger that creates a `profiles` row when a user registers) are present in the DB. Triggers run server-side in the DB regardless of where the frontend is hosted.

## Step 2 — Add environment variables to Vercel
1. In Vercel, create a new project and connect your Git repo (Vercel detects Next.js automatically).
2. In Project Settings → Environment Variables add the following (add values from Supabase API settings):
   - `NEXT_PUBLIC_SUPABASE_URL` = `https://<project-ref>.supabase.co`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = `<anon-public-key>`
   - (Optional, server-only) `SUPABASE_SERVICE_ROLE` = `<service-role-key>` — only set this if you plan to run server-side operations that require it. Do NOT use it in client code.
3. For each variable select the appropriate environment scope (Production, Preview). Typically add to both Production and Preview.

Notes:
- Vercel will inject these vars at build and runtime for serverless functions. `NEXT_PUBLIC_*` variables are available in browser bundles.
- Never commit keys to git or expose the service role key to the browser.

## Step 3 — Confirm Vercel build settings
- Vercel auto-detects Next.js. Default settings are usually fine:
  - Build command: `npm run build`
  - Output directory: (leave blank for Next.js)
- If you have a monorepo or special build needs, set the root/workspace accordingly.

## Step 4 — Deploy
1. Push your branch to the connected Git provider. Vercel will automatically build and deploy.
2. Or, use the Vercel CLI to deploy from your local machine:

```powershell
# install Vercel CLI once (optional)
# npm i -g vercel
# From project root
vercel --prod
```

## Step 5 — Test the deployed app (basic smoke tests)
1. Open the deployed URL (e.g., `https://your-app.vercel.app`).
2. Sign up a test user from the UI.
3. In the browser DevTools → Network check requests to `https://<project-ref>.supabase.co` and confirm 200 responses and JWT tokens being exchanged.
4. In Supabase → Authentication → Users you should see the new user.
5. In Supabase → Table Editor verify that a `profiles` entry was created (if you rely on a DB trigger).

If sign up/login fails:
- Check browser console/network for errors (CORS, 401, 403).
- Check Supabase Auth settings (Redirect URLs, Site URL).
- If RLS prevents reads, confirm the policy logic above.

## Local development before deploy (Powershell)
Set env vars in your terminal and run dev server to verify behavior locally before pushing.

```powershell
$env:NEXT_PUBLIC_SUPABASE_URL = "https://<project-ref>.supabase.co"
$env:NEXT_PUBLIC_SUPABASE_ANON_KEY = "<anon-public-key>"
npm run dev
```

Or create a `.env.local` file with the values (do not commit this file):

```
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon-public-key>
```

## Troubleshooting / common issues
- Error: `Missing SUPABASE_URL or SUPABASE_ANON_KEY` — ensure names are exactly `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in Vercel and in local `.env.local` for dev.
- Profiles not visible after signup — likely RLS policy or triggering delay. Check DB triggers exist, and in the app we wait briefly for the profile to be created after sign up.
- 401/403 from Supabase — check JWT is being sent and that the anon key is correct.
- Service-role key accidentally exposed — rotate the key in Supabase immediately and ensure it's only set as server-only env var in Vercel.

## Optional: server-side operations (cloud functions)
If you need server-side-only features that require the `service_role` key (for example calling Supabase Admin APIs), create an API route or serverless function and read the key from `process.env.SUPABASE_SERVICE_ROLE` in that server code only. Do not include this key in client bundles.

Example folder for serverless API in Next.js app router:

```
app/api/admin/route.ts (or pages/api/admin.js for pages router)
```

Inside the function you can create a server-side Supabase client with the service role key and run privileged queries.

## Final checklist before marking done
- [ ] Supabase migrations & triggers applied in the target Supabase project.
- [ ] `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` set in Vercel (Production + Preview).
- [ ] Optional `SUPABASE_SERVICE_ROLE` set only for server usage.
- [ ] Vercel project connected to repo and `npm run build` works on Vercel (no build errors).
- [ ] Smoke test: sign up, login, check profile row and Supabase users.

---

If you want, I can:
- attempt a local `npm run build` with example env vars and attempt a preview deploy (no secrets required from you), or
- create a minimal serverless API example in the repo to demonstrate using `SUPABASE_SERVICE_ROLE` safely.

Pick one and I’ll continue.
