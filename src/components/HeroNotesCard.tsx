import { useState } from 'react';
import { ChevronDown, ChevronUp, StickyNote, Trash2 } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';

interface HeroNotesCardProps {
  heroName: string;
  note: string;
  onChangeNote: (text: string) => void;
}

export function HeroNotesCard({
  heroName,
  note,
  onChangeNote,
}: HeroNotesCardProps) {
  const { t } = useI18n();
  const [expanded, setExpanded] = useState(false);
  const hasContent = note.trim().length > 0;

  return (
    <section className="rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] stash-card-shadow overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        className="w-full px-3 py-2.5 flex items-center justify-between gap-2 text-start hover:bg-[var(--bg-elevated)] transition"
      >
        <div className="flex items-center gap-2 min-w-0">
          <StickyNote
            className={`w-4 h-4 shrink-0 ${
              hasContent ? 'text-[var(--accent)]' : 'text-[var(--text-secondary)]'
            }`}
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
                {t.myNotesTitle}
              </span>
              {hasContent && (
                <span className="px-1.5 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent-text)] text-[10px] font-semibold">
                  {t.notesSavedBadge}
                </span>
              )}
            </div>
            {!expanded && (
              <p className="text-[11px] text-[var(--text-secondary)] truncate mt-0.5">
                {hasContent
                  ? note.trim()
                  : t.notesCollapsedPlaceholder(heroName)}
              </p>
            )}
          </div>
        </div>

        <span className="text-[var(--text-secondary)] shrink-0">
          {expanded ? (
            <ChevronUp className="w-4 h-4" />
          ) : (
            <ChevronDown className="w-4 h-4" />
          )}
        </span>
      </button>

      {expanded && (
        <div className="px-3 pb-3 pt-2 border-t border-[var(--border-subtle)] space-y-2">
          <textarea
            value={note}
            onChange={(e) => onChangeNote(e.target.value)}
            rows={4}
            placeholder={t.notesTextareaPlaceholder(heroName)}
            aria-label={t.notesTextareaAria(heroName)}
            className="w-full rounded-lg bg-[var(--bg-inset)] border border-[var(--border-strong)] px-3 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-border)] focus:ring-1 focus:ring-[var(--accent-soft)] resize-y"
          />

          <div className="flex items-center justify-between text-[11px]">
            <span className="text-[var(--text-secondary)]">
              {hasContent ? t.notesAutoSaved : t.notesAutoSaveHint}
            </span>
            {hasContent && (
              <button
                type="button"
                onClick={() => onChangeNote('')}
                className="inline-flex items-center gap-1 text-[var(--loss)] hover:underline font-medium"
              >
                <Trash2 className="w-3 h-3" />
                {t.clearNote}
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
