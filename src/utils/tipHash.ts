export function normalizeTipKey(text: string): string {
  return String(text ?? '').replace(/\s+/g, ' ').trim();
}

/**
 * Deterministic 64-bit dual-FNV-1a hash matching scripts/translate-tips.mjs.
 * Lets the app look up Persian translations for any guide tip synchronously in <0.01ms.
 */
export function hashTip(text: string): string {
  const s = normalizeTipKey(text);
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < s.length; i += 1) {
    const c = s.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return (
    (h1 >>> 0).toString(16).padStart(8, '0') +
    (h2 >>> 0).toString(16).padStart(8, '0')
  );
}
