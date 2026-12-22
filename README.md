# Signpost Landing Page

Landing page for [Signpost](https://signpostasl.com) — learn ASL with real-time AI computer vision feedback.

[![Next.js](https://img.shields.io/badge/Next.js-16.1.6-black?logo=next.js&style=flat-square)](https://nextjs.org)
[![Deployment](https://img.shields.io/badge/Deployment-Live-00C7B7?logo=vercel&logoColor=white&style=flat-square)](https://signpostasl.com)

## Live Links

- Main site: https://signpostasl.com
- Demo: https://demo.signpostasl.com

## Stack

- Next.js 16 (App Router)
- React 19
- TypeScript
- GSAP + ScrollTrigger (animations)
- Vercel (hosting)

## Prerequisites

- Node.js 20+
- npm

## Environment Variables

All optional. Create `.env.local` with:

```bash
# PostHog analytics, proxied through /ingest on this origin.
# Use the same project key as demo.signpostasl.com so visitors carry over.
NEXT_PUBLIC_POSTHOG_KEY=phc_...
NEXT_PUBLIC_POSTHOG_HOST=https://us.i.posthog.com
```

## Local Development

1. Install dependencies:

```bash
npm install
```

2. Start Next.js:

```bash
npm run dev
```

3. Open http://localhost:3000

## Scripts

- `npm run dev` — start local dev server
- `npm run build` — production build
- `npm run start` — run production server
- `npm run lint` — run ESLint

## Architecture

Key files:

- Landing page: `src/app/page.tsx`, `src/app/LandingPage.tsx`
- Legal pages: `src/app/legal`

## Security Headers

Security headers are configured in `next.config.ts`:

- `Content-Security-Policy`
- `X-Content-Type-Options`
- `X-Frame-Options`
- `Referrer-Policy`
- `Permissions-Policy`
- `Cross-Origin-Opener-Policy`
- `Cross-Origin-Embedder-Policy`
- `Cross-Origin-Resource-Policy`
- `X-Permitted-Cross-Domain-Policies`
- `Strict-Transport-Security` (production only)
- `poweredByHeader: false`

## Deployment

- Platform: Vercel

## Troubleshooting

- Build may fail in offline environments because `next/font/google` fetches fonts at build time.
