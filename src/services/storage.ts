import type { BuildsDataset, HeroNotesMap, NotesBackupPayload } from '../types/builds';

const NOTES_STORAGE_KEY = 'stash:v1:notes';
const BUILDS_CACHE_KEY = 'stash:v1:cached-builds';

function safeGetItem(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSetItem(key: string, value: string): boolean {
  try {
    window.localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

export function loadAllNotes(): HeroNotesMap {
  const raw = safeGetItem(NOTES_STORAGE_KEY);
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const result: HeroNotesMap = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === 'string' && v.length > 0) {
        result[String(k)] = v;
      }
    }
    return result;
  } catch {
    return {};
  }
}

export function getHeroNote(heroId: number): string {
  const notes = loadAllNotes();
  return notes[String(heroId)] ?? '';
}

export function saveHeroNote(heroId: number, noteText: string): HeroNotesMap {
  const notes = loadAllNotes();
  const key = String(heroId);
  if (noteText.trim().length === 0) {
    delete notes[key];
  } else {
    notes[key] = noteText;
  }
  safeSetItem(NOTES_STORAGE_KEY, JSON.stringify(notes));
  return notes;
}

export function exportNotesBackup(): NotesBackupPayload {
  return {
    app: 'Stash',
    version: 1,
    exportedAt: new Date().toISOString(),
    notes: loadAllNotes(),
  };
}

export function importNotesBackup(rawJson: string): {
  importedCount: number;
  totalCount: number;
  notes: HeroNotesMap;
} {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error('Invalid JSON file. Please select a valid Stash backup.');
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Invalid backup structure.');
  }

  const record = parsed as Record<string, unknown>;
  let incomingNotes: Record<string, unknown> | null = null;

  if (record.app === 'Stash' && record.notes && typeof record.notes === 'object' && !Array.isArray(record.notes)) {
    incomingNotes = record.notes as Record<string, unknown>;
  } else if (!('app' in record)) {
    incomingNotes = record;
  }

  if (!incomingNotes) {
    throw new Error('Could not find a valid notes dictionary in this backup.');
  }

  const existing = loadAllNotes();
  let importedCount = 0;

  for (const [k, v] of Object.entries(incomingNotes)) {
    if (/^\d+$/.test(k) && typeof v === 'string' && v.trim().length > 0) {
      existing[k] = v;
      importedCount += 1;
    }
  }

  safeSetItem(NOTES_STORAGE_KEY, JSON.stringify(existing));
  return {
    importedCount,
    totalCount: Object.keys(existing).length,
    notes: existing,
  };
}

export function loadCachedBuilds(): BuildsDataset | null {
  const raw = safeGetItem(BUILDS_CACHE_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as BuildsDataset;
    if (parsed && Array.isArray(parsed.heroes) && parsed.heroes.length > 0) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveCachedBuilds(dataset: BuildsDataset): void {
  safeSetItem(BUILDS_CACHE_KEY, JSON.stringify(dataset));
}
