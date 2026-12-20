import { memo, useState } from 'react';
import { DOTA_MINIMAP_RAW_URL, toCorsSafeImageUrl } from '../services/opendota';

interface MatchMinimapProps {
  towerStatusRadiant: number;
  towerStatusDire: number;
  barracksStatusRadiant: number;
  barracksStatusDire: number;
  radiantWin: boolean;
  size?: number;
}

interface BuildingCoord {
  bit: number;
  x: number;
  y: number;
  label: string;
}

// Canonical Dota 2 7.33+ minimap coordinates in 0..100 SVG space
const RADIANT_TOWERS: BuildingCoord[] = [
  { bit: 0, x: 11.8, y: 38.5, label: 'Rad T1 Top' },
  { bit: 1, x: 12.2, y: 56.0, label: 'Rad T2 Top' },
  { bit: 2, x: 11.2, y: 71.5, label: 'Rad T3 Top' },
  { bit: 3, x: 40.5, y: 58.0, label: 'Rad T1 Mid' },
  { bit: 4, x: 29.0, y: 67.5, label: 'Rad T2 Mid' },
  { bit: 5, x: 21.0, y: 75.0, label: 'Rad T3 Mid' },
  { bit: 6, x: 80.5, y: 86.5, label: 'Rad T1 Bot' },
  { bit: 7, x: 47.5, y: 86.5, label: 'Rad T2 Bot' },
  { bit: 8, x: 27.5, y: 86.5, label: 'Rad T3 Bot' },
  { bit: 9, x: 14.5, y: 80.0, label: 'Rad T4 Top' },
  { bit: 10, x: 17.5, y: 83.0, label: 'Rad T4 Bot' },
];

const DIRE_TOWERS: BuildingCoord[] = [
  { bit: 0, x: 19.5, y: 13.5, label: 'Dire T1 Top' },
  { bit: 1, x: 50.5, y: 13.5, label: 'Dire T2 Top' },
  { bit: 2, x: 72.0, y: 14.0, label: 'Dire T3 Top' },
  { bit: 3, x: 56.5, y: 44.5, label: 'Dire T1 Mid' },
  { bit: 4, x: 66.5, y: 34.0, label: 'Dire T2 Mid' },
  { bit: 5, x: 76.5, y: 25.5, label: 'Dire T3 Mid' },
  { bit: 6, x: 87.8, y: 61.5, label: 'Dire T1 Bot' },
  { bit: 7, x: 87.8, y: 45.5, label: 'Dire T2 Bot' },
  { bit: 8, x: 87.8, y: 29.5, label: 'Dire T3 Bot' },
  { bit: 9, x: 81.5, y: 18.0, label: 'Dire T4 Top' },
  { bit: 10, x: 84.5, y: 21.0, label: 'Dire T4 Bot' },
];

const RADIANT_BARRACKS: BuildingCoord[] = [
  { bit: 0, x: 13.2, y: 74.8, label: 'Rad Top Melee' },
  { bit: 1, x: 9.2, y: 74.8, label: 'Rad Top Ranged' },
  { bit: 2, x: 20.0, y: 78.6, label: 'Rad Mid Melee' },
  { bit: 3, x: 17.2, y: 75.8, label: 'Rad Mid Ranged' },
  { bit: 4, x: 24.4, y: 84.6, label: 'Rad Bot Melee' },
  { bit: 5, x: 24.4, y: 88.4, label: 'Rad Bot Ranged' },
];

const DIRE_BARRACKS: BuildingCoord[] = [
  { bit: 0, x: 75.0, y: 16.0, label: 'Dire Top Melee' },
  { bit: 1, x: 75.0, y: 12.0, label: 'Dire Top Ranged' },
  { bit: 2, x: 77.6, y: 22.4, label: 'Dire Mid Melee' },
  { bit: 3, x: 80.4, y: 25.2, label: 'Dire Mid Ranged' },
  { bit: 4, x: 85.8, y: 26.6, label: 'Dire Bot Melee' },
  { bit: 5, x: 89.6, y: 26.6, label: 'Dire Bot Ranged' },
];

function isStanding(mask: number, bit: number): boolean {
  return ((mask >>> bit) & 1) === 1;
}

