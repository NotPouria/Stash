/**
 * Generates crisp Stash PWA & Android app icons (SVG + PNGs including Android
 * adaptive foreground, round, legacy, and AMOLED splash) using zero external
 * dependencies (Node built-in zlib + CRC32).
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import zlib from 'node:zlib';

const ICONS_DIR = path.resolve(process.cwd(), 'public', 'icons');

export const SVG_ICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" fill="none">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="512" y2="512" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#10141D" />
      <stop offset="100%" stop-color="#050608" />
    </linearGradient>
    <linearGradient id="gold" x1="120" y1="96" x2="392" y2="416" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#F6D588" />
      <stop offset="55%" stop-color="#E5B552" />
      <stop offset="100%" stop-color="#A67A28" />
    </linearGradient>
    <linearGradient id="crimson" x1="196" y1="196" x2="316" y2="316" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#F16B5E" />
      <stop offset="100%" stop-color="#B83227" />
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="112" fill="url(#bg)" />
  <rect x="20" y="20" width="472" height="472" rx="96" stroke="#E5B552" stroke-opacity="0.22" stroke-width="6" />
  <path d="M256 92L394 172V340L256 420L118 340V172L256 92Z" fill="#0B0E14" stroke="url(#gold)" stroke-width="20" stroke-linejoin="round" />
  <path d="M256 144L348 197V315L256 368L164 315V197L256 144Z" stroke="#E5B552" stroke-opacity="0.28" stroke-width="6" stroke-linejoin="round" />
  <path d="M256 184L328 256L256 328L184 256L256 184Z" fill="url(#crimson)" stroke="#F6D588" stroke-width="8" stroke-linejoin="round" />
  <path d="M256 218L294 256L256 294L218 256L256 218Z" fill="#080A0F" fill-opacity="0.32" />
</svg>
`;

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBytes = Buffer.from(type, 'ascii');
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBytes, data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([len, typeBytes, data, crc]);
}

export function encodePng(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y += 1) {
    const rowStart = y * (stride + 1);
    raw[rowStart] = 0; // filter None
    rgba.copy(raw, rowStart + 1, y * stride, (y + 1) * stride);
  }
  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function pointInPolygon(x, y, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i][0];
    const yi = pts[i][1];
    const xj = pts[j][0];
    const yj = pts[j][1];
    const intersect =
      yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function distToSegment(px, py, ax, ay, bx, by) {
  const vx = bx - ax;
  const vy = by - ay;
  const wx = px - ax;
  const wy = py - ay;
  const c1 = vx * wx + vy * wy;
  if (c1 <= 0) return Math.hypot(px - ax, py - ay);
  const c2 = vx * vx + vy * vy;
  if (c2 <= c1) return Math.hypot(px - bx, py - by);
  const b = c1 / c2;
  return Math.hypot(px - (ax + b * vx), py - (ay + b * vy));
}

function minDistToEdges(x, y, pts) {
  let min = Infinity;
  for (let i = 0; i < pts.length; i += 1) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    const d = distToSegment(x, y, a[0], a[1], b[0], b[1]);
    if (d < min) min = d;
  }
  return min;
}

function roundedRectSdf(x, y, cx, cy, halfW, halfH, radius) {
  const qx = Math.abs(x - cx) - halfW + radius;
  const qy = Math.abs(y - cy) - halfH + radius;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - radius;
}

function hexPoints(cx, cy, r) {
  const pts = [];
  for (let i = 0; i < 6; i += 1) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 3;
    pts.push([cx + r * Math.cos(angle), cy + r * Math.sin(angle)]);
  }
  return pts;
}

function diamondPoints(cx, cy, r) {
  return [
    [cx, cy - r],
    [cx + r, cy],
    [cx, cy + r],
    [cx - r, cy],
  ];
}

function mixColor(base, over, alpha) {
  const a = Math.max(0, Math.min(1, alpha));
  return [
    base[0] * (1 - a) + over[0] * a,
    base[1] * (1 - a) + over[1] * a,
    base[2] * (1 - a) + over[2] * a,
    base[3] * (1 - a) + 255 * a,
  ];
}

function renderIconRgba(size, variant = 'rounded') {
  const buf = Buffer.alloc(size * size * 4);
  const scale =
    variant === 'foreground'
      ? 0.58
      : variant === 'maskable'
        ? 0.68
        : variant === 'round'
          ? 0.8
          : 0.86;
  const cx = 0.5;
  const cy = 0.5;

  const outerHex = hexPoints(cx, cy, 0.37 * scale);
  const innerHex = hexPoints(cx, cy, 0.255 * scale);
  const outerDiamond = diamondPoints(cx, cy, 0.165 * scale);
  const innerDiamond = diamondPoints(cx, cy, 0.088 * scale);

  const samples = [
    [0.25, 0.25],
    [0.75, 0.25],
    [0.25, 0.75],
    [0.75, 0.75],
  ];

  for (let py = 0; py < size; py += 1) {
    for (let px = 0; px < size; px += 1) {
      let rAcc = 0;
      let gAcc = 0;
      let bAcc = 0;
      let aAcc = 0;

      for (const [ox, oy] of samples) {
        const u = (px + ox) / size;
        const v = (py + oy) / size;
        const grad = (u + v) * 0.5;

        let col;
        let drawEmblem = true;

        if (variant === 'foreground') {
          col = [0, 0, 0, 0];
        } else {
          col = [
            16 - grad * 11,
            20 - grad * 14,
            29 - grad * 21,
            255,
          ];
          if (variant === 'rounded') {
            const sdfOuter = roundedRectSdf(u, v, 0.5, 0.5, 0.5, 0.5, 0.218);
            if (sdfOuter > 0) {
              col = [0, 0, 0, 0];
              drawEmblem = false;
            } else {
              const sdfRing = roundedRectSdf(u, v, 0.5, 0.5, 0.46, 0.46, 0.185);
              if (Math.abs(sdfRing) < 0.006) {
                col = mixColor(col, [229, 181, 82], 0.24);
              }
            }
          } else if (variant === 'round') {
            const distCenter = Math.hypot(u - 0.5, v - 0.5);
            if (distCenter > 0.5) {
              col = [0, 0, 0, 0];
              drawEmblem = false;
            } else if (Math.abs(distCenter - 0.465) < 0.006) {
              col = mixColor(col, [229, 181, 82], 0.28);
            }
          }
        }

        if (drawEmblem) {
          const inHex = pointInPolygon(u, v, outerHex);
          const dOuterHex = minDistToEdges(u, v, outerHex);
          const dInnerHex = minDistToEdges(u, v, innerHex);
          const inDiamond = pointInPolygon(u, v, outerDiamond);
          const dDiamond = minDistToEdges(u, v, outerDiamond);
          const inCore = pointInPolygon(u, v, innerDiamond);

          if (inHex) {
            col =
              variant === 'foreground'
                ? [11, 14, 20, 255]
                : mixColor(col, [11, 14, 20], 0.9);
          }
          if (dInnerHex < 0.006 * scale) {
            col = mixColor(col, [229, 181, 82], 0.35);
          }
          if (dOuterHex < 0.022 * scale) {
            const goldTone = [
              244 - grad * 55,
              206 - grad * 65,
              120 - grad * 60,
            ];
            col = mixColor(col, goldTone, 1);
          }
          if (inDiamond) {
            const redTone = [
              238 - grad * 48,
              96 - grad * 40,
              84 - grad * 38,
            ];
            col = mixColor(col, redTone, 1);
            if (inCore) {
              col = mixColor(col, [8, 10, 15], 0.34);
            }
          }
          if (dDiamond < 0.009 * scale) {
            col = mixColor(col, [246, 213, 136], 0.95);
          }
        }

        rAcc += col[0];
        gAcc += col[1];
        bAcc += col[2];
        aAcc += col[3];
      }

      const idx = (py * size + px) * 4;
      buf[idx] = Math.round(rAcc / 4);
      buf[idx + 1] = Math.round(gAcc / 4);
      buf[idx + 2] = Math.round(bAcc / 4);
      buf[idx + 3] = Math.round(aAcc / 4);
    }
  }

  return buf;
}

/**
 * Renders the Stash icon in one of four variants:
 * 'rounded' | 'maskable' | 'round' | 'foreground'
 */
