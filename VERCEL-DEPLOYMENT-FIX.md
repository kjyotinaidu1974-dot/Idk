# PUNARV Vercel deployment

The previous deployment failed because a custom `src/server.ts` referenced files that were missing from the repository at build time.

This corrected build removes that custom server entry and uses TanStack Start's documented default server entry. The unnecessary custom error-capture/error-page modules are no longer part of the server build.

## Repository root

`package.json` is at the repository root. Do not upload the project as an extra nested folder.

## Vercel

- Root Directory: `/`
- Install Command: `npm install`
- Build Command: `npm run build`
- Output Directory: leave blank/default
- Framework detection: automatic / TanStack Start

Add the variables listed in `.env.example` in Vercel Project Settings.
