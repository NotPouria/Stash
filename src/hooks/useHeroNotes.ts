import { useCallback, useState } from 'react';
import {
  exportNotesBackup,
  importNotesBackup,
  loadAllNotes,
  saveHeroNote,
} from '../services/storage';
import type { HeroNotesMap } from '../types/builds';

export function useHeroNotes() {
  const [notes, setNotes] = useState<HeroNotesMap>(() => loadAllNotes());

  const getNote = useCallback(
    (heroId: number): string => notes[String(heroId)] ?? '',
    [notes],
  );

  const updateNote = useCallback((heroId: number, text: string) => {
    const next = saveHeroNote(heroId, text);
    setNotes({ ...next });
  }, []);

  const exportBackup = useCallback(() => {
    const payload = exportNotesBackup();
    const json = JSON.stringify(payload, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const stamp = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `stash-notes-backup-${stamp}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    return Object.keys(payload.notes).length;
  }, []);

  const importBackup = useCallback((rawJson: string) => {
    const result = importNotesBackup(rawJson);
    setNotes({ ...result.notes });
    return result;
  }, []);

  return {
    notes,
    noteCount: Object.keys(notes).length,
    getNote,
    updateNote,
    exportBackup,
    importBackup,
  };
}
