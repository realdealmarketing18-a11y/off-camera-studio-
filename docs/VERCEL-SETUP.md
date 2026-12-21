# Putting AI Model Agency on Vercel

About 10 minutes, all clicks, no code. Vercel's screens change from time to time, so a
button name may differ slightly from what's written here.

## 1. Import the project

1. Go to **vercel.com** and sign in with **GitHub** (same account that owns this repo).
2. Click **Add New… → Project**.
3. Find **off-camera-studio-** and click **Import**.
   - Not in the list? Click **Adjust GitHub App Permissions** and give Vercel access to it.
4. Vercel detects **Next.js** on its own. Leave the build settings as they are.

## 2. Set the password — before the first deploy

Still on the import screen, open **Environment Variables** and add:

| Name | Value |
|---|---|
| `STUDIO_PASSWORD` | a password only you know |

Without it the studio stays locked with a "set STUDIO_PASSWORD" message — on purpose,
so it's never open to the public.

Click **Deploy**.

## 3. Connect saving (database + photo storage)

The first deploy opens but can't save yet — it shows *"No database connected"*. Fix:

1. In the project, open the **Storage** tab.
2. **Create → Upstash for Redis** (from the Marketplace). Free plan is plenty.
   Connect it to this project. This holds your models, stories, campaigns and settings.
3. **Create → Blob**. Connect it to this project. This holds uploaded portraits (kept private).
4. Go to **Deployments**, open the **⋯** menu on the latest one, click **Redeploy**.
   (New settings only apply after a redeploy.)

## 4. Check it

Open `https://<your-project>.vercel.app/api/health`. It should say:

```
"storage": {"database": "upstash-redis", "uploads": "vercel-blob"}
```

The first time the studio opens it loads the 4 starter models and 5 story arcs.

## 5. Put it on your iPhone

1. Open your Vercel link in **Safari**.
2. Enter the password (any username works — Safari remembers it).
3. Tap **Share → Add to Home Screen**.

## Good to know

- **Every push to `main` redeploys automatically.**
- Portraits must be **under 4 MB** on Vercel (its upload limit).
- The Claude-page version (`npm run build:phone`) is separate: its saved data does not
  carry over to Vercel, and vice versa.
- To change the password: Settings → Environment Variables → edit `STUDIO_PASSWORD` → Redeploy.
