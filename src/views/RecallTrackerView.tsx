import { useState } from 'react';
import { ArrowRight, Eye, EyeOff, Info } from 'lucide-react';
import { SubjectBadge } from '../components/Badges';
import { BANK } from '../lib/bank';
import { navigate } from '../lib/router';

export function RecallTrackerView() {
  const [revealAll, setRevealAll] = useState(true);
  const [revealed, setRevealed] = useState<Record<number, boolean>>({});

  return (
    <div className="animate-view-enter mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--fg)] m-0">
            2019 Paper 2 Recall Tracker
          </h1>
          <p className="mt-1.5 text-sm text-[var(--fg-muted)] m-0 max-w-2xl">
            All 22 recalled questions from Final UG 2019 First Session — linked directly to the exact verified question in the bank.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setRevealAll((r) => !r);
            setRevealed({});
          }}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--surface)] px-4 text-sm font-semibold text-[var(--fg)] cursor-pointer"
        >
          {revealAll ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
          {revealAll ? 'Hide Answers (Quiz Mode)' : 'Show All Answers'}
        </button>
      </div>

      <div className="content-card overflow-hidden">
        <table className="block md:table w-full text-left border-collapse text-sm">
          <caption className="visually-hidden">
            Final UG 2019 First Session Recall Tracker — 22 Genital System items
          </caption>
          <thead className="hidden md:table-header-group">
            <tr className="border-b border-[var(--border-subtle)] bg-[var(--surface-muted)]/60 text-xs uppercase tracking-wider text-[var(--fg-muted)]">
              <th scope="col" className="px-4 py-3 font-bold">#</th>
              <th scope="col" className="px-4 py-3 font-bold">Question Focus</th>
              <th scope="col" className="px-4 py-3 font-bold">Official Answer</th>
              <th scope="col" className="px-4 py-3 font-bold">Verified Location</th>
            </tr>
          </thead>
          <tbody className="block md:table-row-group">
            {BANK.recallTracker.map((row) => {
              const isShown = revealAll || Boolean(revealed[row.number]);
              return (
                <tr
                  key={row.number}
                  className="block md:table-row border-b border-[var(--border-subtle)] last:border-b-0 p-4 md:p-0 hover:bg-[var(--surface-hover)]/50 transition"
                >
                  <td className="inline-block md:table-cell md:px-4 md:py-3.5 pr-2 font-heading font-bold tabular-nums text-[var(--fg-muted)] align-top">
                    <span className="md:hidden">#</span>
                    {row.number}
                  </td>
                  <td className="inline md:table-cell md:px-4 md:py-3.5 text-[var(--fg)] font-medium align-top">
                    {row.focus}
                    {row.mappingCorrected && row.mappingNote && (
                      <span className="mt-1.5 flex items-start gap-1 text-[11px] font-medium text-[var(--warn-text)]">
                        <Info size={12} className="mt-0.5 shrink-0" aria-hidden="true" />
                        <span>{row.mappingNote}</span>
                      </span>
                    )}
                  </td>
                  <td className="flex flex-wrap items-center justify-between gap-2 pt-3 md:pt-3.5 md:table-cell md:px-4 md:py-3.5 align-top">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)] md:hidden">
                      Answer
                    </span>
                    {isShown ? (
                      <span className="font-semibold text-[var(--brand-text)]">
                        {row.officialAnswer}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          setRevealed((r) => ({ ...r, [row.number]: true }))
                        }
                        className="min-h-[40px] rounded-full border border-[var(--border-subtle)] bg-[var(--bg)] px-3.5 text-xs font-semibold text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
                      >
                        Reveal
                      </button>
                    )}
                  </td>
                  <td className="block pt-2.5 md:pt-3.5 md:table-cell md:px-4 md:py-3.5 align-top whitespace-nowrap">
                    {row.verifiedQuestionId && (
                      <button
                        type="button"
                        onClick={() =>
                          navigate(`#/item/${encodeURIComponent(row.verifiedQuestionId!)}`)
                        }
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg)] px-3 text-xs font-semibold text-[var(--fg)] hover:border-[var(--border-strong)] cursor-pointer"
                      >
                        {row.verifiedSubject && (
                          <SubjectBadge subjectId={row.verifiedSubject} short />
                        )}
                        <span className="tabular-nums">{row.verifiedCode}</span>
                        <ArrowRight size={12} aria-hidden="true" />
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
