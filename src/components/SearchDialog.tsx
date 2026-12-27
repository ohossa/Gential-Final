import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, ChevronDown, Search, X } from 'lucide-react';
import { BANK, searchBank, type SearchResult } from '../lib/bank';
import { navigate } from '../lib/router';
import { SubjectBadge, StarRating } from './Badges';

const KINDS: { id: string; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'mcq', label: 'MCQs' },
  { id: 'essay', label: 'Essays' },
  { id: 'case', label: 'Cases' },
  { id: 'mock', label: 'Mocks' },
];

export function SearchDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const activeItemRef = useRef<HTMLButtonElement>(null);
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState('all');
  const [subject, setSubject] = useState('all');
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open) {
      if (!dialog.open) dialog.showModal();
      const t = window.setTimeout(() => inputRef.current?.focus(), 20);
      return () => window.clearTimeout(t);
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  const results = useMemo(() => searchBank(query, subject, kind), [query, subject, kind]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query, subject, kind]);

  useEffect(() => {
    activeItemRef.current?.scrollIntoView({ block: 'nearest' });
  }, [activeIdx]);

  const openResult = (r: SearchResult) => {
    onClose();
    navigate(r.route);
  };

  return (
    <dialog
      ref={ref}
      className="app-dialog"
      aria-label="Search questions, cases, and mock exams"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <div className="flex flex-col max-h-[82dvh]">
        <div className="flex items-center gap-3 border-b border-[var(--border-subtle)] px-4 py-3">
          <Search size={18} className="shrink-0 text-[var(--fg-muted)]" aria-hidden="true" />
          <label htmlFor="global-search-input" className="visually-hidden">
            Search all 1,030 questions, cases, and mock exams
          </label>
          <input
            ref={inputRef}
            id="global-search-input"
            type="text"
            role="searchbox"
            enterKeyHint="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.preventDefault();
                onClose();
              } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveIdx((i) => Math.min(results.length - 1, i + 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveIdx((i) => Math.max(0, i - 1));
              } else if (e.key === 'Enter' && results[activeIdx]) {
                e.preventDefault();
                openResult(results[activeIdx]);
              }
            }}
            placeholder="Search terms, drugs, tumors, organisms, Q codes…"
            className="w-full bg-transparent text-[15px] text-[var(--fg)] placeholder:text-[var(--fg-muted)] outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[var(--fg-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--fg)] cursor-pointer"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-4 py-2.5 bg-[var(--surface-muted)]/40">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by question type">
            {KINDS.map((k) => {
              const active = kind === k.id;
              return (
                <button
                  key={k.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setKind(k.id)}
                  className={`min-h-[38px] rounded-full px-3 text-xs font-semibold transition cursor-pointer ${
                    active
                      ? 'bg-[var(--fg)] text-[var(--bg)]'
                      : 'bg-[var(--surface)] text-[var(--fg-muted)] border border-[var(--border-subtle)] hover:text-[var(--fg)]'
                  }`}
                >
                  {k.label}
                </button>
              );
            })}
          </div>
          <div className="relative inline-flex h-[38px] items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--surface)] pl-3.5 pr-2.5 text-xs font-semibold text-[var(--fg)] transition hover:border-[var(--border-strong)] has-[select:focus-visible]:outline has-[select:focus-visible]:outline-[2.5px] has-[select:focus-visible]:outline-[var(--focus-ring)] has-[select:focus-visible]:outline-offset-2">
            <label className="visually-hidden" htmlFor="search-subject-filter">
              Filter by subject
            </label>
            <span aria-hidden="true" className="leading-none whitespace-nowrap">
              {subject === 'all'
                ? 'All Subjects'
                : subject === 'predicted'
                  ? 'Predicted Pool'
                  : (BANK.subjects.find((s) => s.id === subject)?.name ?? subject)}
            </span>
            <ChevronDown size={14} aria-hidden="true" className="shrink-0 text-[var(--fg-muted)]" />
            <select
              id="search-subject-filter"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            >
              <option value="all">All Subjects</option>
              {BANK.subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
              <option value="predicted">Predicted Pool</option>
            </select>
          </div>
        </div>

        <div className="overflow-y-auto p-3 flex-1" role="region" aria-live="polite" aria-label="Search results">
          {query.trim().length < 2 ? (
            <div className="px-3 py-8 text-center">
              <p className="text-sm font-medium text-[var(--fg)]">
                Search across 694 MCQs, 315 essays, 21 cases &amp; 3 mock exams
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {['granulosa', 'rifampicin', 'varicocele', 'tamsulosin', 'Trichomonas', 'Schiller-Duval'].map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => setQuery(chip)}
                    className="min-h-[38px] rounded-full border border-[var(--border-subtle)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--fg-muted)] hover:border-[var(--border-strong)] hover:text-[var(--fg)] cursor-pointer"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            </div>
          ) : results.length === 0 ? (
            <div className="px-3 py-10 text-center text-sm text-[var(--fg-muted)]">
              No matches for &ldquo;{query}&rdquo;. Try a shorter term or reset the filters.
            </div>
          ) : (
            <ul className="space-y-1.5 list-none m-0 p-0" role="list">
              {results.map((r, i) => (
                <li key={`${r.kind}-${r.id}`}>
                  <button
                    ref={i === activeIdx ? activeItemRef : undefined}
                    type="button"
                    onClick={() => openResult(r)}
                    onMouseEnter={() => setActiveIdx(i)}
                    className={`w-full text-left rounded-2xl px-3.5 py-3 transition flex items-start justify-between gap-3 cursor-pointer ${
                      i === activeIdx
                        ? 'bg-[var(--surface-hover)] ring-1 ring-[var(--border-strong)]'
                        : 'hover:bg-[var(--surface-hover)]'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <SubjectBadge subjectId={r.subject} short />
                        <span className="text-xs font-semibold text-[var(--fg-muted)] tabular-nums">
                          {r.code}
                        </span>
                        <span className="text-[11px] uppercase tracking-wider font-semibold text-[var(--fg-subtle)]">
                          {r.kind.replace('-', ' ')}
                        </span>
                        {r.stars ? <StarRating stars={r.stars} /> : null}
                      </div>
                      <p className="text-sm font-semibold text-[var(--fg)] leading-snug line-clamp-2 m-0">
                        {r.title}
                      </p>
                      <p className="mt-1 text-xs text-[var(--fg-muted)] line-clamp-1 m-0">
                        {r.snippet}
                      </p>
                    </div>
                    <ArrowRight size={16} className="mt-1 shrink-0 text-[var(--fg-muted)]" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[var(--border-subtle)] px-4 py-2 text-[11px] text-[var(--fg-muted)] bg-[var(--surface-muted)]/35">
          <span>{results.length >= 120 ? 'Showing first 120 matches' : `${results.length} matches`}</span>
          <span className="hidden sm:inline">↑↓ Navigate · Enter Open · Esc Close</span>
        </div>
      </div>
    </dialog>
  );
}
