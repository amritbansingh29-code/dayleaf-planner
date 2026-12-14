# Dayleaf Planner

The app is hosted on Vercel with planner records stored in Supabase. The shared board is public: anyone with the app URL can read, add, edit, complete, or delete entries.

## Supabase setup

Run [`supabase/schema.sql`](./supabase/schema.sql) in the Supabase SQL Editor for the project. It creates the records table and a merge function. Row-level security is enabled, and only the server-side `service_role` can access the table directly.

Set these Vercel environment variables for Production and Preview:

- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`

This intentionally public board uses the publishable key and a restricted RPC; the secret key is not used. Anyone can read and modify the shared planner. Rotate any secret key that has been shared in chat. Never add a secret key to client files, commit it, or expose it in browser settings.

## Deploy

Connect this repository to Vercel with the repository root as the project root. Vercel uses [`vercel.json`](./vercel.json) to build the static client and deploy the `/api/planner` function.
