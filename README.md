# PUNARV

PUNARV is an AI-assisted Best Out of Waste project that turns photos of unused household materials into creative upcycling ideas, tutorials, eco points and project tracking.

## What this build is

This repository is **independent of Lovable**. It does not require Lovable runtime services, Lovable AI, or Lovable credits.

It uses:
- TanStack Start + Vite + Nitro for the web application
- Supabase for authentication, database, storage and row-level security
- Google Gemini directly from the server for AI generation

## Required environment variables

Copy `.env.example` to `.env` for local development.

For Vercel, add these variables in the project's **Environment Variables** settings:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `GEMINI_API_KEY`

Do **not** commit `.env` or any service-role/API secret to GitHub.

## Supabase setup

Run the SQL migrations in `supabase/migrations/` against your Supabase project. The migrations create the tables, security policies, storage policies, seeded knowledge base and rewards store used by PUNARV.

The `proofs` storage bucket must exist in Supabase. Create it as a private bucket before users submit proof photos. Configure Supabase Auth redirect URLs for your local origin and your Vercel production URL.

## Local development

```bash
npm install
npm run dev
```

Production build:

```bash
npm run check
npm run build
npm run start
```

## GitHub + Vercel

1. Upload the contents of this repository to a GitHub repository. The `package.json` must be at the repository root.
2. Import that repository into Vercel.
3. Keep the build command as `npm run build`.
4. Add all required environment variables above.
5. Deploy.

The project uses the documented TanStack Start + Vite + Nitro deployment path. A custom `src/server.ts` is intentionally not included; TanStack Start supplies the default server entry.

## AI usage

The server calls Gemini directly. The browser never receives `GEMINI_API_KEY` or `SUPABASE_SERVICE_ROLE_KEY`.

The default text model is `gemini-3.6-flash` and the default illustration model is `gemini-2.5-flash-image`. Both can be overridden with server environment variables if needed.

## Important

"Lovable-independent" does not mean "service-independent": the application still needs your own Supabase project and Gemini API access for its cloud/auth/AI features.
