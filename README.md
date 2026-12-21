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
- Starter stories (`lib/storyTemplates.ts`): picked in step 4 of the model wizard and created when the model
  is saved, once per model. "After the Workout" works for any two models; copy stops at the kiss.
- Sign-in: on Vercel, a browser password prompt (`STUDIO_PASSWORD`). No custom login form.

## Higgsfield (story photo sets)

Each story card has a **Higgsfield · PPV frames** panel that generates the paid photo frames inside the app.
It picks its way in by itself (`components/studio/HiggsfieldPanel.tsx`):

- **Vercel site: API key.** Settings → **Higgsfield**: paste the key from open.higgsfield.ai → API keys and press
  **Connect API key**. Each frame then gets **Generate**, plus **Generate all / missing frames**. The server builds
  the prompt, sends each model's portrait as a face reference, waits, and copies the finished image into the studio
  (Higgsfield deletes its copies after 7 days). Finished images can be made the story's cover.
- **iPhone / Claude page: Claude's Higgsfield connector.** No key; runs with the viewer's Higgsfield login
  (`lib/higgsfieldConnector.ts`). Its images stay on Higgsfield's links.
- **Neither set up:** each frame's prompt can be copied.

Every accepted frame spends Higgsfield credits; failed or filtered frames are not charged. Both paths save into the
story's `renders` list and share one prompt builder (`lib/framePrompt.ts`).

- The API key is stored under its own private key in Redis (`lib/storage.ts` → `saveSecret`), never in the studio
  data the browser loads; the app only ever shows its last 4 characters. `HIGGSFIELD_API_KEY` in Vercel works too.
- Built-in models, from Higgsfield's API docs: Qwen Image 3 edit (face references: the default), Soul 2,
  Z-Image Turbo. **Other model from my console** takes any endpoint ID the account offers, such as Nano Banana Pro's;
  its fields aren't verified here, and Higgsfield's error shows on the frame.
- Face references: portraits are copied to Higgsfield's storage (temporary, public link), as its API requires.
- Server code: `lib/higgsfieldApi.ts`, `app/api/higgsfield/*`; settings UI: `components/studio/HiggsfieldSettings.tsx`.
- Local testing against a stand-in server: set `HIGGSFIELD_API_BASE`. Leave it unset everywhere else.

## iPhone version (Claude page)

`npm run build:phone` builds a static copy into `out/` that runs as a private Claude page
(it sets the server routes and password lock aside for the build and puts them back).
In that build, `lib/clientApi.ts` answers the app's `/api/*` calls in the browser and saves to the
page's cloud storage instead of `data/`. `scripts/relativize.mjs` fixes the paths for hosting.