export function renderIcon(size, variant = 'rounded') {
  const mode = typeof variant === 'boolean' ? (variant ? 'maskable' : 'rounded') : variant;
  return encodePng(size, size, renderIconRgba(size, mode));
}

/**
 * Renders a fast AMOLED #050608 splash screen PNG with the Stash emblem centered.
 */
export function renderSplash(width, height) {
  const buf = Buffer.alloc(width * height * 4);
  for (let i = 0; i < buf.length; i += 4) {
    buf[i] = 5;
    buf[i + 1] = 6;
    buf[i + 2] = 8;
    buf[i + 3] = 255;
  }

  const emblemSize = Math.max(96, Math.min(240, Math.round(Math.min(width, height) * 0.34)));
  const emblem = renderIconRgba(emblemSize, 'foreground');
  const startX = Math.floor((width - emblemSize) / 2);
  const startY = Math.floor((height - emblemSize) / 2);

  for (let y = 0; y < emblemSize; y += 1) {
    const dstY = startY + y;
    if (dstY < 0 || dstY >= height) continue;
    for (let x = 0; x < emblemSize; x += 1) {
      const dstX = startX + x;
      if (dstX < 0 || dstX >= width) continue;
      const srcIdx = (y * emblemSize + x) * 4;
      const alpha = emblem[srcIdx + 3] / 255;
      if (alpha <= 0) continue;
      const dstIdx = (dstY * width + dstX) * 4;
      buf[dstIdx] = Math.round(buf[dstIdx] * (1 - alpha) + emblem[srcIdx] * alpha);
      buf[dstIdx + 1] = Math.round(buf[dstIdx + 1] * (1 - alpha) + emblem[srcIdx + 1] * alpha);
      buf[dstIdx + 2] = Math.round(buf[dstIdx + 2] * (1 - alpha) + emblem[srcIdx + 2] * alpha);
      buf[dstIdx + 3] = 255;
    }
  }

  return encodePng(width, height, buf);
}

export function generatePwaIcons() {
  fs.mkdirSync(ICONS_DIR, { recursive: true });
  fs.writeFileSync(path.join(ICONS_DIR, 'icon.svg'), SVG_ICON, 'utf8');
  fs.writeFileSync(path.join(ICONS_DIR, 'pwa-192x192.png'), renderIcon(192, 'rounded'));
  fs.writeFileSync(path.join(ICONS_DIR, 'pwa-512x512.png'), renderIcon(512, 'rounded'));
  fs.writeFileSync(path.join(ICONS_DIR, 'apple-touch-icon-180x180.png'), renderIcon(180, 'rounded'));
  fs.writeFileSync(path.join(ICONS_DIR, 'maskable-icon-512x512.png'), renderIcon(512, 'maskable'));
  console.log('Generated PWA icons in', ICONS_DIR);
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  generatePwaIcons();
}
