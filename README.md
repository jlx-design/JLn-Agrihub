# JLn AgriHub

**Growing Agriculture. Connecting Markets. Empowering Communities.**

JLn AgriHub connects farmers, buyers, agricultural suppliers, service providers and administrators in Ghana.

Live site: https://jlx-design.github.io/JLn-Agrihub/

## What is in this repository

| Part | Where | Notes |
| --- | --- | --- |
| Web app (React, mobile-first, installable PWA) | `src/`, `public/`, `index.html` | Built with esbuild + Tailwind CSS 4, hosted on GitHub Pages |
| Database schema and security rules | `db/01_schema.sql` | Neon Postgres. Row-level security enforces who can read or change what |
| Image upload function | `functions/upload/index.mjs` | Neon Function. Checks the user's sign-in token, stores images in Neon Object Storage |
| Deployment | `.github/workflows/pages.yml` | Every push to `main` builds and publishes the site |

## Backend (Neon)

- **Project:** `jln-agrihub` (`muddy-waterfall-73243048`), branch `main`, region AWS Frankfurt.
- **Sign-in:** Neon Auth (email + password, password reset by email).
- **Data:** Neon Data API (PostgREST) called from the browser with the user's token. All access rules live in the database (`db/01_schema.sql`), not only in the UI.
- **Images:** public bucket `media`, written only through the `upload` function.
- **Weather:** live data from [Open-Meteo](https://open-meteo.com) (no key needed).

The founder account (`jnyoape@gmail.com`) automatically becomes administrator when it first completes onboarding (see `admin_bootstrap` table).

## Languages

English, Twi (Asante), Fante, Ga, Ewe, Dagbani and Hausa (`src/locales`). Any string missing in a language falls back to English. Local-language text should be reviewed by native speakers before wide launch.

## Payments

There are **no online payments** in this release. Buyers send order requests; sellers accept, decline or negotiate; both follow the status until completion.

## Develop locally

```bash
npm install
npm run build      # outputs to dist/
npx serve dist     # or any static server
```

## Moving to another database later

Everything is standard Postgres. Export with `pg_dump` (schema `public`) and re-run `db/01_schema.sql` elsewhere. User passwords live in Neon Auth and would need a password reset after a move.
