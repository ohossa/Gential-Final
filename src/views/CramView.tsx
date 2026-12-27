import { useEffect, useMemo, useState } from 'react';
import { ChevronDown, Eye, EyeOff, Printer } from 'lucide-react';
import { SourceNoteBanner, StarRating, SubjectBadge } from '../components/Badges';
import { ALL_STUDY_ITEMS, BANK } from '../lib/bank';
import { formatMarks, renderRichText } from '../lib/formatText';

export function CramView() {
  const [subject, setSubject] = useState('pathology');
  const [kind, setKind] = useState<'all' | 'mcq' | 'essay'>('essay');
  const [minStars, setMinStars] = useState<0 | 3 | 4>(0);
  const [showAllAnswers, setShowAllAnswers] = useState(true);
  const [openIds, setOpenIds] = useState<Record<string, boolean>>({});
  const [limit, setLimit] = useState(60);
  const [isPrinting, setIsPrinting] = useState(false);

  useEffect(() => {
    const onBefore = () => setIsPrinting(true);
    const onAfter = () => setIsPrinting(false);
    window.addEventListener('beforeprint', onBefore);
    window.addEventListener('afterprint', onAfter);
    return () => {
      window.removeEventListener('beforeprint', onBefore);
      window.removeEventListener('afterprint', onAfter);
    };
  }, []);

  const items = useMemo(() => {
    return ALL_STUDY_ITEMS.filter((item) => {
      if (subject !== 'all' && item.subject !== subject) return false;
      if (kind !== 'all' && item.type !== kind) return false;
      if (minStars > 0 && item.stars < minStars) return false;
      return true;
    });
  }, [subject, kind, minStars]);

  const visible = isPrinting ? items : items.slice(0, limit);

  return (
    <div className="animate-view-enter mx-auto max-w-5xl px-4 py-8 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 no-print">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--fg)] m-0">
            Rapid Cram &amp; Print Sheet
          </h1>
          <p className="mt-1 text-sm text-[var(--fg-muted)] m-0">
            Scan high-yield questions and structured model answers quickly, or print clean study sheets.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setShowAllAnswers((v) => !v);
              setOpenIds({});
            }}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--surface)] px-4 text-sm font-semibold text-[var(--fg)] cursor-pointer"
          >
            {showAllAnswers ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
            {showAllAnswers ? 'Hide Answers' : 'Show Answers'}
          </button>
          <button
            type="button"
            onClick={() => {
              setIsPrinting(true);
              requestAnimationFrame(() => window.print());
            }}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[var(--fg)] px-4 text-sm font-semibold text-[var(--bg)] cursor-pointer"
          >
            <Printer size={15} aria-hidden="true" />
            Print
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="content-card p-4 flex flex-wrap items-center gap-3 no-print">
        <div className="relative inline-flex h-[42px] items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg)] pl-4 pr-3 text-sm font-semibold text-[var(--fg)] transition hover:border-[var(--border-strong)] has-[select:focus-visible]:outline has-[select:focus-visible]:outline-[2.5px] has-[select:focus-visible]:outline-[var(--focus-ring)] has-[select:focus-visible]:outline-offset-2">
          <label htmlFor="cram-subject" className="visually-hidden">
            Subject
          </label>
          <span aria-hidden="true" className="leading-none whitespace-nowrap">
            {subject === 'all'
              ? 'All Subjects'
              : subject === 'predicted'
                ? 'Predicted Pool'
                : (() => {
                    const s = BANK.subjects.find((x) => x.id === subject);
                    return s ? `${s.name} (${s.marks}M)` : subject;
                  })()}
          </span>
          <ChevronDown size={16} aria-hidden="true" className="shrink-0 text-[var(--fg-muted)]" />
          <select
            id="cram-subject"
            value={subject}
            onChange={(e) => {
              setSubject(e.target.value);
              setLimit(60);
            }}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          >
            <option value="all">All Subjects</option>
            {BANK.subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.marks}M)
              </option>
            ))}
            <option value="predicted">Predicted Pool</option>
          </select>
        </div>

        <div className="flex gap-1.5" role="group" aria-label="Question type">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'essay', label: 'Essays' },
              { id: 'mcq', label: 'MCQs' },
            ] as const
          ).map((k) => (
            <button
              key={k.id}
              type="button"
              aria-pressed={kind === k.id}
              onClick={() => setKind(k.id)}
              className={`min-h-[40px] rounded-full px-3.5 text-xs font-semibold cursor-pointer ${
                kind === k.id
                  ? 'bg-[var(--brand)] text-white'
                  : 'border border-[var(--border-subtle)] bg-[var(--bg)] text-[var(--fg-muted)]'
              }`}
            >
              {k.label}
            </button>
          ))}
        </div>

        <div className="flex gap-1.5" role="group" aria-label="Yield filter">
          {([0, 3, 4] as const).map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={minStars === s}
              onClick={() => setMinStars(s)}
              className={`min-h-[40px] rounded-full px-3 text-xs font-semibold cursor-pointer ${
                minStars === s
                  ? 'bg-[var(--warn-soft)] text-[var(--warn-text)] border border-[var(--warn-border)]'
                  : 'border border-[var(--border-subtle)] bg-[var(--bg)] text-[var(--fg-muted)]'
              }`}
            >
              {s === 0 ? 'Any Yield' : `★${s}+`}
            </button>
          ))}
        </div>

        <span className="ml-auto text-xs font-bold tabular-nums text-[var(--fg-muted)]">
          {items.length} items
        </span>
      </div>

      {/* Print Heading */}
      <div className="hidden print:block pb-2 border-b border-gray-300">
        <h1 className="text-xl font-bold m-0">
          FINAL UROGENITAL 1 —{' '}
          {subject === 'all'
            ? 'All Subjects'
            : subject === 'predicted'
              ? 'Predicted Training Pool'
              : (BANK.subjects.find((s) => s.id === subject)?.name ?? subject)}{' '}
          ({items.length} items)
        </h1>
      </div>

      {/* List */}
      <div className="space-y-3">
        {visible.map((item) => {
          const shown = showAllAnswers || Boolean(openIds[item.id]);
          return (
            <article key={item.id} className="content-card p-4 sm:p-5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <SubjectBadge subjectId={item.subject} short />
                  <span className="text-xs font-bold tabular-nums text-[var(--fg-muted)]">
                    {item.code}
                  </span>
                  <span className="text-xs text-[var(--fg-muted)]">{item.topic}</span>
                  <StarRating stars={item.stars} />
                </div>
                <div className="flex items-center gap-2">
                  {item.type === 'essay' && formatMarks(item.marks) && (
                    <span className="rounded-full bg-[var(--warn-soft)] px-2.5 py-0.5 text-xs font-bold text-[var(--warn-text)] tabular-nums">
                      {formatMarks(item.marks)}
                    </span>
                  )}
                  {!showAllAnswers && (
                    <button
                      type="button"
                      onClick={() =>
                        setOpenIds((m) => ({ ...m, [item.id]: !m[item.id] }))
                      }
                      className="no-print min-h-[40px] rounded-full border border-[var(--border-subtle)] px-3.5 text-xs font-semibold cursor-pointer"
                    >
                      {shown ? 'Hide' : 'Show'}
                    </button>
                  )}
                </div>
              </div>

              <h2 className="text-[15px] font-bold text-[var(--fg)] m-0 leading-snug">
                {renderRichText(item.question)}
              </h2>

              <SourceNoteBanner note={item.sourceNote} />

              {item.type === 'mcq' && !shown && (
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-xs text-[var(--fg-muted)] list-none p-0 m-0">
                  {item.options.map((opt, idx) => (
                    <li key={idx} className="rounded-lg bg-[var(--bg)] px-2.5 py-1.5">
                      <strong className="text-[var(--fg)]">{['A', 'B', 'C', 'D', 'E'][idx]}.</strong> {opt}
                    </li>
                  ))}
                </ul>
              )}

              {shown && item.type === 'mcq' && (
                <div className="rounded-xl bg-[var(--success-soft)] border border-[var(--success-border)] px-3.5 py-2.5 text-sm space-y-0.5">
                  <p className="m-0 font-bold text-[var(--success-text)]">
                    {item.correctAnswer}: {item.answerLabel}
                  </p>
                  <p className="m-0 text-[var(--fg)]">{item.explanation}</p>
                </div>
              )}

              {shown && item.type === 'essay' && (
                <ul className="rounded-xl bg-[var(--surface-muted)]/60 pl-7 pr-4 py-2.5 text-sm text-[var(--fg)] space-y-1 m-0 leading-relaxed">
                  {item.answerPoints.map((pt, i) => (
                    <li key={i}>{renderRichText(pt)}</li>
                  ))}
                </ul>
              )}
            </article>
          );
        })}

        {!isPrinting && items.length > limit && (
          <div className="text-center pt-2 no-print">
            <button
              type="button"
              onClick={() => setLimit((l) => l + 80)}
              className="min-h-[46px] rounded-full border border-[var(--border-subtle)] bg-[var(--surface)] px-6 text-sm font-semibold text-[var(--fg)] cursor-pointer"
            >
              Load More ({items.length - limit} remaining)
            </button>
          </div>
        )}

        {items.length === 0 && (
          <p className="text-center py-12 text-sm text-[var(--fg-muted)]">
            No items match those filters.
          </p>
        )}
      </div>
    </div>
  );
}
