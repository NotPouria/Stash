# Stash

**A fast, mobile-first, offline-first Dota 2 hero build, draft & post-match companion.**

Stash is designed to sit beside your keyboard during a live match. Open it on your phone, find your hero in seconds, and check builds, skills, talents, and draft counters without alt-tabbing or waiting for a heavy stats site to load. It works offline after the first load, and switches instantly between **English**, **Russian**, and **Persian**.

[Русский README](README.ru.md) · [README فارسی](README.fa.md)

## Try it

- **Web app (PWA):** https://notpouria.github.io/Stash/
- **Android APK:** https://github.com/NotPouria/Stash/releases/latest/download/Stash.apk

On Android Chrome, open the web app and choose **Add to Home screen / Install** to use it full-screen like a native app.

> **Installing the Android APK:** Because Stash is distributed directly on GitHub (outside Google Play), Android's Play Protect may scan the file for a few extra seconds during installation — this is completely normal for sideloaded open-source APKs. Future releases update directly over your existing installation without losing your settings or linked account.

## Screenshots

<table>
  <tr>
    <td align="center"><img src="https://notpouria.github.io/Stash/screenshots/hero-build.png" width="210" alt="Hero Build HUD" /><br /><sub><b>Hero Build HUD</b></sub></td>
    <td align="center"><img src="https://notpouria.github.io/Stash/screenshots/tier-list.png" width="210" alt="Role Tier List" /><br /><sub><b>Role Tier List</b></sub></td>
    <td align="center"><img src="https://notpouria.github.io/Stash/screenshots/post-match.png" width="210" alt="Interactive Post-Match" /><br /><sub><b>Interactive Post-Match</b></sub></td>
    <td align="center"><img src="https://notpouria.github.io/Stash/screenshots/heroes.png" width="210" alt="Hero Search &amp; Roster" /><br /><sub><b>Hero Search &amp; Roster</b></sub></td>
  </tr>
</table>

## What it does

- **Hero builds** by position (Pos 1–5) from Torte de Lini, ImmortalFaith, and daily STRATZ stats — with item progression, neutral items, skill build, talent tree, matchups (**Countered By / Strong Against / Best Allies**), and personal stats per hero
- **Offline Counter Picker & Draft Helper:** Pick up to 5 enemies to counter and up to 4 allies to synergize with, filter by role (`Pos 1–5`), and toggle **My Heroes** to filter recommendations to heroes you actually play
- **Role & rank Tier List** across Herald–Archon, Legend–Ancient, and Divine–Immortal brackets
- **Universal search** on Home for heroes (with English, Russian Cyrillic & Persian nicknames like AM, PA, QoP, Bara, Пудж, СФ), Friend IDs, player names, and Match IDs
- **Match history & interactive post-match views:** Recent Form & Streak strip, quick Result / Mode / Hero filters, scoreboard, Gold/XP graphs, live minimap, draft order, and **5-theme shareable 16:9 broadcast & 9:16 portrait story PNG posters** with automatic highlight badges and direct Gallery save on Android
- **English, Russian & Persian** interface (plus offline Persian guide tips), switchable instantly and usable offline
- **5 Themes & 5 Theme-Matching App Icons**, pull-to-refresh, and in-app update notifications — crafted for one-handed use beside your keyboard

## How the data stays fresh

Build data is refreshed daily from STRATZ by GitHub Actions and deployed with the app. If STRATZ is unavailable, the last published dataset is used instead, so the app never breaks because an upstream service is down. Match data comes from OpenDota. Hero, item and ability icons are cached on the device for instant offline loading.

Your settings and linked Friend ID stay on your device. API tokens are only used inside GitHub Actions and local sync scripts, and are never bundled into the frontend app.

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

Stash has no account system. Your settings, linked Friend ID, and cached icons stay on your device. Match lookups you request are sent to OpenDota, and build data is downloaded from the app's published dataset.

Build data comes from [STRATZ](https://stratz.com), match data from [OpenDota](https://www.opendota.com), and guide tips are based on the Torte de Lini and ImmortalFaith guides. Dota 2, hero names and game artwork belong to Valve. Stash is a fan-made companion and is not affiliated with or endorsed by Valve, STRATZ or OpenDota.

## Feedback

Found a bug or have an idea? Open an issue in this repository. For bugs, include your phone model, whether you used the web app or the APK, the app version if you can find it, and what you tapped before it broke.

## License

Released under the [MIT License](LICENSE).
