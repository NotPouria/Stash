import { useCallback, useState } from 'react';
import { Share } from '@capacitor/share';
import { isNativeApp } from '../services/native';
import {
  exportNotesBackup,
  importNotesBackup,
  loadAllNotes,
  saveHeroNote,
} from '../services/storage';
import type { HeroNotesMap } from '../types/builds';

export interface ExportBackupResult {
  count: number;
  method: 'download' | 'share' | 'clipboard';
}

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

  const exportBackup = useCallback(async (): Promise<ExportBackupResult> => {
    const payload = exportNotesBackup();
    const count = Object.keys(payload.notes).length;
    const json = JSON.stringify(payload, null, 2);

    if (isNativeApp()) {
      try {
        await Share.share({
          title: 'Stash Notes Backup',
          text: json,
          dialogTitle: 'Export Stash Notes Backup',
        });
        return { count, method: 'share' };
      } catch (err) {
        const msg = err instanceof Error ? err.message.toLowerCase() : '';
        if (msg.includes('cancel')) {
          return { count, method: 'share' };
        }
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(json);
          return { count, method: 'clipboard' };
        }
        throw err;
      }
    }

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
    return { count, method: 'download' };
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
