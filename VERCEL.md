# PUNARV — Vercel deployment

This repository is prepared for a standard TanStack Start + Vite + Nitro deployment.

## Vercel settings

- Framework preset: **TanStack Start** (or leave automatic detection enabled)
- Root Directory: **/**
- Install Command: `npm install`
- Build Command: `npm run build`
- Output Directory: leave empty/default

Add the variables from `.env.example` to the Vercel project. Do not commit `.env` or secret API keys.

The project deliberately does not provide a custom `src/server.ts`; TanStack Start's documented default server entry is used, reducing custom SSR/bundling failure points. Vercel supports TanStack Start through Nitro.
