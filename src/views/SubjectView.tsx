import { useMemo, useState } from 'react';
import { ArrowLeft, BookOpen, Play, Shuffle } from 'lucide-react';
import {
  BANK,
  chunkItems,
  getItemsForSubject,
  getSubjectProgress,
  getUniqueTopics,
} from '../lib/bank';
import { navigate } from '../lib/router';
import { getSubjectStyle } from '../lib/subjects';
import type { ProgressStore } from '../types/bank';

type TypeFilter = 'all' | 'mcq' | 'essay';
type StatusFilter = 'all' | 'unanswered' | 'weak' | 'flagged';
type YieldFilter = 0 | 3 | 4 | 5;

export function SubjectView({
  subjectId,
  progress,
  onStartSession,
}: {
  subjectId: string;
  progress: ProgressStore;
  onStartSession: (opts: {
    title: string;
    subtitle: string;
    backRoute: string;
    subjectId: string;
    itemIds: string[];
    mode: 'study' | 'exam';
    shuffle: boolean;
  }) => void;
}) {
  const isPredicted = subjectId === 'predicted';
  const meta = isPredicted
    ? {
        id: 'predicted',
        name: 'Predicted Training Pool',
        subtitle: '50 High-Probability MCQs & 8 High-Repeat Combo Essays',
        marks: 0,
        marksDetail: 'High Prob.',
      }
    : BANK.subjects.find((s) => s.id === subjectId);

  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [yieldFilter, setYieldFilter] = useState<YieldFilter>(0);
  const [topicFilter, setTopicFilter] = useState<string>('all');
  const [mode, setMode] = useState<'study' | 'exam'>('study');
  const [shuffle, setShuffle] = useState(false);
  const [chunkSize, setChunkSize] = useState<number>(20);

  const { mcqs, essays, all } = useMemo(() => getItemsForSubject(subjectId), [subjectId]);
  const topics = useMemo(() => {
    const src = typeFilter === 'mcq' ? mcqs : typeFilter === 'essay' ? essays : all;
    return getUniqueTopics(src);
  }, [typeFilter, mcqs, essays, all]);

  const filtered = useMemo(() => {
    const flagSet = new Set(progress.flagged);
    const src = typeFilter === 'mcq' ? mcqs : typeFilter === 'essay' ? essays : all;
    return src.filter((item) => {
      if (topicFilter !== 'all' && item.topic !== topicFilter) return false;
      if (yieldFilter > 0 && item.stars < yieldFilter) return false;
      if (statusFilter === 'unanswered' && progress.items[item.id]) return false;
      if (statusFilter === 'weak') {
        const p = progress.items[item.id];
        if (!p || p.status === 'correct') return false;
      }
      if (statusFilter === 'flagged' && !flagSet.has(item.id)) return false;
      return true;
    });
  }, [typeFilter, statusFilter, yieldFilter, topicFilter, mcqs, essays, all, progress]);

  if (!meta) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold m-0">Subject not found</h1>
        <button
          type="button"
          onClick={() => navigate('#/')}
          className="mt-4 min-h-[44px] rounded-full bg-[var(--brand)] px-6 text-sm font-bold text-white cursor-pointer"
        >
          Back to Overview
        </button>
      </div>
    );
  }

  const st = getSubjectStyle(subjectId);
  const sp = getSubjectProgress(subjectId, progress);
  const Icon = st.icon;
  const chunks = chunkItems(filtered, chunkSize);

  const launch = (items: typeof filtered, labelSuffix?: string) => {
    if (items.length === 0) return;
    const baseTitle = meta.name + (labelSuffix ? ` — ${labelSuffix}` : '');
    const subtitleParts = [
      typeFilter === 'all' ? 'MCQs & Essays' : typeFilter === 'mcq' ? 'MCQs' : 'Essays',
      topicFilter !== 'all' ? topicFilter : null,
      mode === 'exam' ? 'Exam Mode' : 'Study Mode',
    ].filter(Boolean);
    onStartSession({
      title: baseTitle,
      subtitle: subtitleParts.join(' · '),
      backRoute: `#/subject/${subjectId}`,
      subjectId,
      itemIds: items.map((i) => i.id),
      mode,
      shuffle,
    });
  };

  return (
    <div className="animate-view-enter mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8 space-y-6">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate('#/')}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--surface)] px-4 text-sm font-semibold text-[var(--fg)] hover:border-[var(--border-strong)] cursor-pointer transition"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Overview
        </button>
        <button
          type="button"
          onClick={() => navigate('#/cram')}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--surface)] px-4 text-sm font-semibold text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer transition"
        >
          <BookOpen size={16} aria-hidden="true" />
          Browse List
        </button>
      </div>

      {/* Subject Hero */}
      <section className="content-card p-6 sm:p-8 border-l-4" style={{ borderLeftColor: st.accentVar }}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <span
              className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl"
              style={{ backgroundColor: st.softVar, color: st.textVar }}
            >
              <Icon size={26} aria-hidden="true" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span
                  className="rounded-full px-2.5 py-0.5 text-xs font-bold"
                  style={{ backgroundColor: st.softVar, color: st.textVar }}
                >
                  {isPredicted ? 'High Probability' : `${meta.marks} Marks · ${meta.marksDetail}`}
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-[var(--fg)] m-0">
                {meta.name}
              </h1>
              <p className="mt-1 text-sm text-[var(--fg-muted)] m-0">{meta.subtitle}</p>
            </div>
          </div>

          <div className="flex gap-5 tabular-nums">
            <div>
              <div className="text-xs font-medium text-[var(--fg-muted)]">Studied</div>
              <div className="font-heading text-xl font-bold text-[var(--fg)]">
                {sp.attempted}/{sp.total}
              </div>
            </div>
            <div>
              <div className="text-xs font-medium text-[var(--fg-muted)]">Accuracy</div>
              <div className="font-heading text-xl font-bold text-[var(--fg)]">
                {sp.attempted > 0 ? `${sp.accuracyPct}%` : '—'}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Filter & Launch Configurator */}
      <section className="content-card p-5 sm:p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--fg-muted)] mb-2 m-0">
              Question Type
            </p>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Question type filter">
              {(
                [
                  { id: 'all', label: `All (${all.length})` },
                  { id: 'mcq', label: `MCQs (${mcqs.length})` },
                  ...(essays.length > 0 ? [{ id: 'essay', label: `Essays (${essays.length})` }] : []),
                ] as { id: TypeFilter; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={typeFilter === opt.id}
                  onClick={() => {
                    setTypeFilter(opt.id);
                    setTopicFilter('all');
                  }}
                  className={`min-h-[40px] rounded-full px-3.5 text-xs font-semibold cursor-pointer transition ${
                    typeFilter === opt.id
                      ? 'bg-[var(--fg)] text-[var(--bg)]'
                      : 'border border-[var(--border-subtle)] bg-[var(--bg)] text-[var(--fg-muted)] hover:text-[var(--fg)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--fg-muted)] mb-2 m-0">
              Status
            </p>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Status filter">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'unanswered', label: 'Unseen' },
                  { id: 'weak', label: 'Weak' },
                  { id: 'flagged', label: 'Flagged' },
                ] as { id: StatusFilter; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={statusFilter === opt.id}
                  onClick={() => setStatusFilter(opt.id)}
                  className={`min-h-[40px] rounded-full px-3 text-xs font-semibold cursor-pointer transition ${
                    statusFilter === opt.id
                      ? 'bg-[var(--fg)] text-[var(--bg)]'
                      : 'border border-[var(--border-subtle)] bg-[var(--bg)] text-[var(--fg-muted)] hover:text-[var(--fg)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--fg-muted)] mb-2 m-0">
              High-Yield Filter
            </p>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Star rating filter">
              {(
                [
                  { id: 0, label: 'Any' },
                  { id: 3, label: '★3+' },
                  { id: 4, label: '★4+' },
                  { id: 5, label: '★5' },
                ] as { id: YieldFilter; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={yieldFilter === opt.id}
                  onClick={() => setYieldFilter(opt.id)}
                  className={`min-h-[40px] rounded-full px-3 text-xs font-semibold cursor-pointer transition ${
                    yieldFilter === opt.id
                      ? 'bg-[var(--warn-soft)] text-[var(--warn-text)] border border-[var(--warn-border)]'
                      : 'border border-[var(--border-subtle)] bg-[var(--bg)] text-[var(--fg-muted)] hover:text-[var(--fg)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Topic / Source Filter */}
        {topics.length > 1 && (
          <div className="pt-4 border-t border-[var(--border-subtle)]">
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--fg-muted)] mb-2 m-0">
              Topic / Source Pool
            </p>
            <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto pr-1">
              <button
                type="button"
                aria-pressed={topicFilter === 'all'}
                onClick={() => setTopicFilter('all')}
                className={`min-h-[36px] rounded-full px-3 text-xs font-semibold cursor-pointer ${
                  topicFilter === 'all'
                    ? 'bg-[var(--brand)] text-white'
                    : 'border border-[var(--border-subtle)] bg-[var(--bg)] text-[var(--fg-muted)] hover:text-[var(--fg)]'
                }`}
              >
                All Topics
              </button>
              {topics.map((t) => (
                <button
                  key={t.name}
                  type="button"
                  aria-pressed={topicFilter === t.name}
                  onClick={() => setTopicFilter(t.name)}
                  className={`min-h-[36px] rounded-full px-3 text-xs font-semibold cursor-pointer transition ${
                    topicFilter === t.name
                      ? 'bg-[var(--brand)] text-white'
                      : 'border border-[var(--border-subtle)] bg-[var(--bg)] text-[var(--fg-muted)] hover:text-[var(--fg)]'
                  }`}
                >
                  {t.name}{' '}
                  <span className="opacity-75 tabular-nums">({t.count})</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Mode, Order & Primary Launch */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-[var(--border-subtle)]">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-full border border-[var(--border-subtle)] bg-[var(--bg)] p-1" role="group" aria-label="Session mode">
              {(['study', 'exam'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={mode === m}
                  onClick={() => setMode(m)}
                  className={`min-h-[36px] rounded-full px-3.5 text-xs font-semibold cursor-pointer transition ${
                    mode === m
                      ? 'bg-[var(--surface)] text-[var(--fg)] shadow-sm'
                      : 'text-[var(--fg-muted)]'
                  }`}
                >
                  {m === 'study' ? 'Study Mode' : 'Exam Mode'}
                </button>
              ))}
            </div>

            <button
              type="button"
              aria-pressed={shuffle}
              onClick={() => setShuffle((s) => !s)}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold cursor-pointer transition ${
                shuffle
                  ? 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand-text)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg)] text-[var(--fg-muted)]'
              }`}
            >
              <Shuffle size={14} aria-hidden="true" />
              {shuffle ? 'Shuffled' : 'PDF Order'}
            </button>
          </div>

          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={() => launch(filtered)}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-[var(--brand)] px-7 text-sm font-bold text-white hover:opacity-95 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer transition shrink-0"
          >
            <Play size={16} fill="currentColor" aria-hidden="true" />
            {filtered.length === 0 ? 'No Matching Items' : `Start All ${filtered.length}`}
          </button>
        </div>
      </section>

      {/* Deterministic Short-Session Chunks (asu.codes pattern) */}
      {filtered.length > 20 && (
        <section className="space-y-3" aria-labelledby="sets-heading">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="sets-heading" className="text-lg font-bold text-[var(--fg)] m-0">
              Practice in Focused Sets
            </h2>
            <div className="inline-flex rounded-full border border-[var(--border-subtle)] bg-[var(--surface)] p-1">
              {[20, 40].map((sz) => (
                <button
                  key={sz}
                  type="button"
                  aria-pressed={chunkSize === sz}
                  onClick={() => setChunkSize(sz)}
                  className={`min-h-[34px] rounded-full px-3 text-xs font-semibold cursor-pointer ${
                    chunkSize === sz
                      ? 'bg-[var(--fg)] text-[var(--bg)]'
                      : 'text-[var(--fg-muted)]'
                  }`}
                >
                  {sz} per set
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {chunks.map((chunk, idx) => {
              const start = idx * chunkSize + 1;
              const end = start + chunk.length - 1;
              const done = chunk.filter((c) => progress.items[c.id]).length;
              const ok = chunk.filter((c) => progress.items[c.id]?.status === 'correct').length;
              const pct = Math.round((done / chunk.length) * 100);
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => launch(chunk, `Set ${idx + 1} (${start}–${end})`)}
                  className="content-card-interactive p-4 text-left cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-[var(--fg)]">
                      Set {idx + 1}
                    </span>
                    <span className="text-xs font-semibold tabular-nums text-[var(--fg-muted)]">
                      {start}–{end}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[var(--fg-muted)] m-0 tabular-nums">
                    {done}/{chunk.length} done{done > 0 ? ` · ${ok} mastered` : ''}
                  </p>
                  <div className="mt-2.5 h-1.5 w-full rounded-full bg-[var(--surface-muted)] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: done === chunk.length ? 'var(--success)' : st.accentVar,
                      }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
