# Stash

**A fast, mobile-first, offline-first Dota 2 hero build companion.**

Stash is designed to sit beside your keyboard during a live match. Open it on your phone, find your hero in seconds, and check the build, skills, talents, counters and notes without alt-tabbing or waiting for a heavy stats site to load. It works offline after the first load, and switches instantly between English and Persian.

[README فارسی](README.fa.md)

## Try it

- **Web app (PWA):** https://notpouria.github.io/Stash/
- **Android APK:** https://github.com/NotPouria/Stash/releases/latest/download/Stash.apk

On Android Chrome, open the web app and choose **Add to Home screen / Install** to use it full-screen like a native app.

## What it does

- **Hero builds** by position, with item progression, neutral items, skill build and talent tree
- **Hero counters** and a tier list view
- **Universal search** across heroes, with filters
- **Personal hero notes**, stored on your device, with backup export
- **Match history and post-match views**, including match detail, minimap, and shareable summary and story posters
- **English / Persian** interface and guide tips, switchable instantly and fully usable offline
- **Themes** and a mobile-first layout built for one-handed use during a game

## How the data stays fresh

Build data is refreshed daily from STRATZ by GitHub Actions and deployed with the app. If STRATZ is unavailable, the last committed dataset is used instead, so the app never breaks because an upstream service is down. Match data comes from OpenDota. Hero, item and ability icons are cached on the device for instant offline loading.

Your notes and settings stay on your device. API tokens are only used inside GitHub Actions and local sync scripts, and are never bundled into the frontend app.

## Tech

React, TypeScript and Vite, styled with Tailwind CSS, shipped as a Progressive Web App and as an Android app through Capacitor. Deployment and the Android APK build run on GitHub Actions, with the web app hosted on GitHub Pages.

## Run it locally

You need Node.js 22 or newer.

```bash
npm install
npm run fetch:mock
npm run dev
```

That runs Stash with sample data and no API key. For live data sync, deployment, GitHub Pages, the Android APK and optional Persian tip translation, see [SETUP.md](SETUP.md).

## Status

Stash is a personal project under active development. Features and data sources may change as Dota 2 patches land. Stash is not affiliated with Valve.

## Privacy and credits

Stash has no account system. Your hero notes, settings and cached icons stay on your device, and backup export is a file you control. Match lookups you request are sent to OpenDota, and build data is downloaded from the app's published dataset.

Build data comes from [STRATZ](https://stratz.com), match data from [OpenDota](https://www.opendota.com), and guide tips are based on the Torte de Lini and ImmortalFaith guides. Dota 2, hero names and game artwork belong to Valve. Stash is a fan-made companion and is not affiliated with or endorsed by Valve, STRATZ or OpenDota.

## Feedback

Found a bug or have an idea? Open an issue in this repository. For bugs, include your phone model, whether you used the web app or the APK, the app version if you can find it, and what you tapped before it broke.
