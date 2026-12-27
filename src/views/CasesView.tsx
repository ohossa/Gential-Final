import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, CheckCircle2, Eye, EyeOff, RotateCcw } from 'lucide-react';
import { SourceNoteBanner, SubjectBadge } from '../components/Badges';
import { BANK } from '../lib/bank';
import { formatMarks, renderRichText } from '../lib/formatText';
import { navigate } from '../lib/router';
import type { CaseItem, ProgressStore } from '../types/bank';

export function CasesView({
  initialCaseId,
  progress,
  onGradePart,
}: {
  initialCaseId?: string;
  progress: ProgressStore;
  onGradePart: (caseId: string, partLabel: string, grade: 'got-it' | 'review') => void;
}) {
  const [poolFilter, setPoolFilter] = useState<'all' | 'official' | 'predicted'>('all');
  const [selectedId, setSelectedId] = useState<string | null>(initialCaseId ?? null);
  const [revealedParts, setRevealedParts] = useState<Record<string, boolean>>({});
  const [drafts, setDrafts] = useState<Record<string, string>>(() => {
    try {
      const raw = localStorage.getItem('ug1-case-drafts-v1');
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('ug1-case-drafts-v1', JSON.stringify(drafts));
    } catch {}
  }, [drafts]);

  useEffect(() => {
    setSelectedId(initialCaseId ?? null);
  }, [initialCaseId]);

  const visibleCases = useMemo(
    () =>
      BANK.cases.filter((c) => (poolFilter === 'all' ? true : c.pool === poolFilter)),
    [poolFilter],
  );

  const activeCase: CaseItem | undefined = selectedId
    ? BANK.cases.find((c) => c.id === selectedId)
    : undefined;

  if (selectedId && !activeCase) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold m-0 text-[var(--fg)]">Case not found</h1>
        <p className="text-sm text-[var(--fg-muted)] m-0">
          No clinical case matches <code className="text-[var(--fg)]">{selectedId}</code>.
        </p>
        <button
          type="button"
          onClick={() => {
            setSelectedId(null);
            navigate('#/cases');
          }}
          className="min-h-[44px] rounded-full bg-[var(--brand)] px-6 text-sm font-bold text-white cursor-pointer"
        >
          Back to All Cases
        </button>
      </div>
    );
  }

  if (activeCase) {
    const cp = progress.cases[activeCase.id];
    const allRevealed = activeCase.parts.every((p) => revealedParts[`${activeCase.id}:${p.label}`]);

    const toggleAll = () => {
      const next = { ...revealedParts };
      for (const p of activeCase.parts) {
        next[`${activeCase.id}:${p.label}`] = !allRevealed;
      }
      setRevealedParts(next);
    };

    const idx = BANK.cases.findIndex((c) => c.id === activeCase.id);
    const prevCase = idx > 0 ? BANK.cases[idx - 1] : null;
    const nextCase = idx < BANK.cases.length - 1 ? BANK.cases[idx + 1] : null;

    return (
      <div className="animate-view-enter mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              setSelectedId(null);
              navigate('#/cases');
            }}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--surface)] px-4 text-sm font-semibold text-[var(--fg)] cursor-pointer"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            All Cases
          </button>

          <button
            type="button"
            onClick={toggleAll}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--surface)] px-4 text-sm font-semibold text-[var(--fg)] cursor-pointer"
          >
            {allRevealed ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
            {allRevealed ? 'Hide All Parts' : 'Reveal All Parts'}
          </button>
        </div>

        <article className="content-card p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="rounded-full px-3 py-1 text-xs font-bold"
              style={{
                backgroundColor:
                  activeCase.pool === 'official'
                    ? 'var(--subj-clinical-soft)'
                    : 'var(--subj-predicted-soft)',
                color:
                  activeCase.pool === 'official'
                    ? 'var(--subj-clinical-text)'
                    : 'var(--subj-predicted-text)',
              }}
            >
              {activeCase.pool === 'official' ? 'Official PYQ Case' : 'Predicted Case'} ·{' '}
              {activeCase.code}
            </span>
            {activeCase.marksLabel && (
              <span className="rounded-full bg-[var(--surface-muted)] px-2.5 py-1 text-xs font-semibold text-[var(--fg-muted)]">
                {activeCase.marksLabel}
              </span>
            )}
            {activeCase.subjects.map((s) => (
              <SubjectBadge key={s} subjectId={s} short />
            ))}
            <span className="text-xs text-[var(--fg-muted)]">PDF p.{activeCase.sourcePage}</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--fg)] m-0 leading-tight">
            {activeCase.title}
          </h1>

          <SourceNoteBanner note={activeCase.sourceNote} />

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg)] p-4 sm:p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--fg-muted)] mb-1.5 m-0">
              Clinical Vignette
            </p>
            <p className="text-[15px] sm:text-base text-[var(--fg)] leading-relaxed m-0">
              {activeCase.vignette}
            </p>
          </div>

          <div className="space-y-4">
            {activeCase.parts.map((part) => {
              const key = `${activeCase.id}:${part.label}`;
              const isOpen = Boolean(revealedParts[key]);
              const grade = cp?.completedParts[part.label];

              return (
                <section
                  key={part.label}
                  className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg)]/60 p-4 sm:p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-[15px] font-bold text-[var(--fg)] m-0">
                      <span className="text-[var(--brand-text)] mr-1.5">Part {part.label}.</span>
                      {part.prompt}
                    </h2>
                    {formatMarks(part.marks) && (
                      <span className="rounded-full bg-[var(--warn-soft)] px-2.5 py-0.5 text-xs font-bold text-[var(--warn-text)] tabular-nums shrink-0">
                        {formatMarks(part.marks)}
                      </span>
                    )}
                  </div>

                  <textarea
                    rows={2}
                    aria-label={`Draft answer for Part ${part.label}`}
                    value={drafts[key] ?? ''}
                    onChange={(e) => setDrafts((d) => ({ ...d, [key]: e.target.value }))}
                    placeholder="Draft your answer before revealing…"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--fg)] placeholder:text-[var(--fg-muted)] outline-none focus:border-[var(--brand)] resize-y"
                  />

                  {!isOpen ? (
                    <button
                      type="button"
                      onClick={() => setRevealedParts((r) => ({ ...r, [key]: true }))}
                      className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[var(--fg)] px-4 text-xs font-bold text-[var(--bg)] cursor-pointer"
                    >
                      <Eye size={14} aria-hidden="true" />
                      Reveal Part {part.label}
                    </button>
                  ) : (
                    <div className="space-y-3">
                      <div className="rounded-xl border border-[var(--success-border)] bg-[var(--success-soft)] p-3.5 text-sm text-[var(--fg)] leading-relaxed space-y-1">
                        {part.answer.split('\n').map((line, i) => (
                          <p key={i} className="m-0">
                            {renderRichText(line)}
                          </p>
                        ))}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-[var(--fg-muted)] mr-1">
                          Self-grading
                        </span>
                        <button
                          type="button"
                          aria-pressed={grade === 'got-it'}
                          onClick={() => onGradePart(activeCase.id, part.label, 'got-it')}
                          className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3.5 text-xs font-bold cursor-pointer ${
                            grade === 'got-it'
                              ? 'bg-[var(--success)] text-white border-transparent'
                              : 'border-[var(--success-border)] bg-[var(--success-soft)] text-[var(--success-text)]'
                          }`}
                        >
                          <CheckCircle2 size={14} aria-hidden="true" />
                          Got It
                        </button>
                        <button
                          type="button"
                          aria-pressed={grade === 'review'}
                          onClick={() => onGradePart(activeCase.id, part.label, 'review')}
                          className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3.5 text-xs font-bold cursor-pointer ${
                            grade === 'review'
                              ? 'bg-[var(--warn)] text-white border-transparent'
                              : 'border-[var(--warn-border)] bg-[var(--warn-soft)] text-[var(--warn-text)]'
                          }`}
                        >
                          <RotateCcw size={13} aria-hidden="true" />
                          Needs Review
                        </button>
                      </div>
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        </article>

        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={!prevCase}
            onClick={() => {
              if (!prevCase) return;
              setSelectedId(prevCase.id);
              navigate(`#/cases/${encodeURIComponent(prevCase.id)}`);
            }}
            className="min-h-[44px] rounded-full border border-[var(--border-subtle)] bg-[var(--surface)] px-5 text-sm font-semibold text-[var(--fg)] disabled:opacity-40 cursor-pointer"
          >
            Previous Case
          </button>
          <button
            type="button"
            disabled={!nextCase}
            onClick={() => {
              if (!nextCase) return;
              setSelectedId(nextCase.id);
              navigate(`#/cases/${encodeURIComponent(nextCase.id)}`);
            }}
            className="min-h-[44px] rounded-full bg-[var(--fg)] px-5 text-sm font-bold text-[var(--bg)] disabled:opacity-40 cursor-pointer"
          >
            Next Case
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-view-enter mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--fg)] m-0">
            Integrated Clinical Cases
          </h1>
          <p className="mt-1.5 text-sm text-[var(--fg-muted)] m-0">
            8 Official PYQ Genital cases + 10 Predicted cross-subject cases (3 additional cases live inside Mock Forms A, B &amp; C).
          </p>
        </div>

        <div className="flex gap-1.5" role="group" aria-label="Filter case pool">
          {(
            [
              { id: 'all', label: 'All (18)' },
              { id: 'official', label: 'Official PYQ (8)' },
              { id: 'predicted', label: 'Predicted (10)' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={poolFilter === f.id}
              onClick={() => setPoolFilter(f.id)}
              className={`min-h-[40px] rounded-full px-3.5 text-xs font-semibold cursor-pointer ${
                poolFilter === f.id
                  ? 'bg-[var(--fg)] text-[var(--bg)]'
                  : 'border border-[var(--border-subtle)] bg-[var(--surface)] text-[var(--fg-muted)]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {visibleCases.map((c) => {
          const cp = progress.cases[c.id];
          const doneParts = cp ? Object.keys(cp.completedParts).length : 0;
          const gotParts = cp
            ? Object.values(cp.completedParts).filter((v) => v === 'got-it').length
            : 0;
          const isDone = doneParts >= c.parts.length;

          return (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                setSelectedId(c.id);
                navigate(`#/cases/${encodeURIComponent(c.id)}`);
              }}
              className="content-card-interactive p-5 text-left flex flex-col justify-between gap-4 cursor-pointer"
            >
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className="rounded-full px-2.5 py-0.5 text-xs font-bold"
                      style={{
                        backgroundColor:
                          c.pool === 'official'
                            ? 'var(--subj-clinical-soft)'
                            : 'var(--subj-predicted-soft)',
                        color:
                          c.pool === 'official'
                            ? 'var(--subj-clinical-text)'
                            : 'var(--subj-predicted-text)',
                      }}
                    >
                      {c.code}
                    </span>
                    {c.marksLabel && (
                      <span className="text-xs font-semibold text-[var(--fg-muted)]">
                        {c.marksLabel}
                      </span>
                    )}
                  </div>
                  {isDone && (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[var(--success-text)]">
                      <CheckCircle2 size={14} aria-hidden="true" />
                      Done
                    </span>
                  )}
                </div>

                <h2 className="text-[17px] font-bold text-[var(--fg)] m-0 leading-snug">
                  {c.title}
                </h2>
                <p className="text-sm text-[var(--fg-muted)] line-clamp-2 m-0 leading-relaxed">
                  {c.vignette}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--border-subtle)]">
                <div className="flex flex-wrap gap-1.5">
                  {c.subjects.map((s) => (
                    <SubjectBadge key={s} subjectId={s} short />
                  ))}
                </div>
                <span className="text-xs font-semibold tabular-nums text-[var(--fg-muted)]">
                  {doneParts}/{c.parts.length} parts{gotParts > 0 ? ` · ${gotParts} ok` : ''}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
