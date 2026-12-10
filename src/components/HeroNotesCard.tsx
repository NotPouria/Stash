import { useState } from 'react';
import { ChevronDown, ChevronUp, StickyNote, Trash2 } from 'lucide-react';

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
  const [expanded, setExpanded] = useState(false);
  const hasContent = note.trim().length > 0;

  return (
    <section className="rounded-2xl bg-[#111318] border border-white/[0.08] overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        className="w-full px-3.5 py-3 flex items-center justify-between gap-2 text-left active:bg-white/[0.03] transition"
      >
        <div className="flex items-center gap-2 min-w-0">
          <StickyNote
            className={`w-4 h-4 shrink-0 ${
              hasContent ? 'text-[#E5B552]' : 'text-[#98A2B3]'
            }`}
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#F4F6FA]">
                My Notes
              </span>
              {hasContent && (
                <span className="px-1.5 py-0.5 rounded bg-[#E5B552]/15 text-[#F6D588] text-[10px] font-semibold">
                  Saved
                </span>
              )}
            </div>
            {!expanded && (
              <p className="text-[11px] text-[#98A2B3] truncate mt-0.5">
                {hasContent
                  ? note.trim()
                  : `Add matchup reminders or custom tweaks for ${heroName}...`}
              </p>
            )}
          </div>
        </div>

        <span className="text-[#98A2B3] shrink-0">
          {expanded ? (
            <ChevronUp className="w-4 h-4" />
          ) : (
            <ChevronDown className="w-4 h-4" />
          )}
        </span>
      </button>

      {expanded && (
        <div className="px-3.5 pb-3.5 pt-1 border-t border-white/[0.06] space-y-2">
          <textarea
            value={note}
            onChange={(e) => onChangeNote(e.target.value)}
            rows={4}
            placeholder={`Write matchup notes, lane counters, or item reminders for ${heroName}...`}
            aria-label={`Personal notes for ${heroName}`}
            className="w-full rounded-xl bg-[#080A0F] border border-white/[0.09] px-3 py-2.5 text-sm text-[#F4F6FA] placeholder-[#6B7485] focus:outline-none focus:border-[#E5B552]/70 focus:ring-1 focus:ring-[#E5B552]/40 resize-y"
          />

          <div className="flex items-center justify-between text-[11px]">
            <span className="text-[#98A2B3]">
              {hasContent
                ? 'Auto-saved to device storage'
                : 'Notes save automatically on this device'}
            </span>
            {hasContent && (
              <button
                type="button"
                onClick={() => onChangeNote('')}
                className="inline-flex items-center gap-1 text-[#E05246] hover:underline font-medium"
              >
                <Trash2 className="w-3 h-3" />
                Clear
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
