# OFF-CAMERA

Private dark studio for fictional adult AI personas.

## Run locally

```bash
npm install && npm run dev
```

## Production

```bash
npm run build && npm start
```

Models, stories, campaigns, GPU endpoint settings, and uploaded portraits persist in `data/` when run on your own computer.

## Vercel

Step-by-step: [`docs/VERCEL-SETUP.md`](docs/VERCEL-SETUP.md). On Vercel, data lives in Upstash Redis and
portraits in Vercel Blob (`lib/storage.ts`), and the studio sits behind `STUDIO_PASSWORD` (`middleware.ts`).

## Hard lines

- Fictional personas only
- Adult ages 23–38
- Prompts use “Late 20s adult woman” or “Early 30s adult woman”
- AI-disclosed
- Duo arcs for Marnie Harrow and Leona Halden are adult best friends / travel partners, except the
  romance arc "After the Workout": a kiss, nothing more explicit. Any other romance arc for them is a new decision.
- Sign-in: on Vercel, a browser password prompt (`STUDIO_PASSWORD`). No custom login form.

## iPhone version (Claude page)

`npm run build:phone` builds a static copy into `out/` that runs as a private Claude page
(it sets the server routes and password lock aside for the build and puts them back).
In that build, `lib/clientApi.ts` answers the app's `/api/*` calls in the browser and saves to the
page's cloud storage instead of `data/`. `scripts/relativize.mjs` fixes the paths for hosting.
