/**
 * Renders the 1200x630 Open Graph social preview card (`dist/og-preview.png`)
 * and 4 crisp mobile app screenshots (`dist/screenshots/*.png`) directly from
 * the freshly built `dist/` bundle using headless Chrome/Chromium/Edge.
 *
 * Designed for GitHub Actions `ubuntu-latest` (where `google-chrome` is preinstalled)
 * and local Windows/macOS verification, with zero npm dependencies.
 */
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

const ROOT = process.cwd();
const DIST_DIR = path.join(ROOT, 'dist');
const SCREENSHOTS_DIR = path.join(DIST_DIR, 'screenshots');
const BASE_PATH_RAW = process.env.VITE_BASE_PATH || '/';
const BASE_PREFIX =
  BASE_PATH_RAW === './' || BASE_PATH_RAW === '.'
    ? '/'
    : BASE_PATH_RAW.endsWith('/')
      ? BASE_PATH_RAW
      : `${BASE_PATH_RAW}/`;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json',
};

const OG_CARD_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>Stash OG Preview</title>
    <style>
      * { box-sizing: border-box; margin: 0; padding: 0; }
      html, body {
        width: 1200px; height: 630px; overflow: hidden;
        background: #090607; color: #f8fafc;
        font-family: Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      }
      .canvas {
        position: relative; width: 1200px; height: 630px; padding: 64px 72px;
        display: flex; flex-direction: column; justify-content: space-between;
        background:
          radial-gradient(640px circle at 12% 10%, rgba(239, 68, 68, 0.22), transparent 62%),
          radial-gradient(560px circle at 92% 88%, rgba(245, 183, 89, 0.14), transparent 62%),
          radial-gradient(480px circle at 82% 14%, rgba(34, 197, 94, 0.10), transparent 60%),
          linear-gradient(155deg, #0b0709 0%, #090607 52%, #0e090c 100%);
      }
      .grid-overlay {
        position: absolute; inset: 0;
        background-image:
          linear-gradient(rgba(255, 255, 255, 0.025) 1px, transparent 1px),
          linear-gradient(90deg, rgba(255, 255, 255, 0.025) 1px, transparent 1px);
        background-size: 48px 48px; pointer-events: none;
      }
      .accent-bar {
        position: absolute; top: 0; left: 0; right: 0; height: 5px;
        background: linear-gradient(90deg, #ef4444 0%, #f5b759 55%, #22c55e 100%);
      }
      .top-bar { position: relative; display: flex; align-items: center; justify-content: space-between; }
      .brand { display: flex; align-items: center; gap: 20px; }
      .logo {
        width: 68px; height: 68px; border-radius: 18px;
        border: 1.5px solid rgba(239, 68, 68, 0.55);
        box-shadow: 0 0 36px rgba(239, 68, 68, 0.35);
      }
      .brand-text { font-size: 38px; font-weight: 900; letter-spacing: 0.12em; color: #ffffff; }
      .pill {
        padding: 10px 20px; border-radius: 999px;
        background: rgba(239, 68, 68, 0.14); border: 1px solid rgba(239, 68, 68, 0.45);
        color: #fca5a5; font-size: 17px; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase;
      }
      .center { position: relative; max-width: 960px; }
      .headline { font-size: 64px; font-weight: 900; line-height: 1.08; letter-spacing: -0.025em; color: #ffffff; }
      .headline span {
        background: linear-gradient(90deg, #ff5f5f 0%, #f5b759 100%);
        -webkit-background-clip: text; -webkit-text-fill-color: transparent;
      }
      .sub { margin-top: 22px; font-size: 25px; line-height: 1.45; color: #cbd5e1; font-weight: 500; }
      .features { position: relative; display: flex; align-items: center; gap: 16px; flex-wrap: wrap; }
      .chip {
        display: inline-flex; align-items: center; gap: 10px;
        padding: 13px 22px; border-radius: 14px;
        background: rgba(24, 17, 20, 0.92); border: 1px solid rgba(255, 255, 255, 0.11);
        font-size: 19px; font-weight: 700; color: #f1f5f9;
      }
      .dot { width: 10px; height: 10px; border-radius: 999px; }
    </style>
  </head>
  <body>
    <div class="canvas">
      <div class="accent-bar"></div>
      <div class="grid-overlay"></div>
      <div class="top-bar">
        <div class="brand">
          <img class="logo" src="__BASE__icons/icon.svg" alt="Stash" />
          <span class="brand-text">STASH</span>
        </div>
        <div class="pill">Web PWA &bull; Android APK</div>
      </div>
      <div class="center">
        <h1 class="headline">
          Dota 2 <span>Builds &amp; Post-Match</span><br />Beside Your Keyboard
        </h1>
        <p class="sub">
          Fast, offline-first hero guides, draft counter picker, daily STRATZ tier lists, interactive post-match stats &amp; themed 16:9 / 9:16 posters.
        </p>
      </div>
      <div class="features">
        <div class="chip"><span class="dot" style="background: #ef4444"></span>128 Heroes &bull; Pos 1&ndash;5</div>
        <div class="chip"><span class="dot" style="background: #22c55e"></span>100% Offline-First</div>
        <div class="chip"><span class="dot" style="background: #38bdf8"></span>Draft &amp; Match Posters</div>
        <div class="chip"><span class="dot" style="background: #f5b759"></span>EN &bull; RU &bull; FA</div>
      </div>
    </div>
  </body>
</html>`;

function findBrowserBinary() {
  const candidates =
    process.platform === 'win32'
      ? [
          'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
          'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
          'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
          'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
        ]
      : [
          'google-chrome',
          'google-chrome-stable',
          'chromium',
          'chromium-browser',
          '/usr/bin/google-chrome',
          '/usr/bin/chromium',
          '/usr/bin/chromium-browser',
        ];

  for (const bin of candidates) {
    try {
      if (bin.includes('/') || bin.includes('\\')) {
        if (fs.existsSync(bin)) return bin;
      } else {
        execFileSync('which', [bin], { stdio: 'ignore' });
        return bin;
      }
    } catch {
      // Try next binary
    }
  }
  return null;
}

function startStaticServer() {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      try {
        const parsed = new URL(req.url || '/', 'http://127.0.0.1');
        let pathname = decodeURIComponent(parsed.pathname);

        if (pathname === '/__og-card.html') {
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end(OG_CARD_HTML.replaceAll('__BASE__', BASE_PREFIX));
          return;
        }

        if (BASE_PREFIX !== '/' && pathname.startsWith(BASE_PREFIX)) {
          pathname = '/' + pathname.slice(BASE_PREFIX.length);
        }
        if (pathname === '/' || pathname === '') {
          pathname = '/index.html';
        }

        const safeRel = path.normalize(pathname).replace(/^(\.\.[/\\])+/, '').replace(/^[/\\]+/, '');
        let filePath = path.join(DIST_DIR, safeRel);
        if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
          filePath = path.join(DIST_DIR, 'index.html');
        }

        const ext = path.extname(filePath).toLowerCase();
        res.writeHead(200, {
          'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
          'Cache-Control': 'no-cache',
        });
        fs.createReadStream(filePath).pipe(res);
      } catch {
        res.writeHead(500);
        res.end('Internal error');
      }
    });

    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, port: addr.port });
    });
  });
}

function captureScreenshot(browserBin, url, outFile, width, height, budgetMs, scale = 1) {
  return new Promise((resolve, reject) => {
    const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), 'stash-cap-'));
    const args = [
      '--headless=new',
      '--no-sandbox',
      '--disable-gpu',
      '--disable-dev-shm-usage',
      '--hide-scrollbars',
      '--disable-extensions',
      '--no-first-run',
      '--no-default-browser-check',
      `--user-data-dir=${profileDir}`,
      `--window-size=${width},${height}`,
      `--force-device-scale-factor=${scale}`,
      `--virtual-time-budget=${budgetMs}`,
      `--screenshot=${outFile}`,
      url,
    ];
    const child = spawn(browserBin, args, { stdio: ['ignore', 'ignore', 'pipe'] });
    let stderr = '';
    child.stderr?.on('data', (chunk) => {
      stderr += String(chunk);
    });

    const timer = setTimeout(() => {
      try {
        child.kill('SIGKILL');
      } catch {
        // Ignore
      }
      cleanup();
      reject(new Error(`Timed out capturing ${path.basename(outFile)}`));
    }, 35_000);

    const cleanup = () => {
      clearTimeout(timer);
      try {
        fs.rmSync(profileDir, { recursive: true, force: true });
      } catch {
        // Ignore cleanup errors
      }
    };

    child.on('error', (err) => {
      cleanup();
      reject(err);
    });

    child.on('close', (code) => {
      cleanup();
      if (fs.existsSync(outFile) && fs.statSync(outFile).size >= 2000) {
        resolve();
      } else {
        reject(
          new Error(
            `Exit ${code} for ${path.basename(outFile)} ${stderr.slice(0, 160).trim()}`,
          ),
        );
      }
    });
  });
}

async function main() {
  if (!fs.existsSync(DIST_DIR)) {
    console.warn('dist/ directory not found; skipping media capture.');
    return;
  }

  const browserBin = findBrowserBinary();
  if (!browserBin) {
    console.warn('No headless Chrome/Chromium/Edge binary found; skipping media capture.');
    return;
  }

  fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });
  const { server, port } = await startStaticServer();
  const baseUrl = `http://127.0.0.1:${port}${BASE_PREFIX}`;

  const targets = [
    {
      name: 'og-preview.png',
      url: `http://127.0.0.1:${port}/__og-card.html`,
      out: path.join(DIST_DIR, 'og-preview.png'),
      w: 1200,
      h: 630,
      budget: 2500,
      scale: 1,
    },
    {
      name: 'screenshots/hero-build.png',
      url: `${baseUrl}#hero/phantom_assassin`,
      out: path.join(SCREENSHOTS_DIR, 'hero-build.png'),
      w: 500,
      h: 920,
      budget: 8000,
      scale: 1,
    },
    {
      name: 'screenshots/tier-list.png',
      url: `${baseUrl}#tiers/1`,
      out: path.join(SCREENSHOTS_DIR, 'tier-list.png'),
      w: 500,
      h: 920,
      budget: 8000,
      scale: 1,
    },
    {
      name: 'screenshots/heroes.png',
      url: `${baseUrl}#heroes`,
      out: path.join(SCREENSHOTS_DIR, 'heroes.png'),
      w: 500,
      h: 920,
      budget: 8000,
      scale: 1,
    },
    {
      name: 'screenshots/post-match.png',
      url: `${baseUrl}#match/9160361710`,
      out: path.join(SCREENSHOTS_DIR, 'post-match.png'),
      w: 500,
      h: 920,
      budget: 12000,
      scale: 1,
    },
  ];

  try {
    console.log(`Capturing media using ${browserBin} against ${baseUrl}...`);
    for (const t of targets) {
      try {
        await captureScreenshot(browserBin, t.url, t.out, t.w, t.h, t.budget, t.scale);
        const kb = (fs.statSync(t.out).size / 1024).toFixed(1);
        console.log(`  ✓ ${t.name} (${kb} KB)`);
      } catch (err) {
        console.warn(`  ! Failed to capture ${t.name}: ${err.message}`);
      }
    }
  } finally {
    server.close();
  }
}

main().catch((err) => {
  console.warn('Media capture failed safely:', err.message);
});
