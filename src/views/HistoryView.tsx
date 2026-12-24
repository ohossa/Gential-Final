import { Clock, RotateCcw } from 'lucide-react';
import { SubjectBadge } from '../components/Badges';
import { formatDuration, formatRelativeDate } from '../lib/formatText';
import { navigate } from '../lib/router';
import type { ProgressStore } from '../types/bank';

export function HistoryView({
  progress,
  onRetryMissed,
}: {
  progress: ProgressStore;
  onRetryMissed: (missedIds: string[], title: string) => void;
}) {
  const entries = progress.history;

  return (
    <div className="animate-view-enter mx-auto max-w-4xl px-4 py-8 sm:px-6 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[var(--fg)] m-0">
          Study History
        </h1>
        <p className="mt-1 text-sm text-[var(--fg-muted)] m-0">
          Your completed practice sessions and simulated mock exams saved on this device.
        </p>
      </div>

      {entries.length === 0 ? (
        <div className="content-card p-10 text-center space-y-3">
          <p className="text-base font-semibold text-[var(--fg)] m-0">
            No completed sessions yet.
          </p>
          <p className="text-sm text-[var(--fg-muted)] m-0">
            Finish any subject set or mock exam to track your scores here.
          </p>
          <button
            type="button"
            onClick={() => navigate('#/')}
            className="mt-2 min-h-[44px] rounded-full bg-[var(--brand)] px-6 text-sm font-bold text-white cursor-pointer"
          >
            Pick a Subject
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {entries.map((h) => (
            <article
              key={h.id}
              className="content-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  {h.subjectId ? (
                    <SubjectBadge subjectId={h.subjectId} short />
                  ) : h.kind === 'mock' ? (
                    <SubjectBadge subjectId="mock" short />
                  ) : null}
                  <span className="text-xs text-[var(--fg-muted)]">
                    {formatRelativeDate(h.completedAt)}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs text-[var(--fg-muted)] tabular-nums">
                    <Clock size={12} aria-hidden="true" />
                    {formatDuration(h.durationSeconds)}
                  </span>
                </div>
                <h2 className="text-base font-bold text-[var(--fg)] m-0">{h.title}</h2>
                <p className="text-xs text-[var(--fg-muted)] m-0">{h.subtitle}</p>
              </div>

              <div className="flex items-center gap-4 shrink-0">
                <div className="text-right tabular-nums">
                  <div
                    className="font-heading text-2xl font-bold leading-none"
                    style={{
                      color:
                        h.percent >= 75
                          ? 'var(--success-text)'
                          : h.percent >= 50
                            ? 'var(--warn-text)'
                            : 'var(--danger-text)',
                    }}
                  >
                    {h.percent}%
                  </div>
                  <div className="mt-1 text-xs text-[var(--fg-muted)]">
                    {h.score}/{h.total}
                  </div>
                </div>

                {h.missedIds && h.missedIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onRetryMissed(h.missedIds!, `Retry: ${h.title}`)}
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg)] px-3.5 text-xs font-semibold text-[var(--fg)] hover:border-[var(--border-strong)] cursor-pointer"
                  >
                    <RotateCcw size={13} aria-hidden="true" />
                    Retry ({h.missedIds.length})
                  </button>
                )}
                {h.kind === 'mock' && h.mockForm && (
                  <button
                    type="button"
                    onClick={() => navigate(`#/mock/${h.mockForm!.toLowerCase()}`)}
                    className="min-h-[42px] rounded-full border border-[var(--border-subtle)] bg-[var(--bg)] px-3.5 text-xs font-semibold text-[var(--fg)] cursor-pointer"
                  >
                    Open
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
