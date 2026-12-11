import type { PositionId, PrimaryAttribute } from '../types/builds';

export const POSITION_META: Record<PositionId, { label: string; shortLabel: string; tag: string }> = {
  1: { label: 'Carry', shortLabel: 'Pos 1', tag: 'P1' },
  2: { label: 'Mid', shortLabel: 'Pos 2', tag: 'P2' },
  3: { label: 'Offlane', shortLabel: 'Pos 3', tag: 'P3' },
  4: { label: 'Soft Sup', shortLabel: 'Pos 4', tag: 'P4' },
  5: { label: 'Hard Sup', shortLabel: 'Pos 5', tag: 'P5' },
};

export const ATTRIBUTE_META: Record<
  PrimaryAttribute,
  { label: string; short: string; colorClass: string; badgeClass: string }
> = {
  str: {
    label: 'Strength',
    short: 'STR',
    colorClass: 'text-[#F06454]',
    badgeClass: 'bg-[#F06454]/15 text-[#F06454] border-[#F06454]/30',
  },
  agi: {
    label: 'Agility',
    short: 'AGI',
    colorClass: 'text-[#4ADE80]',
    badgeClass: 'bg-[#4ADE80]/15 text-[#4ADE80] border-[#4ADE80]/30',
  },
  int: {
    label: 'Intelligence',
    short: 'INT',
    colorClass: 'text-[#38BDF8]',
    badgeClass: 'bg-[#38BDF8]/15 text-[#38BDF8] border-[#38BDF8]/30',
  },
  all: {
    label: 'Universal',
    short: 'UNI',
    colorClass: 'text-[#E5B552]',
    badgeClass: 'bg-[#E5B552]/15 text-[#E5B552] border-[#E5B552]/30',
  },
};

export function formatGold(cost: number): string {
  return cost.toLocaleString('en-US');
}

export function formatCompactCount(count: number): string {
  if (count >= 100_000) return `${Math.round(count / 1000)}k`;
  if (count >= 10_000) return `${(count / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  if (count >= 1_000) return `${(count / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  return count.toLocaleString('en-US');
}

export function formatPct(value: number): string {
  return `${value.toFixed(1).replace(/\.0$/, '')}%`;
}

export function formatRelativeTime(isoString: string): string {
  const ts = Date.parse(isoString);
  if (Number.isNaN(ts)) return 'Unknown';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 14) return `${diffDay}d ago`;
  return new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function formatExactTimestamp(isoString: string): string {
  const ts = Date.parse(isoString);
  if (Number.isNaN(ts)) return isoString;
  return new Date(ts).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
