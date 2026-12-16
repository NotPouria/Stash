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

## 2. Push the Project to GitHub

1. Create a new repository on GitHub (for example, `Stash`). Leave it empty (do not initialize with a README).
2. In your project folder, run:
   ```bash
   git init
   git branch -M main
   git add .
   git commit -m "Initial commit: Stash Dota 2 PWA"
   git remote add origin https://github.com/<your-username>/Stash.git
   git push -u origin main
   ```

---

## 3. Add Your STRATZ API Token to GitHub Secrets

1. Sign in with Steam at [stratz.com/api](https://stratz.com/api) and copy your personal API token.
2. Open your GitHub repository and go to **Settings → Secrets and variables → Actions**.
3. Click **New repository secret**:
   - **Name:** `STRATZ_API_TOKEN`
   - **Secret:** paste your STRATZ token
4. Click **Add secret**.

### Optional: Add a Free Gemini API Key for Automatic Persian Tip Updates
Stash ships with all current Torte de Lini & ImmortalFaith guide tips pre-translated into natural Dota 2 Persian (`public/data/tips-fa.json`). To let Gemini automatically translate any **new or updated tips** in future Dota 2 patches:
1. Create a free API key at [aistudio.google.com/apikey](https://aistudio.google.com/apikey).
2. In your GitHub repository, open **Settings → Secrets and variables → Actions → New repository secret**.
3. Set **Name** to `GEMINI_API_KEY` and paste your key as **Secret**, then click **Add secret**.
4. *(If `GEMINI_API_KEY` is omitted, Stash still keeps all existing Persian tips and uses a safe free fallback translator for new lines.)*

> **Safe fallback:** Even before you add `STRATZ_API_TOKEN` (or if STRATZ is temporarily down), the workflow safely falls back to the committed `public/data/builds.json` so your GitHub Pages deployment never breaks.

---

## 4. Enable GitHub Pages & Deploy Automatically

1. In your GitHub repository, open **Settings → Pages**.
2. Under **Build and deployment → Source**, select **GitHub Actions**.
3. Go to the **Actions** tab, select **Deploy Stash PWA**, and click **Run workflow → Run workflow**.
4. Wait ~1–3 minutes for the build and deploy jobs to complete. Your live PWA URL will appear right inside the `deploy` job summary (e.g., `https://<your-username>.github.io/Stash/`).

The included workflow (`.github/workflows/deploy.yml`) automatically:
- Runs **daily at 06:00 UTC** (`0 6 * * *`), on every push to `main`, and on manual trigger (`workflow_dispatch`).
- Refreshes `public/data/builds.json` from STRATZ when `STRATZ_API_TOKEN` is set.
- Builds the Vite PWA with the correct GitHub Pages base path and deploys it.

---

## 5. Install Stash on Your Android Phone

### Android Chrome
1. Open your GitHub Pages URL in **Chrome** on Android.
2. Tap the **⋮** menu in the top-right corner.
3. Tap **Add to Home screen** → **Install** (if Chrome offers an install banner at the bottom, you can tap **Install** directly).
4. Launch **Stash** from your home screen — it opens full-screen without browser bars, caches hero builds with a **Network-First** strategy, and caches Valve hero/item icons **Cache-First** for instant offline loading.

### Android Firefox
1. Open your GitHub Pages URL in **Firefox** on Android.
2. Tap the **⋮** menu at the bottom/top right.
3. Tap **Install** (or **Add to Home screen**) and confirm.

> **Tip during matches:** Tap the **فا / EN** button in the Stash top bar anytime to switch instantly between English and Persian (works 100% offline), and use **Settings (⚙) → Export Backup** occasionally to back up your personal hero notes.

---

## 6. Android APK (Automatic GitHub Actions Build)

Stash automatically builds an installable native Android APK (`Stash.apk`) via Capacitor in `.github/workflows/build-apk.yml` and publishes it to **GitHub Releases**:

- **Direct download link:** `https://github.com/<your-username>/Stash/releases/latest/download/Stash.apk`
- **Features built into the APK:**
  - Pre-bundled latest Dota 2 builds & Persian tips for instant first-launch offline use.
  - Automatic background sync with your live GitHub Pages dataset whenever online (no need to reinstall the APK for daily patch updates).
  - Permanent native disk cache for Valve hero, item, and ability icons.
  - Native Android Back button navigation, AMOLED `#050608` launch theme, and Android Share notes backup.

### Optional: Persistent APK Signing Key (for In-Place APK Upgrades)
Out of the box, the workflow signs every APK so it installs immediately on Android. If you want future APK code updates to install **over** an existing installation without uninstalling first, generate a keystore once (`keytool -genkeypair ...`) and add these 4 GitHub Repository Secrets:
- `ANDROID_KEYSTORE_BASE64` (base64-encoded `.jks` / `.p12` file)
- `ANDROID_KEYSTORE_PASSWORD`
- `ANDROID_KEY_ALIAS`
- `ANDROID_KEY_PASSWORD`
