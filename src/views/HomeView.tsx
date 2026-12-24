import {
  ArrowRight,
  BookOpen,
  ClipboardCheck,
  FileText,
  Flag,
  Play,
  RotateCcw,
  Sparkles,
  Stethoscope,
  Star,
  Shuffle,
  History as HistoryIcon,
} from 'lucide-react';
import {
  ALL_MCQS,
  ALL_STUDY_ITEMS,
  BANK,
  getOverallProgress,
  getSubjectProgress,
} from '../lib/bank';
import { formatDuration, formatRelativeDate } from '../lib/formatText';
import { navigate } from '../lib/router';
import { getSubjectStyle } from '../lib/subjects';
import type { ActiveSession, ProgressStore } from '../types/bank';

export function HomeView({
  progress,
  activeSession,
  onStartQuickSession,
  onResumeSession,
}: {
  progress: ProgressStore;
  activeSession: ActiveSession | null;
  onStartQuickSession: (opts: {
    title: string;
    subtitle: string;
    itemIds: string[];
    shuffle?: boolean;
    limit?: number;
  }) => void;
  onResumeSession: () => void;
}) {
  const overall = getOverallProgress(progress);
  const predStats = getSubjectProgress('predicted', progress);

  const missedIds = ALL_STUDY_ITEMS.filter((i) => {
    const p = progress.items[i.id];
    return p && (p.status === 'incorrect' || p.status === 'review');
  }).map((i) => i.id);

  const flaggedIds = progress.flagged.filter((id) =>
    ALL_STUDY_ITEMS.some((i) => i.id === id),
  );

  const highYieldMcqIds = ALL_MCQS.filter((m) => m.stars >= 4).map((m) => m.id);
  const random20Ids = ALL_MCQS.map((m) => m.id);

  const totalMarks = BANK.meta.listedMarks; // 45
  const recentHistory = progress.history.slice(0, 4);

  return (
    <div className="animate-view-enter">
      {/* Subtle hero header with dot grid & restrained emerald ambient wash */}
      <section className="relative overflow-hidden border-b border-[var(--border-subtle)] bg-[var(--surface)]">
        <div
          className="pointer-events-none absolute inset-0 hero-dot-bg opacity-80"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-72 w-[780px] rounded-full opacity-[0.14] blur-3xl"
          style={{
            background: 'radial-gradient(circle, var(--brand) 0%, transparent 70%)',
          }}
          aria-hidden="true"
        />

        <div className="relative mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
          <div className="max-w-3xl">
            <p className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--surface)] px-3 py-1 text-xs font-semibold text-[var(--fg-muted)] m-0">
              <span className="h-2 w-2 rounded-full bg-[var(--brand)]" aria-hidden="true" />
              {BANK.meta.institution}
            </p>
            <h1 className="mt-4 text-3xl sm:text-5xl font-bold tracking-tight text-[var(--fg)] leading-[1.06] m-0">
              FINAL UROGENITAL 1
            </h1>
            <p className="mt-3 text-base sm:text-lg text-[var(--fg-muted)] max-w-2xl leading-relaxed m-0">
              Pure Genital System &amp; Breast question bank — zero Renal Part 2 questions.
              Ordered strictly by your 45-mark blueprint with explanations, model answers,
              integrated cases, and 3 full mock exams.
            </p>
          </div>

          {/* Crisp numeric overview row */}
          <dl className="mt-7 grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-3xl m-0">
            {[
              { label: 'Total Items', value: BANK.meta.totalItems.toLocaleString() },
              { label: 'MCQs Explained', value: BANK.meta.totalMcqs.toLocaleString() },
              { label: 'Essays & Notes', value: BANK.meta.totalEssays.toLocaleString() },
              { label: 'Integrated Cases', value: `${BANK.meta.totalCases}` },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg)]/80 px-4 py-3"
              >
                <dt className="text-xs font-medium text-[var(--fg-muted)]">{stat.label}</dt>
                <dd className="mt-1 font-heading text-2xl font-bold tabular-nums text-[var(--fg)] m-0">
                  {stat.value}
                </dd>
              </div>
            ))}
          </dl>

          {/* SIGNATURE ELEMENT: Interactive 45-Mark Blueprint Strip */}
          <div className="mt-8">
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2.5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--fg-muted)] m-0">
                45-Mark Exam Blueprint
              </h2>
              <span className="text-xs font-semibold tabular-nums text-[var(--fg-muted)]">
                Overall studied: {overall.attempted}/{overall.totalItems} ({overall.progressPct}%)
                {progress.streak.days > 0 ? ` · ${progress.streak.days}d streak` : ''}
              </span>
            </div>
            <div
              className="flex w-full gap-1.5 overflow-x-auto pb-1"
              role="group"
              aria-label="Exam mark distribution by subject"
            >
              {BANK.subjects.map((s) => {
                const st = getSubjectStyle(s.id);
                const sp = getSubjectProgress(s.id, progress);
                const pct = (s.marks / totalMarks) * 100;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => navigate(`#/subject/${s.id}`)}
                    style={{ flexGrow: s.marks, flexBasis: `${Math.max(pct, 7)}%` }}
                    title={`${s.name}: ${s.marks} marks (${s.totalCount} items) — ${sp.progressPct}% studied`}
                    aria-label={`${s.name}, ${s.marks} marks, ${sp.progressPct}% studied. Open subject.`}
                    className="group relative flex min-w-[66px] flex-col items-start rounded-xl border border-[var(--border-subtle)] bg-[var(--bg)] px-2.5 py-2 text-left transition hover:border-[var(--border-strong)] cursor-pointer overflow-hidden"
                  >
                    <span
                      className="relative h-1.5 w-full rounded-full mb-1.5 overflow-hidden bg-[var(--surface-muted)]"
                      aria-hidden="true"
                    >
                      <span
                        className="absolute inset-0 rounded-full"
                        style={{ backgroundColor: st.accentVar, opacity: 0.28 }}
                      />
                      <span
                        className="absolute inset-y-0 left-0 rounded-full transition-all duration-300"
                        style={{
                          width: `${sp.progressPct}%`,
                          backgroundColor: st.accentVar,
                        }}
                      />
                    </span>
                    <span className="text-[11px] font-bold text-[var(--fg)] leading-none truncate w-full">
                      {st.shortLabel}
                    </span>
                    <span className="mt-1 text-[11px] font-semibold tabular-nums text-[var(--fg-muted)] leading-none">
                      {s.marks}M
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Progressive disclosure for Arabic scope summary */}
          <details className="mt-5 max-w-3xl text-sm text-[var(--fg-muted)]">
            <summary className="cursor-pointer font-semibold text-[var(--fg-muted)] hover:text-[var(--fg)] select-none min-h-[36px] inline-flex items-center gap-1.5">
              <span>نطاق الملزمة بالعربية (Scope Note)</span>
            </summary>
            <p
              dir="rtl"
              lang="ar"
              className="mt-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg)] px-4 py-3 font-arabic text-base leading-relaxed text-[var(--fg)] m-0"
            >
              {BANK.meta.scopeNoteAr}
            </p>
          </details>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-10">
        {/* Resume banner when session in progress */}
        {activeSession && !activeSession.submitted && (
          <section className="content-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-l-4" style={{ borderLeftColor: 'var(--brand)' }}>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--brand-text)] m-0">
                In Progress
              </p>
              <h2 className="mt-1 text-lg font-bold text-[var(--fg)] m-0">
                {activeSession.title}
              </h2>
              <p className="mt-0.5 text-sm text-[var(--fg-muted)] m-0">
                Question {activeSession.currentIndex + 1} of {activeSession.itemIds.length} ·{' '}
                {Object.keys(activeSession.answers).length} answered ·{' '}
                {formatDuration(activeSession.elapsedSeconds)}
              </p>
            </div>
            <button
              type="button"
              onClick={onResumeSession}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[var(--brand)] px-6 text-sm font-bold text-white hover:opacity-95 cursor-pointer shrink-0 transition"
            >
              <Play size={15} fill="currentColor" aria-hidden="true" />
              Resume Session
            </button>
          </section>
        )}

        {/* Quick Practice Actions */}
        <section aria-label="Quick study actions">
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() =>
                onStartQuickSession({
                  title: 'High-Yield MCQs (4–5 Stars)',
                  subtitle: `${highYieldMcqIds.length} top-priority questions`,
                  itemIds: highYieldMcqIds,
                })
              }
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[var(--fg)] px-5 text-sm font-semibold text-[var(--bg)] hover:opacity-90 cursor-pointer transition"
            >
              <Star size={15} aria-hidden="true" />
              High-Yield ({highYieldMcqIds.length})
            </button>
            <button
              type="button"
              onClick={() =>
                onStartQuickSession({
                  title: 'Quick 20 Mix',
                  subtitle: '20 shuffled MCQs across all subjects',
                  itemIds: random20Ids,
                  shuffle: true,
                  limit: 20,
                })
              }
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--surface)] px-4 text-sm font-semibold text-[var(--fg)] hover:border-[var(--border-strong)] cursor-pointer transition"
            >
              <Shuffle size={15} aria-hidden="true" />
              Random 20
            </button>
            <button
              type="button"
              disabled={missedIds.length === 0}
              onClick={() =>
                onStartQuickSession({
                  title: 'Missed & Needs Review',
                  subtitle: 'Focused retry queue',
                  itemIds: missedIds,
                })
              }
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--surface)] px-4 text-sm font-semibold text-[var(--fg)] hover:border-[var(--border-strong)] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer transition"
            >
              <RotateCcw size={15} aria-hidden="true" />
              Review Weak ({missedIds.length})
            </button>
            <button
              type="button"
              disabled={flaggedIds.length === 0}
              onClick={() =>
                onStartQuickSession({
                  title: 'Flagged Questions',
                  subtitle: 'Saved for revision',
                  itemIds: flaggedIds,
                })
              }
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--surface)] px-4 text-sm font-semibold text-[var(--fg)] hover:border-[var(--border-strong)] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer transition"
            >
              <Flag size={15} aria-hidden="true" />
              Flagged ({flaggedIds.length})
            </button>
          </div>
        </section>

        {/* 8 Subjects ordered by mark weight */}
        <section aria-labelledby="subjects-heading">
          <div className="flex items-baseline justify-between gap-2 mb-4">
            <h2 id="subjects-heading" className="text-xl font-bold text-[var(--fg)] m-0">
              Subjects by Exam Weight
            </h2>
            <span className="text-xs font-medium text-[var(--fg-muted)]">
              Ordered 12 Marks → 2 Marks
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {BANK.subjects.map((subject) => {
              const st = getSubjectStyle(subject.id);
              const sp = getSubjectProgress(subject.id, progress);
              const Icon = st.icon;
              return (
                <button
                  key={subject.id}
                  type="button"
                  onClick={() => navigate(`#/subject/${subject.id}`)}
                  className="content-card-interactive group flex flex-col justify-between p-5 text-left cursor-pointer border-l-4"
                  style={{ borderLeftColor: st.accentVar }}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="flex h-10 w-10 items-center justify-center rounded-xl shrink-0"
                        style={{ backgroundColor: st.softVar, color: st.textVar }}
                      >
                        <Icon size={20} aria-hidden="true" />
                      </span>
                      <span
                        className="rounded-full px-2.5 py-1 text-xs font-bold tabular-nums"
                        style={{ backgroundColor: st.softVar, color: st.textVar }}
                      >
                        {subject.marks}M · {subject.marksDetail}
                      </span>
                    </div>

                    <h3 className="mt-3.5 text-[17px] font-bold text-[var(--fg)] m-0 leading-snug">
                      {subject.name}
                    </h3>
                    <p className="mt-1 text-xs text-[var(--fg-muted)] m-0">
                      {subject.subtitle}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-[var(--border-subtle)] space-y-2">
                    <div className="flex items-center justify-between text-xs font-semibold tabular-nums text-[var(--fg-muted)]">
                      <span>
                        {subject.mcqCount} MCQ
                        {subject.essayCount > 0 ? ` · ${subject.essayCount} Essay` : ''}
                      </span>
                      <span className="text-[var(--fg)]">{sp.progressPct}%</span>
                    </div>
                    <div
                      className="h-1.5 w-full rounded-full bg-[var(--surface-muted)] overflow-hidden"
                      role="progressbar"
                      aria-valuenow={sp.progressPct}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`${subject.name} progress`}
                    >
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${sp.progressPct}%`,
                          backgroundColor: st.accentVar,
                        }}
                      />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Special Exam Tracks */}
        <section aria-labelledby="tracks-heading">
          <h2 id="tracks-heading" className="text-xl font-bold text-[var(--fg)] mb-4 m-0">
            Cases, Predicted Pool &amp; Mock Exams
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <button
              type="button"
              onClick={() => navigate('#/cases')}
              className="content-card-interactive flex flex-col justify-between p-5 text-left cursor-pointer"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span
                    className="flex h-11 w-11 items-center justify-center rounded-2xl"
                    style={{
                      backgroundColor: 'var(--subj-clinical-soft)',
                      color: 'var(--subj-clinical-text)',
                    }}
                  >
                    <Stethoscope size={22} aria-hidden="true" />
                  </span>
                  <span className="text-xs font-bold tabular-nums text-[var(--fg-muted)]">
                    {overall.casesDone}/18 done
                  </span>
                </div>
                <h3 className="mt-4 text-lg font-bold text-[var(--fg)] m-0">
                  Integrated Cases
                </h3>
                <p className="mt-1.5 text-sm text-[var(--fg-muted)] m-0">
                  8 Official PYQ + 10 Predicted multi-part clinical cases with per-part self-grading.
                </p>
              </div>
              <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-[var(--subj-clinical-text)]">
                Open Cases
                <ArrowRight size={15} aria-hidden="true" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => navigate('#/subject/predicted')}
              className="content-card-interactive flex flex-col justify-between p-5 text-left cursor-pointer"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span
                    className="flex h-11 w-11 items-center justify-center rounded-2xl"
                    style={{
                      backgroundColor: 'var(--subj-predicted-soft)',
                      color: 'var(--subj-predicted-text)',
                    }}
                  >
                    <Sparkles size={22} aria-hidden="true" />
                  </span>
                  <span className="text-xs font-bold tabular-nums text-[var(--fg-muted)]">
                    {predStats.progressPct}% done
                  </span>
                </div>
                <h3 className="mt-4 text-lg font-bold text-[var(--fg)] m-0">
                  Predicted Training Pool
                </h3>
                <p className="mt-1.5 text-sm text-[var(--fg-muted)] m-0">
                  50 high-probability Genital MCQs + 8 high-repeat combo essays curated for final prep.
                </p>
              </div>
              <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-[var(--subj-predicted-text)]">
                Drill Predicted Pool
                <ArrowRight size={15} aria-hidden="true" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => navigate('#/mocks')}
              className="content-card-interactive flex flex-col justify-between p-5 text-left cursor-pointer"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span
                    className="flex h-11 w-11 items-center justify-center rounded-2xl"
                    style={{
                      backgroundColor: 'var(--subj-mock-soft)',
                      color: 'var(--subj-mock-text)',
                    }}
                  >
                    <ClipboardCheck size={22} aria-hidden="true" />
                  </span>
                  <span className="text-xs font-bold tabular-nums text-[var(--fg-muted)]">
                    3 × 90 min
                  </span>
                </div>
                <h3 className="mt-4 text-lg font-bold text-[var(--fg)] m-0">
                  Simulated Mock Exams
                </h3>
                <p className="mt-1.5 text-sm text-[var(--fg-muted)] m-0">
                  Forms A, B &amp; C — zero spoilers, auto-scored MCQs, integrated case &amp; essay rubric.
                </p>
              </div>
              <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-[var(--subj-mock-text)]">
                Launch Mock Exam
                <ArrowRight size={15} aria-hidden="true" />
              </span>
            </button>
          </div>
        </section>

        {/* Secondary Study Tools */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4" aria-label="Study tools">
          <button
            type="button"
            onClick={() => navigate('#/recall')}
            className="content-card-interactive flex items-center justify-between gap-4 p-5 text-left cursor-pointer"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--surface-muted)] text-[var(--fg)]">
                <FileText size={20} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h3 className="text-base font-bold text-[var(--fg)] m-0">
                  2019 Paper 2 Recall Tracker
                </h3>
                <p className="mt-0.5 text-xs text-[var(--fg-muted)] m-0">
                  All 22 items linked directly to their verified questions (5 PDF refs corrected).
                </p>
              </div>
            </div>
            <ArrowRight size={18} className="shrink-0 text-[var(--fg-muted)]" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => navigate('#/cram')}
            className="content-card-interactive flex items-center justify-between gap-4 p-5 text-left cursor-pointer"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--surface-muted)] text-[var(--fg)]">
                <BookOpen size={20} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h3 className="text-base font-bold text-[var(--fg)] m-0">
                  Rapid Cram &amp; Print Sheet
                </h3>
                <p className="mt-0.5 text-xs text-[var(--fg-muted)] m-0">
                  Browse essays &amp; MCQs in one scrollable list with Hide/Show All &amp; print view.
                </p>
              </div>
            </div>
            <ArrowRight size={18} className="shrink-0 text-[var(--fg-muted)]" aria-hidden="true" />
          </button>
        </section>

        {/* Recent History */}
        {recentHistory.length > 0 && (
          <section aria-labelledby="history-heading">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 id="history-heading" className="text-lg font-bold text-[var(--fg)] m-0 inline-flex items-center gap-2">
                <HistoryIcon size={18} aria-hidden="true" />
                Recent Attempts
              </h2>
              <button
                type="button"
                onClick={() => navigate('#/history')}
                className="text-xs font-bold text-[var(--brand-text)] hover:underline cursor-pointer bg-transparent border-0 p-1 min-h-[36px]"
              >
                View All
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {recentHistory.map((h) => (
                <div key={h.id} className="content-card p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                      {h.kind === 'mock' ? `Mock ${h.mockForm}` : 'Drill'}
                    </span>
                    <span className="text-xs text-[var(--fg-muted)]">
                      {formatRelativeDate(h.completedAt)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm font-bold text-[var(--fg)] line-clamp-1 m-0">
                    {h.title}
                  </p>
                  <p className="mt-2 font-heading text-xl font-bold tabular-nums text-[var(--fg)] m-0">
                    {h.percent}%{' '}
                    <span className="text-xs font-medium text-[var(--fg-muted)]">
                      ({h.score}/{h.total})
                    </span>
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
