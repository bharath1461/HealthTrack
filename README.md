# HealthTrack

HealthTrack is a Next.js 16 and React 19 medication and wellness tracker built in TypeScript. The home page opens the authenticated dashboard or redirects to sign-in.

## Run locally

Use Node 22 or 24 and run `npm ci`. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local for the existing Supabase project. Run `npm run dev` and visit http://localhost:3000. For production use `npm run build` then `npm start`.

The existing database must supply profiles, medications, dose_logs, health_logs and the report tables with per-user access policies. This checkout does not include migrations. Check authentication callback URLs and access policies before deploying to a new backend. Never supply a service role key to the browser.

## Show the app

Open **Settings → Demo mode**. The standalone `/demo` route uses a fictional profile and in-memory records only. Refresh to reset or use **Exit demo** to return to the normal account flow. End screen sharing before returning to personal information. The demo route also works locally without Supabase configuration.

## Dashboard

- Log heart rate, blood pressure or weight. Blood pressure charts plot systolic values. Health logs provide additional metrics.
- Mark a scheduled dose as taken, skip it or undo a recorded status. Use Manage medications for advanced schedules.
- Adherence uses scheduled doses including later times today. Historical schedules are estimated from current prescriptions and recorded doses. History shows up to 1,000 recent records per log table.
- The bell controls in-page reminders for the current dashboard session. These depend on local time and a running tab. Closing, suspending or reloading the tab can interrupt reminders or reset preferences.
- The dashboard is a tracking tool and should not be relied on for clinical decisions or time-critical alerts.

## Artwork

The dashboard welcome card uses a lightweight CSS gradient so it stays crisp and calm across screen sizes. Plus Jakarta Sans is served locally.
