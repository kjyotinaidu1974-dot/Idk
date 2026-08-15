# PUNARV — Lovable-independent build

This version removes Lovable runtime dependencies and Lovable AI.

## Removed

- Lovable SDK/runtime dependencies
- Lovable OAuth wrapper
- Lovable AI Gateway
- Lovable-specific API credentials
- Lovable-hosted preview/runtime services
- Lovable-specific runtime error handling

## Retained

- Supabase for authentication, database, storage and row-level security
- Google Gemini called directly from the server
- TanStack Start, Vite, React and Nitro

Supabase and Gemini are normal external services owned/configured by you. They are not Lovable dependencies.

## Deployment

The Vite configuration includes the Nitro plugin so the application produces a deployable server bundle. TanStack Start documents Nitro as the deployment layer for Vercel and other hosts.

For GitHub + Vercel:

1. Put this repository at the root of a GitHub repository.
2. Import the repository into Vercel.
3. Use `npm run build` as the build command.
4. Add the required environment variables from `.env.example`.
5. Deploy.

Do not commit `.env`, `SUPABASE_SERVICE_ROLE_KEY`, or `GEMINI_API_KEY`.

## AI

PUNARV calls Google Gemini directly from the server using `GEMINI_API_KEY`. There is no Lovable AI gateway and no Lovable credit balance involved.

## Important

This is Lovable-independent, not service-independent. Your Supabase project and Gemini API access are still required for the application's cloud and AI features.
