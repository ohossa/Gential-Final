import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Eye,
  Pause,
  Play,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { ScoreRing, SourceNoteBanner, SubjectBadge } from '../components/Badges';
import { BANK, MOCK_BY_FORM } from '../lib/bank';
import { formatDuration, formatMarks, renderRichText } from '../lib/formatText';
import { navigate } from '../lib/router';
import { clearMockDraft, loadMockDraft, saveMockDraft } from '../lib/storage';
import type { MockDraft, MockExam, ProgressStore } from '../types/bank';

const LETTERS = ['A', 'B', 'C', 'D', 'E'] as const;

export function MocksHubView({ progress }: { progress: ProgressStore }) {
  return (
    <div className="animate-view-enter mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[var(--fg)] m-0">
          Simulated Mock Exams
        </h1>
        <p className="mt-1.5 text-sm text-[var(--fg-muted)] m-0 max-w-2xl">
          Three complete Genital System exam simulations (Forms A, B &amp; C) with a 90-minute timer,
          zero spoilers while running, auto-graded MCQs, and a self-grading rubric for the integrated case &amp; essays.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {BANK.mocks.map((mock) => {
          const draft = loadMockDraft(mock.form);
          const attempts = progress.history.filter(
            (h) => h.kind === 'mock' && h.mockForm === mock.form,
          );
          const best = attempts.reduce<number | null>(
            (acc, a) => (acc === null || a.percent > acc ? a.percent : acc),
            null,
          );

          return (
            <article key={mock.id} className="content-card p-6 flex flex-col justify-between gap-5">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="rounded-full px-3 py-1 text-xs font-bold"
                    style={{
                      backgroundColor: 'var(--subj-mock-soft)',
                      color: 'var(--subj-mock-text)',
                    }}
                  >
                    Form {mock.form} · {mock.durationMinutes} min
                  </span>
                  {best !== null && (
                    <span className="text-xs font-bold tabular-nums text-[var(--success-text)]">
                      Best: {best}%
                    </span>
                  )}
                </div>

                <h2 className="text-xl font-bold text-[var(--fg)] m-0">
                  Mock Exam {mock.form}
                </h2>
                <p className="text-xs text-[var(--fg-muted)] m-0 leading-relaxed">
                  {mock.focus}
                </p>

                <dl className="grid grid-cols-3 gap-2 pt-2 m-0 text-center">
                  <div className="rounded-xl bg-[var(--bg)] py-2">
                    <dt className="text-[11px] font-medium text-[var(--fg-muted)]">Case</dt>
                    <dd className="font-heading text-base font-bold tabular-nums m-0">
                      {mock.blueprintMarks.case}M
                    </dd>
                  </div>
                  <div className="rounded-xl bg-[var(--bg)] py-2">
                    <dt className="text-[11px] font-medium text-[var(--fg-muted)]">Essays</dt>
                    <dd className="font-heading text-base font-bold tabular-nums m-0">
                      {mock.blueprintMarks.essays}M
                    </dd>
                  </div>
                  <div className="rounded-xl bg-[var(--bg)] py-2">
                    <dt className="text-[11px] font-medium text-[var(--fg-muted)]">MCQs</dt>
                    <dd className="font-heading text-base font-bold tabular-nums m-0">
                      {mock.blueprintMarks.mcqs}M
                    </dd>
                  </div>
                </dl>

                <p className="text-xs font-medium text-[var(--fg-muted)] m-0">
                  {mock.integratedCase.title}
                </p>
                <SourceNoteBanner note={mock.blueprintNote} />
              </div>

              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => navigate(`#/mock/${mock.form.toLowerCase()}`)}
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[var(--fg)] text-sm font-bold text-[var(--bg)] hover:opacity-90 cursor-pointer transition"
                >
                  <Play size={15} fill="currentColor" aria-hidden="true" />
                  {draft && !draft.submitted ? `Resume Form ${mock.form}` : `Open Form ${mock.form}`}
                  <ArrowRight size={15} aria-hidden="true" />
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

function emptyDraft(form: 'A' | 'B' | 'C'): MockDraft {
  return {
    form,
    caseDrafts: {},
    essayDrafts: {},
    mcqAnswers: {},
    caseGrades: {},
    essayGrades: {},
    elapsedSeconds: 0,
    submitted: false,
    activeTab: 'case',
    updatedAt: Date.now(),
  };
}

export function MockRunnerView({
  form,
  onSaveMockResult,
}: {
  form: 'A' | 'B' | 'C';
  onSaveMockResult: (opts: {
    form: 'A' | 'B' | 'C';
    title: string;
    score: number;
    total: number;
    durationSeconds: number;
    historyId: string;
  }) => void;
}) {
  const mock: MockExam | undefined = MOCK_BY_FORM.get(form);
  const [draft, setDraft] = useState<MockDraft>(() => loadMockDraft(form) ?? emptyDraft(form));
  const [paused, setPaused] = useState(false);
  const [showTimer, setShowTimer] = useState(true);
  const [savedNotice, setSavedNotice] = useState(false);
  const [historyId, setHistoryId] = useState(() => `mock-${form}-${Date.now()}`);
  const draftRef = useRef(draft);
  draftRef.current = draft;

  const totalAllowedSec = (mock?.durationMinutes ?? 90) * 60;

  // Persist draft immediately on substantive edits (excluding 1 Hz timer ticks), and flush on pagehide
  useEffect(() => {
    saveMockDraft({ ...draft, updatedAt: Date.now() });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    draft.caseDrafts,
    draft.essayDrafts,
    draft.mcqAnswers,
    draft.caseGrades,
    draft.essayGrades,
    draft.submitted,
    draft.activeTab,
  ]);

  // Throttle timer-tick persistence to every 10s + flush on hide/unmount
  useEffect(() => {
    if (draft.elapsedSeconds > 0 && draft.elapsedSeconds % 10 === 0) {
      saveMockDraft({ ...draft, updatedAt: Date.now() });
    }
  }, [draft]);

  useEffect(() => {
    const flush = () => saveMockDraft({ ...draftRef.current, updatedAt: Date.now() });
    window.addEventListener('pagehide', flush);
    return () => {
      window.removeEventListener('pagehide', flush);
      flush();
    };
  }, []);

  // Countdown tick (caps at exam duration)
  useEffect(() => {
    if (draft.submitted || paused) return;
    const id = window.setInterval(() => {
      setDraft((d) =>
        d.elapsedSeconds >= totalAllowedSec
          ? d
          : { ...d, elapsedSeconds: d.elapsedSeconds + 1 },
      );
    }, 1000);
    return () => window.clearInterval(id);
  }, [draft.submitted, paused, totalAllowedSec]);

  if (!mock) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p>Mock form not found.</p>
        <button
          type="button"
          onClick={() => navigate('#/mocks')}
          className="mt-4 min-h-[44px] rounded-full bg-[var(--brand)] px-6 text-sm font-bold text-white cursor-pointer"
        >
          Back to Mocks
        </button>
      </div>
    );
  }

  const totalAllowed = mock.durationMinutes * 60;
  const remaining = Math.max(0, totalAllowed - draft.elapsedSeconds);
  const mcqScore = mock.mcqs.reduce(
    (sum, q) => sum + (draft.mcqAnswers[q.id] === q.correctIndex ? q.marks : 0),
    0,
  );
  const caseScore = mock.integratedCase.parts.reduce(
    (sum, p) => sum + (draft.caseGrades[p.label] ?? 0),
    0,
  );
  const essayScore = mock.essays.reduce(
    (sum, e) => sum + (draft.essayGrades[e.id] ?? 0),
    0,
  );
  const totalScore = caseScore + essayScore + mcqScore;
  const rawTotal = mock.blueprintMarks.total;
  const percent = rawTotal > 0 ? Math.round((totalScore / rawTotal) * 100) : 0;

  const submitExam = () => {
    setDraft((d) => ({ ...d, submitted: true, activeTab: 'rubric' }));
    setPaused(true);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const resetExam = () => {
    clearMockDraft(form);
    setDraft(emptyDraft(form));
    setHistoryId(`mock-${form}-${Date.now()}`);
    setPaused(false);
    setSavedNotice(false);
  };

  const recordRubricScore = () => {
    onSaveMockResult({
      form,
      title: `Mock Exam Form ${form}`,
      score: Math.round(totalScore * 10) / 10,
      total: rawTotal,
      durationSeconds: draft.elapsedSeconds,
      historyId,
    });
    setSavedNotice(true);
  };

  const gradeOptions = (max: number) => {
    const vals = [0, max / 2, max];
    return Array.from(new Set(vals.map((v) => Math.round(v * 100) / 100)));
  };

  const tabs: { id: MockDraft['activeTab']; label: string }[] = [
    { id: 'case', label: `Case (${mock.blueprintMarks.case}M)` },
    { id: 'essays', label: `Essays (${mock.blueprintMarks.essays}M)` },
    {
      id: 'mcqs',
      label: `MCQs (${Object.keys(draft.mcqAnswers).length}/${mock.mcqs.length})`,
    },
    ...(draft.submitted ? [{ id: 'rubric' as const, label: 'Score & Rubric' }] : []),
  ];

  return (
    <div className="animate-view-enter mx-auto max-w-4xl px-4 py-6 sm:px-6 space-y-5">
      {/* Exam Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate('#/mocks')}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--surface)] px-4 text-sm font-semibold text-[var(--fg)] cursor-pointer"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          All Mocks
        </button>

        <div className="flex flex-wrap items-center gap-2">
          {!draft.submitted && (
            <>
              <button
                type="button"
                onClick={() => setShowTimer((t) => !t)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--surface)] px-3.5 text-xs font-bold tabular-nums text-[var(--fg)] cursor-pointer"
                aria-label={showTimer ? 'Hide countdown timer' : 'Show countdown timer'}
              >
                <Clock size={14} aria-hidden="true" />
                {showTimer ? formatDuration(remaining) : 'Timer Hidden'}
              </button>
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                aria-label={paused ? 'Resume timer' : 'Pause timer'}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--surface)] text-[var(--fg)] cursor-pointer"
              >
                {paused ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}
              </button>
              <button
                type="button"
                onClick={submitExam}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[var(--brand)] px-5 text-sm font-bold text-white cursor-pointer"
              >
                <Eye size={15} aria-hidden="true" />
                Submit &amp; Grade
              </button>
            </>
          )}
          {draft.submitted && (
            <button
              type="button"
              onClick={resetExam}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--surface)] px-4 text-sm font-semibold text-[var(--fg)] cursor-pointer"
            >
              <RotateCcw size={15} aria-hidden="true" />
              Retake Form {form}
            </button>
          )}
        </div>
      </div>

      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[var(--fg)] m-0">
          {mock.title}
        </h1>
        <p className="mt-1 text-sm text-[var(--fg-muted)] m-0">{mock.focus}</p>
      </div>

      <SourceNoteBanner note={mock.blueprintNote} />

      {!draft.submitted && remaining === 0 && (
        <div
          role="alert"
          className="rounded-2xl border border-[var(--warn-border)] bg-[var(--warn-soft)] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-sm text-[var(--warn-text)]"
        >
          <span className="font-semibold">Time is up (90:00 elapsed). Submit whenever you are ready to grade your exam.</span>
          <button
            type="button"
            onClick={submitExam}
            className="min-h-[38px] rounded-full bg-[var(--brand)] px-4 text-xs font-bold text-white cursor-pointer"
          >
            Submit &amp; Grade Now
          </button>
        </div>
      )}

      {/* Section Tabs */}
      <div
        className="flex gap-1.5 overflow-x-auto pb-1 border-b border-[var(--border-subtle)]"
        role="tablist"
        aria-label="Mock exam sections"
      >
        {tabs.map((tab) => {
          const active = draft.activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setDraft((d) => ({ ...d, activeTab: tab.id }))}
              className={`relative min-h-[44px] whitespace-nowrap px-4 text-sm font-semibold cursor-pointer transition bg-transparent border-0 ${
                active ? 'text-[var(--fg)]' : 'text-[var(--fg-muted)] hover:text-[var(--fg)]'
              }`}
            >
              {tab.label}
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-2 bottom-0 border-b-[3px] border-[var(--brand)] rounded-full"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* PART A1: Integrated Case */}
      {draft.activeTab === 'case' && (
        <section className="content-card p-6 sm:p-7 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-bold text-[var(--fg)] m-0">
              {mock.integratedCase.title}
            </h2>
            <span className="rounded-full bg-[var(--warn-soft)] px-3 py-1 text-xs font-bold text-[var(--warn-text)] tabular-nums">
              {formatMarks(mock.integratedCase.totalMarks)}
            </span>
          </div>
          <p className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg)] p-4 text-[15px] leading-relaxed text-[var(--fg)] m-0">
            {mock.integratedCase.vignette}
          </p>
          <div className="space-y-4">
            {mock.integratedCase.parts.map((part) => (
              <div key={part.label} className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg)]/60 p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-[var(--brand-text)]">
                      {part.label}.
                    </span>
                    <SubjectBadge subjectId={part.subject} short />
                  </div>
                  <span className="text-xs font-bold tabular-nums text-[var(--fg-muted)]">
                    {formatMarks(part.marks)}
                  </span>
                </div>
                <p className="text-sm font-semibold text-[var(--fg)] m-0 leading-snug">
                  {part.prompt}
                </p>
                <textarea
                  rows={2}
                  disabled={draft.submitted}
                  aria-label={`Case Part ${part.label} answer`}
                  value={draft.caseDrafts[part.label] ?? ''}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      caseDrafts: { ...d.caseDrafts, [part.label]: e.target.value },
                    }))
                  }
                  placeholder="Write your answer here…"
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] p-3 text-sm text-[var(--fg)] outline-none focus:border-[var(--brand)]"
                />
                {draft.submitted && (
                  <div className="rounded-xl border border-[var(--success-border)] bg-[var(--success-soft)] p-3 text-sm text-[var(--fg)]">
                    <strong className="text-[var(--success-text)]">Model Key: </strong>
                    {part.modelAnswer}
                  </div>
                )}
              </div>
            ))}
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setDraft((d) => ({ ...d, activeTab: 'essays' }))}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[var(--fg)] px-5 text-sm font-bold text-[var(--bg)] cursor-pointer"
            >
              Next: Essays
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          </div>
        </section>
      )}

      {/* PART A2: Essays */}
      {draft.activeTab === 'essays' && (
        <section className="space-y-3.5">
          {mock.essays.map((e, idx) => (
            <article key={e.id} className="content-card p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold tabular-nums text-[var(--fg-muted)]">
                    Essay {idx + 1}
                  </span>
                  <SubjectBadge subjectId={e.subject} short />
                </div>
                <span className="rounded-full bg-[var(--warn-soft)] px-2.5 py-0.5 text-xs font-bold text-[var(--warn-text)] tabular-nums">
                  {formatMarks(e.marks)}
                </span>
              </div>
              <h2 className="text-[15px] font-bold text-[var(--fg)] m-0 leading-snug">
                {e.question}
              </h2>
              <SourceNoteBanner note={e.sourceNote} />
              <textarea
                rows={2}
                disabled={draft.submitted}
                aria-label={`Essay ${idx + 1} answer`}
                value={draft.essayDrafts[e.id] ?? ''}
                onChange={(e2) =>
                  setDraft((d) => ({
                    ...d,
                    essayDrafts: { ...d.essayDrafts, [e.id]: e2.target.value },
                  }))
                }
                placeholder="Write your structured points…"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg)] p-3 text-sm text-[var(--fg)] outline-none focus:border-[var(--brand)]"
              />
              {draft.submitted && (
                <div className="rounded-xl border border-[var(--success-border)] bg-[var(--success-soft)] p-3 text-sm text-[var(--fg)]">
                  <strong className="text-[var(--success-text)]">Model Key: </strong>
                  {renderRichText(e.modelAnswer)}
                </div>
              )}
            </article>
          ))}
          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={() => setDraft((d) => ({ ...d, activeTab: 'mcqs' }))}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[var(--fg)] px-5 text-sm font-bold text-[var(--bg)] cursor-pointer"
            >
              Next: 14 MCQs
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          </div>
        </section>
      )}

      {/* PART B: 14 MCQs (Zero Spoilers until submitted!) */}
      {draft.activeTab === 'mcqs' && (
        <section className="space-y-3.5">
          {mock.mcqs.map((q) => {
            const chosen = draft.mcqAnswers[q.id];
            return (
              <article key={q.id} className="content-card p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <SubjectBadge subjectId={q.subject} short />
                    <span className="text-xs font-bold tabular-nums text-[var(--fg-muted)]">
                      {q.code} · {q.tag}
                    </span>
                  </div>
                  <span className="text-xs font-semibold tabular-nums text-[var(--fg-muted)]">
                    1 Mark
                  </span>
                </div>
                <p className="text-[15px] font-bold text-[var(--fg)] m-0 leading-snug">
                  {q.question}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2" role="group" aria-label={`Options for ${q.code}`}>
                  {q.options.map((opt, idx) => {
                    const selected = chosen === idx;
                    const isRight = idx === q.correctIndex;
                    let cls = 'border-[var(--border-subtle)] bg-[var(--bg)] text-[var(--fg)]';
                    if (draft.submitted) {
                      if (isRight) cls = 'border-[var(--success-border)] bg-[var(--success-soft)] text-[var(--success-text)] font-bold';
                      else if (selected && !isRight) cls = 'border-[var(--danger-border)] bg-[var(--danger-soft)] text-[var(--danger-text)]';
                    } else if (selected) {
                      cls = 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand-text)] font-bold';
                    }
                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={draft.submitted}
                        aria-pressed={selected}
                        onClick={() =>
                          setDraft((d) => ({
                            ...d,
                            mcqAnswers: { ...d.mcqAnswers, [q.id]: idx },
                          }))
                        }
                        className={`min-h-[46px] rounded-xl border px-3.5 py-2 text-left text-sm flex items-center gap-2.5 cursor-pointer disabled:cursor-default transition ${cls}`}
                      >
                        <span className="font-bold text-xs">{LETTERS[idx]}</span>
                        <span className="flex-1">{opt}</span>
                        {draft.submitted && isRight && <CheckCircle2 size={16} aria-hidden="true" />}
                        {draft.submitted && selected && !isRight && <XCircle size={16} aria-hidden="true" />}
                      </button>
                    );
                  })}
                </div>
                {draft.submitted && (
                  <p className="text-xs text-[var(--fg-muted)] bg-[var(--surface-muted)]/60 rounded-xl px-3 py-2 m-0">
                    <strong className="text-[var(--fg)]">{q.correctAnswer}: {q.answerLabel}</strong> — {q.explanation}
                  </p>
                )}
              </article>
            );
          })}
          {!draft.submitted && (
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={submitExam}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[var(--brand)] px-7 text-sm font-bold text-white cursor-pointer"
              >
                Submit &amp; Open Grading Rubric
              </button>
            </div>
          )}
        </section>
      )}

      {/* SCORE & COMPLETE RUBRIC */}
      {draft.activeTab === 'rubric' && draft.submitted && (
        <section className="space-y-5">
          <div className="content-card p-6 sm:p-7 flex flex-col sm:flex-row items-center gap-6">
            <ScoreRing percent={percent} />
            <div className="flex-1 text-center sm:text-left space-y-2">
              <h2 className="text-2xl font-bold text-[var(--fg)] m-0 tabular-nums">
                {totalScore} / {rawTotal} Marks
              </h2>
              <p className="text-sm text-[var(--fg-muted)] m-0 tabular-nums">
                Case: {caseScore}/{mock.blueprintMarks.case} · Essays: {essayScore}/{mock.blueprintMarks.essays} · MCQs (auto): {mcqScore}/{mock.blueprintMarks.mcqs}
              </p>
              <p className="text-xs text-[var(--fg-muted)] m-0">
                Score each Case &amp; Essay item below using the official key — your total updates live.
              </p>
              <div className="pt-2 flex flex-wrap justify-center sm:justify-start gap-2.5">
                <button
                  type="button"
                  onClick={recordRubricScore}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[var(--brand)] px-5 text-sm font-bold text-white cursor-pointer"
                >
                  Save Score to History
                </button>
                {savedNotice && (
                  <span role="status" className="inline-flex items-center text-xs font-bold text-[var(--success-text)]">
                    Saved!
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="content-card p-5 space-y-4">
            <h3 className="text-base font-bold text-[var(--fg)] m-0">
              Grade Integrated Case ({caseScore}/{mock.blueprintMarks.case}M)
            </h3>
            {mock.integratedCase.parts.map((p) => (
              <div key={p.label} className="rounded-xl bg-[var(--bg)] p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-bold text-[var(--fg)]">
                    Part {p.label} ({p.subject} · {formatMarks(p.marks)})
                  </span>
                  <div className="flex gap-1.5">
                    {gradeOptions(p.marks).map((val) => (
                      <button
                        key={val}
                        type="button"
                        aria-pressed={(draft.caseGrades[p.label] ?? -1) === val}
                        onClick={() => {
                          setSavedNotice(false);
                          setDraft((d) => ({
                            ...d,
                            caseGrades: { ...d.caseGrades, [p.label]: val },
                          }));
                        }}
                        className={`min-h-[40px] min-w-[48px] rounded-full px-3 text-xs font-bold tabular-nums cursor-pointer ${
                          (draft.caseGrades[p.label] ?? 0) === val && draft.caseGrades[p.label] !== undefined
                            ? 'bg-[var(--brand)] text-white'
                            : 'border border-[var(--border-subtle)] bg-[var(--surface)] text-[var(--fg)]'
                        }`}
                      >
                        {val}M
                      </button>
                    ))}
                  </div>
                </div>
                <p className="text-xs text-[var(--fg-muted)] m-0">{p.modelAnswer}</p>
              </div>
            ))}
          </div>

          <div className="content-card p-5 space-y-3">
            <h3 className="text-base font-bold text-[var(--fg)] m-0">
              Grade Essays ({essayScore}/{mock.blueprintMarks.essays}M)
            </h3>
            {mock.essays.map((e, idx) => (
              <div key={e.id} className="rounded-xl bg-[var(--bg)] p-4 space-y-2">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <p className="text-sm font-semibold text-[var(--fg)] m-0 flex-1">
                    {idx + 1}. {e.question}
                  </p>
                  <div className="flex gap-1.5 shrink-0">
                    {gradeOptions(e.marks).map((val) => (
                      <button
                        key={val}
                        type="button"
                        aria-pressed={(draft.essayGrades[e.id] ?? -1) === val}
                        onClick={() => {
                          setSavedNotice(false);
                          setDraft((d) => ({
                            ...d,
                            essayGrades: { ...d.essayGrades, [e.id]: val },
                          }));
                        }}
                        className={`min-h-[40px] min-w-[48px] rounded-full px-3 text-xs font-bold tabular-nums cursor-pointer ${
                          (draft.essayGrades[e.id] ?? 0) === val && draft.essayGrades[e.id] !== undefined
                            ? 'bg-[var(--brand)] text-white'
                            : 'border border-[var(--border-subtle)] bg-[var(--surface)] text-[var(--fg)]'
                        }`}
                      >
                        {val}M
                      </button>
                    ))}
                  </div>
                </div>
                <p className="text-xs text-[var(--fg-muted)] m-0">{renderRichText(e.modelAnswer)}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