export const MatchMinimap = memo(function MatchMinimap({
  towerStatusRadiant,
  towerStatusDire,
  barracksStatusRadiant,
  barracksStatusDire,
  radiantWin,
  size = 256,
}: MatchMinimapProps) {
  const [imgStep, setImgStep] = useState<'proxy' | 'direct' | 'fallback'>('proxy');
  const mapSrc =
    imgStep === 'proxy'
      ? toCorsSafeImageUrl(DOTA_MINIMAP_RAW_URL)
      : DOTA_MINIMAP_RAW_URL;

  const radTowersUp = RADIANT_TOWERS.filter((t) =>
    isStanding(towerStatusRadiant, t.bit),
  ).length;
  const direTowersUp = DIRE_TOWERS.filter((t) =>
    isStanding(towerStatusDire, t.bit),
  ).length;

  return (
    <div className="flex flex-col items-center gap-2 shrink-0">
      <div
        style={{ width: size, height: size }}
        className="relative rounded-xl overflow-hidden bg-[#0A0E14] border border-white/[0.1] shadow-[0_0_24px_rgba(0,0,0,0.55)]"
      >
        {/* Clean dark tactical fallback terrain underneath */}
        <svg
          viewBox="0 0 100 100"
          className="absolute inset-0 w-full h-full"
          aria-hidden="true"
        >
          <rect width="100" height="100" fill="#0B1017" />
          {/* Radiant & Dire base territories */}
          <path d="M 0 100 L 0 65 L 35 100 Z" fill="#22C55E" fillOpacity="0.09" />
          <path d="M 100 0 L 100 35 L 65 0 Z" fill="#EF4444" fillOpacity="0.09" />
          {/* River diagonal */}
          <path
            d="M 18 16 Q 46 44 50 50 Q 56 58 84 82"
            fill="none"
            stroke="#38BDF8"
            strokeOpacity="0.2"
            strokeWidth="5.5"
            strokeLinecap="round"
          />
          {/* Three lane paths */}
          <path
            d="M 12 72 L 12 14 L 72 14"
            fill="none"
            stroke="#94A3B8"
            strokeOpacity="0.16"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path
            d="M 28 86.5 L 87.5 86.5 L 87.5 29"
            fill="none"
            stroke="#94A3B8"
            strokeOpacity="0.16"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <line
            x1="15"
            y1="85"
            x2="85"
            y2="15"
            stroke="#94A3B8"
            strokeOpacity="0.16"
            strokeWidth="2.4"
          />
        </svg>

        {/* Official Dota 2 minimap via CORS-safe proxy */}
        {imgStep !== 'fallback' && (
          <img
            src={mapSrc}
            alt="Dota 2 Minimap"
            crossOrigin="anonymous"
            loading="eager"
            decoding="sync"
            onError={() =>
              setImgStep((prev) => (prev === 'proxy' ? 'direct' : 'fallback'))
            }
            className="absolute inset-0 w-full h-full object-cover opacity-70 saturate-[0.75] contrast-110"
          />
        )}

        {/* Subtle vignette for high-contrast structure markers */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at center, rgba(11,14,20,0.08) 45%, rgba(11,14,20,0.52) 100%)',
          }}
        />

        {/* Decoded Towers, Barracks, and Ancients SVG Overlay */}
        <svg
          viewBox="0 0 100 100"
          className="absolute inset-0 w-full h-full"
          role="img"
          aria-label={`Minimap structures: Radiant ${radTowersUp}/11 towers, Dire ${direTowersUp}/11 towers`}
        >
          <defs>
            <filter id="glow-rad" x="-80%" y="-80%" width="260%" height="260%">
              <feGaussianBlur stdDeviation="1.4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id="glow-dire" x="-80%" y="-80%" width="260%" height="260%">
              <feGaussianBlur stdDeviation="1.4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Radiant Barracks */}
          {RADIANT_BARRACKS.map((b) => {
            const up = isStanding(barracksStatusRadiant, b.bit);
            return up ? (
              <rect
                key={b.label}
                x={b.x - 1.5}
                y={b.y - 1.5}
                width={3}
                height={3}
                rx={0.6}
                fill="#22C55E"
                stroke="#07110B"
                strokeWidth={0.7}
                filter="url(#glow-rad)"
              />
            ) : (
              <g key={b.label} opacity={0.5}>
                <rect
                  x={b.x - 1.3}
                  y={b.y - 1.3}
                  width={2.6}
                  height={2.6}
                  rx={0.5}
                  fill="#0B0E14"
                  stroke="#475569"
                  strokeWidth={0.55}
                />
                <path
                  d={`M ${b.x - 0.9} ${b.y - 0.9} L ${b.x + 0.9} ${b.y + 0.9} M ${b.x + 0.9} ${b.y - 0.9} L ${b.x - 0.9} ${b.y + 0.9}`}
                  stroke="#64748B"
                  strokeWidth={0.55}
                  strokeLinecap="round"
                />
              </g>
            );
          })}

          {/* Dire Barracks */}
          {DIRE_BARRACKS.map((b) => {
            const up = isStanding(barracksStatusDire, b.bit);
            return up ? (
              <rect
                key={b.label}
                x={b.x - 1.5}
                y={b.y - 1.5}
                width={3}
                height={3}
                rx={0.6}
                fill="#EF4444"
                stroke="#180808"
                strokeWidth={0.7}
                filter="url(#glow-dire)"
              />
            ) : (
              <g key={b.label} opacity={0.5}>
                <rect
                  x={b.x - 1.3}
                  y={b.y - 1.3}
                  width={2.6}
                  height={2.6}
                  rx={0.5}
                  fill="#0B0E14"
                  stroke="#475569"
                  strokeWidth={0.55}
                />
                <path
                  d={`M ${b.x - 0.9} ${b.y - 0.9} L ${b.x + 0.9} ${b.y + 0.9} M ${b.x + 0.9} ${b.y - 0.9} L ${b.x - 0.9} ${b.y + 0.9}`}
                  stroke="#64748B"
                  strokeWidth={0.55}
                  strokeLinecap="round"
                />
              </g>
            );
          })}

          {/* Radiant Towers */}
          {RADIANT_TOWERS.map((t) => {
            const up = isStanding(towerStatusRadiant, t.bit);
            return up ? (
              <g key={t.label} filter="url(#glow-rad)">
                <circle
                  cx={t.x}
                  cy={t.y}
                  r={2.55}
                  fill="#22C55E"
                  stroke="#051009"
                  strokeWidth={0.8}
                />
                <circle cx={t.x} cy={t.y} r={0.95} fill="#DCFCE7" />
              </g>
            ) : (
              <g key={t.label} opacity={0.58}>
                <circle
                  cx={t.x}
                  cy={t.y}
                  r={2.05}
                  fill="#0B0E14"
                  stroke="#475569"
                  strokeWidth={0.65}
                />
                <path
                  d={`M ${t.x - 1.1} ${t.y - 1.1} L ${t.x + 1.1} ${t.y + 1.1} M ${t.x + 1.1} ${t.y - 1.1} L ${t.x - 1.1} ${t.y + 1.1}`}
                  stroke="#94A3B8"
                  strokeWidth={0.65}
                  strokeLinecap="round"
                />
              </g>
            );
          })}

          {/* Dire Towers */}
          {DIRE_TOWERS.map((t) => {
            const up = isStanding(towerStatusDire, t.bit);
            return up ? (
              <g key={t.label} filter="url(#glow-dire)">
                <circle
                  cx={t.x}
                  cy={t.y}
                  r={2.55}
                  fill="#EF4444"
                  stroke="#180606"
                  strokeWidth={0.8}
                />
                <circle cx={t.x} cy={t.y} r={0.95} fill="#FEE2E2" />
              </g>
            ) : (
              <g key={t.label} opacity={0.58}>
                <circle
                  cx={t.x}
                  cy={t.y}
                  r={2.05}
                  fill="#0B0E14"
                  stroke="#475569"
                  strokeWidth={0.65}
                />
                <path
                  d={`M ${t.x - 1.1} ${t.y - 1.1} L ${t.x + 1.1} ${t.y + 1.1} M ${t.x + 1.1} ${t.y - 1.1} L ${t.x - 1.1} ${t.y + 1.1}`}
                  stroke="#94A3B8"
                  strokeWidth={0.65}
                  strokeLinecap="round"
                />
              </g>
            );
          })}

          {/* Radiant Ancient */}
          {radiantWin ? (
            <g filter="url(#glow-rad)">
              <polygon
                points="11.5,82.5 15.2,86.2 11.5,89.9 7.8,86.2"
                fill="#22C55E"
                stroke="#ECFDF5"
                strokeWidth={0.9}
              />
            </g>
          ) : (
            <g opacity={0.7}>
              <polygon
                points="11.5,82.8 14.9,86.2 11.5,89.6 8.1,86.2"
                fill="#111827"
                stroke="#64748B"
                strokeWidth={0.75}
              />
              <path
                d="M 9.8 84.5 L 13.2 87.9 M 13.2 84.5 L 9.8 87.9"
                stroke="#94A3B8"
                strokeWidth={0.85}
                strokeLinecap="round"
              />
            </g>
          )}

          {/* Dire Ancient */}
          {!radiantWin ? (
            <g filter="url(#glow-dire)">
              <polygon
                points="88.0,10.1 91.7,13.8 88.0,17.5 84.3,13.8"
                fill="#EF4444"
                stroke="#FEF2F2"
                strokeWidth={0.9}
              />
            </g>
          ) : (
            <g opacity={0.7}>
              <polygon
                points="88.0,10.4 91.4,13.8 88.0,17.2 84.6,13.8"
                fill="#111827"
                stroke="#64748B"
                strokeWidth={0.75}
              />
              <path
                d="M 86.3 12.1 L 89.7 15.5 M 89.7 12.1 L 86.3 15.5"
                stroke="#94A3B8"
                strokeWidth={0.85}
                strokeLinecap="round"
              />
            </g>
          )}
        </svg>
      </div>

      {/* Compact standing structure count */}
      <div className="flex items-center justify-center gap-4 text-[11px] font-semibold tabular-nums text-[#94A3B8]">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-[#22C55E] shadow-[0_0_8px_#22C55E]" />
          <span className="text-[#E2E8F0]">{radTowersUp}/11</span>
          <span className="text-[#64748B]">Towers</span>
        </span>
        <span className="text-white/15">|</span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-[#EF4444] shadow-[0_0_8px_#EF4444]" />
          <span className="text-[#E2E8F0]">{direTowersUp}/11</span>
          <span className="text-[#64748B]">Towers</span>
        </span>
      </div>
    </div>
  );
});
