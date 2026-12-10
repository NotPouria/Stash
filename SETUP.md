# Stash — Setup & Deployment Guide

**Stash** is a fast, mobile-first, offline-first Dota 2 Hero Build Companion Progressive Web App (PWA) designed to sit beside your keyboard during live matches.

---

## 1. Local Development & Preview

### Prerequisites
- **Node.js 22+** ([nodejs.org](https://nodejs.org/))
- **Git** ([git-scm.com](https://git-scm.com/))

### Run locally with sample data (no API key needed)
```bash
npm install
npm run fetch:mock
npm run dev
```
Open the local URL shown by Vite (usually `http://localhost:5173`).

### Run a live STRATZ data sync locally (optional)
Set `STRATZ_API_TOKEN` in your terminal environment and run:

**macOS / Linux:**
```bash
STRATZ_API_TOKEN="your_stratz_token_here" npm run fetch:builds
```

**Windows PowerShell:**
```powershell
$env:STRATZ_API_TOKEN = "your_stratz_token_here"
npm run fetch:builds
```

> **Security note:** `STRATZ_API_TOKEN` is only read inside `scripts/fetch-builds.mjs` and GitHub Actions. It is **never** imported, logged, or bundled into the frontend app. Every request automatically sends both `Authorization: Bearer <token>` and the required `User-Agent: STRATZ_API` header.

---

## 2. Add Your STRATZ API Token to GitHub Secrets

1. Sign in with Steam at [stratz.com/api](https://stratz.com/api) and copy your personal API token.
2. Open your GitHub repository and go to **Settings → Secrets and variables → Actions**.
3. Click **New repository secret**:
   - **Name:** `STRATZ_API_TOKEN`
   - **Secret:** paste your STRATZ token
4. Click **Add secret**.

> **Safe fallback:** Even before you add `STRATZ_API_TOKEN` (or if STRATZ is temporarily down), the workflow safely falls back to bundled sample build data so your GitHub Pages deployment never breaks.

---

## 3. Enable GitHub Pages & Deploy Automatically

1. In your GitHub repository, open **Settings → Pages**.
2. Under **Build and deployment → Source**, select **GitHub Actions**.
3. Go to the **Actions** tab, select **Deploy Stash PWA**, and click **Run workflow → Run workflow**.
4. Wait ~1–3 minutes for the build and deploy jobs to complete. Your live PWA URL will appear right inside the `deploy` job summary (e.g., `https://<your-username>.github.io/Stash/`).

The included workflow (`.github/workflows/deploy.yml`) automatically:
- Runs **daily at 06:00 UTC** (`0 6 * * *`), on every push to `main`, and on manual trigger (`workflow_dispatch`).
- Refreshes `public/data/builds.json` from STRATZ when `STRATZ_API_TOKEN` is set.
- Builds the Vite PWA with the correct GitHub Pages base path and deploys it.

---

## 4. Install Stash on Your Android Phone

### Android Chrome
1. Open your GitHub Pages URL in **Chrome** on Android.
2. Tap the **⋮** menu in the top-right corner.
3. Tap **Add to Home screen** → **Install**.
4. Launch **Stash** from your home screen — it opens full-screen without browser bars, caches hero builds with a **Network-First** strategy, and caches Valve hero/item icons **Cache-First** for instant offline loading.

### Android Firefox
1. Open your GitHub Pages URL in **Firefox** on Android.
2. Tap the **⋮** menu and tap **Install** (or **Add to Home screen**).

---

## 5. Wrapping into a Native Android APK with Capacitor (Optional)

Stash already uses relative asset paths (`./data/builds.json`, `./icons/...`), hash navigation (`#hero/...`), and isolated local storage (`src/services/storage.ts`), so wrapping it into an Android APK requires **zero frontend code changes**:

```bash
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap init Stash com.example.stash --web-dir dist
npm run build
npx cap add android
npx cap sync android
npx cap open android
```
