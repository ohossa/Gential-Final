import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Eye,
  Flag,
  Grid,
  RotateCcw,
  X,
  XCircle,
} from 'lucide-react';
import { ScoreRing, SourceNoteBanner, StarRating, SubjectBadge } from '../components/Badges';
import { ITEM_BY_ID } from '../lib/bank';
import { formatDuration, formatMarks, renderRichText } from '../lib/formatText';
import { navigate } from '../lib/router';
import type { ActiveSession, EssayItem, McqItem, ProgressStore, StudyItem } from '../types/bank';

const LETTERS = ['A', 'B', 'C', 'D', 'E'] as const;

export function QuizView({
  session,
  progress,
  onUpdateSession,
  onTickTimer,
  onRecordAttempt,
  onToggleFlag,
  onFinishSession,
  onExit,
  onRetryMissed,
}: {
  session: ActiveSession;
  progress: ProgressStore;
  onUpdateSession: (next: ActiveSession | ((prev: ActiveSession | null) => ActiveSession | null)) => void;
  onTickTimer: () => void;
  onRecordAttempt: (
    itemId: string,
    status: 'correct' | 'incorrect' | 'review',
    selectedIndex?: number,
  ) => void;
  onToggleFlag: (itemId: string) => void;
  onFinishSession: () => void;
  onExit: () => void;
  onRetryMissed: (missedIds: string[]) => void;
}) {
  const [showTimer, setShowTimer] = useState(true);
  const [mapOpen, setMapOpen] = useState(false);
  const [confirmFinish, setConfirmFinish] = useState(false);
  const [reviewFilter, setReviewFilter] = useState<'all' | 'correct' | 'wrong' | 'flagged'>('all');
  const mapDialogRef = useRef<HTMLDialogElement>(null);

  const items = useMemo(
    () =>
      session.itemIds
        .map((id) => ITEM_BY_ID.get(id))
        .filter((x): x is StudyItem => Boolean(x)),
    [session.itemIds],
  );

  const safeIndex = items.length > 0 ? Math.min(Math.max(0, session.currentIndex), items.length - 1) : 0;
  const currentItem = items[safeIndex];
  const currentAns = currentItem ? session.answers[currentItem.id] : undefined;
  const flagSet = useMemo(() => new Set(progress.flagged), [progress.flagged]);

  // Timer tick (functional updater in parent prevents overwriting concurrent answers)
  useEffect(() => {
    if (session.submitted) return;
    const id = window.setInterval(onTickTimer, 1000);
    return () => window.clearInterval(id);
  }, [session.submitted, onTickTimer]);

  // Sync navigator dialog
  useEffect(() => {
    const d = mapDialogRef.current;
    if (!d) return;
    if (mapOpen && !d.open) d.showModal();
    if (!mapOpen && d.open) d.close();
  }, [mapOpen]);

  // Keep keyboard handler fresh without re-attaching listeners on 1-second timer ticks
  const keyHandlerRef = useRef<(e: KeyboardEvent) => void>(() => {});
  keyHandlerRef.current = (e: KeyboardEvent) => {
    if (session.submitted || !currentItem || mapOpen) return;
    const target = e.target as HTMLElement | null;
    const typing =
      target &&
      (target.tagName === 'TEXTAREA' ||
        target.tagName === 'INPUT' ||
        target.tagName === 'SELECT');
    const onButton = target?.tagName === 'BUTTON' || target?.tagName === 'A';
    if (e.metaKey || e.ctrlKey || e.altKey || typing) return;

    const key = e.key.toLowerCase();
    if (key === 'arrowright') {
      e.preventDefault();
      goTo(Math.min(items.length - 1, safeIndex + 1));
    } else if (key === 'arrowleft') {
      e.preventDefault();
      goTo(Math.max(0, safeIndex - 1));
    } else if (key === 'f') {
      e.preventDefault();
      onToggleFlag(currentItem.id);
    } else if (key === 'enter' && !onButton && currentAns && (currentAns.selectedIndex !== undefined || currentAns.selfGrade)) {
      e.preventDefault();
      if (safeIndex < items.length - 1) goTo(safeIndex + 1);
    } else if (currentItem.type === 'mcq' && (session.mode === 'exam' || currentAns?.selectedIndex === undefined)) {
      const idx = 'abcde'.indexOf(key) >= 0 ? 'abcde'.indexOf(key) : '12345'.indexOf(key);
      if (idx >= 0 && idx < currentItem.options.length) {
        e.preventDefault();
        selectMcq(currentItem, idx);
      }
    } else if (currentItem.type === 'essay' && (key === 'r' || (key === ' ' && !onButton))) {
      e.preventDefault();
      revealEssay(currentItem.id);
    }
  };

  useEffect(() => {
    const listener = (e: KeyboardEvent) => keyHandlerRef.current(e);
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, []);

  const goTo = (index: number) => {
    onUpdateSession((prev) => (prev ? { ...prev, currentIndex: index } : prev));
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const selectMcq = (item: McqItem, optIdx: number) => {
    const existing = session.answers[item.id];
    if (session.mode === 'study' && existing?.selectedIndex !== undefined) return;
    onUpdateSession((prev) => {
      if (!prev) return prev;
      const cur = prev.answers[item.id];
      if (prev.mode === 'study' && cur?.selectedIndex !== undefined) return prev;
      return {
        ...prev,
        answers: {
          ...prev.answers,
          [item.id]: { ...cur, selectedIndex: optIdx },
        },
      };
    });
    if (session.mode === 'study') {
      onRecordAttempt(
        item.id,
        optIdx === item.correctIndex ? 'correct' : 'incorrect',
        optIdx,
      );
    }
  };

  const revealEssay = (itemId: string) => {
    onUpdateSession((prev) =>
      prev
        ? {
            ...prev,
            answers: { ...prev.answers, [itemId]: { ...prev.answers[itemId], revealed: true } },
          }
        : prev,
    );
  };

  const gradeEssay = (item: EssayItem, grade: 'correct' | 'review') => {
    onUpdateSession((prev) =>
      prev
        ? {
            ...prev,
            answers: {
              ...prev.answers,
              [item.id]: { ...prev.answers[item.id], revealed: true, selfGrade: grade },
            },
          }
        : prev,
    );
    onRecordAttempt(item.id, grade);
  };

  const setDraft = (itemId: string, draft: string) => {
    onUpdateSession((prev) =>
      prev
        ? {
            ...prev,
            answers: { ...prev.answers, [itemId]: { ...prev.answers[itemId], draft } },
          }
        : prev,
    );
  };

  // Compute live tally
  const answeredCount = items.filter((item) => {
    const a = session.answers[item.id];
    return item.type === 'mcq' ? a?.selectedIndex !== undefined : Boolean(a?.selfGrade);
  }).length;
  const correctCount = items.filter((item) => {
    const a = session.answers[item.id];
    return item.type === 'mcq'
      ? a?.selectedIndex === item.correctIndex
      : a?.selfGrade === 'correct';
  }).length;
  const missedIds = items
    .filter((item) => {
      const a = session.answers[item.id];
      if (item.type === 'mcq') return a?.selectedIndex !== item.correctIndex;
      return a?.selfGrade !== 'correct';
    })
    .map((i) => i.id);

  // RESULTS DASHBOARD
  if (session.submitted) {
    const percent = items.length > 0 ? Math.round((correctCount / items.length) * 100) : 0;
    const filteredReview = items.filter((item) => {
      const a = session.answers[item.id];
      const ok =
        item.type === 'mcq'
          ? a?.selectedIndex === item.correctIndex
          : a?.selfGrade === 'correct';
      if (reviewFilter === 'correct') return ok;
      if (reviewFilter === 'wrong') return !ok;
      if (reviewFilter === 'flagged') return flagSet.has(item.id);
      return true;
    });

    return (
      <div className="animate-view-enter mx-auto max-w-4xl px-4 py-8 sm:px-6 space-y-6">
        <button
          type="button"
          onClick={onExit}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--surface)] px-4 text-sm font-semibold text-[var(--fg)] hover:border-[var(--border-strong)] cursor-pointer"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Back
        </button>

        <section className="content-card p-6 sm:p-8 flex flex-col sm:flex-row items-center gap-7">
          <ScoreRing percent={percent} />
          <div className="flex-1 text-center sm:text-left">
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--fg-muted)] m-0">
              Session Complete
            </p>
            <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-[var(--fg)] m-0">
              {session.title}
            </h1>
            <p className="mt-1 text-sm text-[var(--fg-muted)] m-0">
              {correctCount} of {items.length} correct · {formatDuration(session.elapsedSeconds)}
            </p>
            <div className="mt-5 flex flex-wrap justify-center sm:justify-start gap-2.5">
              {missedIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => onRetryMissed(missedIds)}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[var(--brand)] px-5 text-sm font-bold text-white cursor-pointer"
                >
                  <RotateCcw size={15} aria-hidden="true" />
                  Retry Missed ({missedIds.length})
                </button>
              )}
              <button
                type="button"
                onClick={onExit}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--surface)] px-5 text-sm font-semibold text-[var(--fg)] cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </section>

        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Review filter">
          {(
            [
              { id: 'all', label: `All (${items.length})` },
              { id: 'correct', label: `Correct (${correctCount})` },
              { id: 'wrong', label: `Missed / Review (${missedIds.length})` },
              { id: 'flagged', label: `Flagged (${items.filter((i) => flagSet.has(i.id)).length})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={reviewFilter === tab.id}
              onClick={() => setReviewFilter(tab.id)}
              className={`min-h-[40px] rounded-full px-4 text-xs font-semibold cursor-pointer ${
                reviewFilter === tab.id
                  ? 'bg-[var(--fg)] text-[var(--bg)]'
                  : 'border border-[var(--border-subtle)] bg-[var(--surface)] text-[var(--fg-muted)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="space-y-3">
          {filteredReview.map((item) => {
            const a = session.answers[item.id];
            const ok =
              item.type === 'mcq'
                ? a?.selectedIndex === item.correctIndex
                : a?.selfGrade === 'correct';
            return (
              <article key={item.id} className="content-card p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <SubjectBadge subjectId={item.subject} short />
                    <span className="text-xs font-bold tabular-nums text-[var(--fg-muted)]">
                      {item.code}
                    </span>
                    <StarRating stars={item.stars} />
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      ok
                        ? 'bg-[var(--success-soft)] text-[var(--success-text)]'
                        : 'bg-[var(--danger-soft)] text-[var(--danger-text)]'
                    }`}
                  >
                    {ok ? <CheckCircle2 size={13} aria-hidden="true" /> : <XCircle size={13} aria-hidden="true" />}
                    {ok ? 'Correct' : item.type === 'essay' ? 'Review' : 'Missed'}
                  </span>
                </div>
                <p className="text-[15px] font-semibold text-[var(--fg)] m-0 leading-snug">
                  {item.question}
                </p>
                {item.type === 'mcq' ? (
                  <div className="rounded-xl bg-[var(--surface-muted)]/70 p-3 text-sm space-y-1">
                    {a?.selectedIndex !== undefined && a.selectedIndex !== item.correctIndex && (
                      <p className="m-0 text-[var(--danger-text)] font-medium">
                        Your choice: {LETTERS[a.selectedIndex]} — {item.options[a.selectedIndex]}
                      </p>
                    )}
                    <p className="m-0 text-[var(--success-text)] font-semibold">
                      Correct: {item.correctAnswer} — {item.options[item.correctIndex]}
                    </p>
                    <p className="m-0 text-[var(--fg-muted)] pt-1">{item.explanation}</p>
                  </div>
                ) : (
                  <div className="rounded-xl bg-[var(--surface-muted)]/70 p-3 text-sm text-[var(--fg)] space-y-1">
                    {item.answerPoints.map((pt, i) => (
                      <p key={i} className="m-0 leading-relaxed">
                        • {renderRichText(pt)}
                      </p>
                    ))}
                  </div>
                )}
              </article>
            );
          })}
          {filteredReview.length === 0 && (
            <p className="text-center py-8 text-sm text-[var(--fg-muted)]">
              No questions in this filter.
            </p>
          )}
        </div>
      </div>
    );
  }

  if (!currentItem) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <p className="text-[var(--fg-muted)]">Session is empty.</p>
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

  const pct = Math.round(((session.currentIndex + 1) / items.length) * 100);
  const isFlagged = flagSet.has(currentItem.id);
  const showMcqFeedback =
    currentItem.type === 'mcq' &&
    session.mode === 'study' &&
    currentAns?.selectedIndex !== undefined;

  return (
    <div className="animate-view-enter mx-auto max-w-3xl px-4 py-5 sm:px-6 sm:py-7 space-y-5">
      {/* Compact Session Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onExit}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--surface)] px-4 text-sm font-semibold text-[var(--fg)] hover:border-[var(--border-strong)] cursor-pointer"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Exit
        </button>

        <div className="text-center min-w-0 flex-1 hidden sm:block">
          <p className="text-sm font-bold text-[var(--fg)] truncate m-0">{session.title}</p>
          <p className="text-xs text-[var(--fg-muted)] truncate m-0">{session.subtitle}</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowTimer((t) => !t)}
            aria-label={showTimer ? 'Hide timer' : 'Show timer'}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--surface)] px-3.5 text-xs font-bold tabular-nums text-[var(--fg)] cursor-pointer"
          >
            <Clock size={14} aria-hidden="true" />
            {showTimer ? formatDuration(session.elapsedSeconds) : 'Hidden'}
          </button>

          <button
            type="button"
            onClick={() => setMapOpen(true)}
            aria-label="Open question navigator"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--surface)] px-3.5 text-xs font-bold tabular-nums text-[var(--fg)] cursor-pointer"
          >
            <Grid size={14} aria-hidden="true" />
            {session.currentIndex + 1}/{items.length}
          </button>
        </div>
      </div>

      {/* Slim Progress Bar */}
      <div
        className="h-2 w-full rounded-full bg-[var(--surface-muted)] overflow-hidden"
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`Question ${session.currentIndex + 1} of ${items.length}`}
      >
        <div
          className="h-full rounded-full bg-[var(--brand)] transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>

      {/* Question Card (opaque content surface — zero glass!) */}
      <article className="content-card p-5 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <SubjectBadge subjectId={currentItem.subject} />
            <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg)] px-2.5 py-0.5 text-xs font-bold tabular-nums text-[var(--fg)]">
              {currentItem.code}
            </span>
            <span className="rounded-full bg-[var(--surface-muted)] px-2.5 py-0.5 text-xs font-semibold text-[var(--fg-muted)]">
              {currentItem.type === 'mcq'
                ? 'Multiple Choice'
                : currentItem.subtype === 'spot-case'
                  ? 'Spot Case'
                  : currentItem.subtype === 'extended'
                    ? 'Extended Essay'
                    : 'Essay'}
            </span>
            {currentItem.type === 'essay' && formatMarks(currentItem.marks) && (
              <span className="rounded-full bg-[var(--warn-soft)] px-2.5 py-0.5 text-xs font-bold text-[var(--warn-text)] tabular-nums">
                {formatMarks(currentItem.marks)}
              </span>
            )}
            <StarRating stars={currentItem.stars} />
          </div>

          <button
            type="button"
            onClick={() => onToggleFlag(currentItem.id)}
            aria-pressed={isFlagged}
            aria-label={isFlagged ? 'Remove flag' : 'Flag question for review'}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full border px-3 text-xs font-semibold cursor-pointer transition ${
              isFlagged
                ? 'border-[var(--warn-border)] bg-[var(--warn-soft)] text-[var(--warn-text)]'
                : 'border-[var(--border-subtle)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)]'
            }`}
          >
            <Flag size={14} fill={isFlagged ? 'currentColor' : 'none'} aria-hidden="true" />
            <span>{isFlagged ? 'Flagged' : 'Flag'}</span>
          </button>
        </div>

        {/* Topic / Source metadata */}
        <p className="text-xs font-medium text-[var(--fg-muted)] m-0">
          {currentItem.topic} · PDF p.{currentItem.sourcePage}
        </p>

        <h1 className="text-lg sm:text-[21px] font-bold leading-snug text-[var(--fg)] m-0">
          {renderRichText(currentItem.question)}
        </h1>

        <SourceNoteBanner note={currentItem.sourceNote} />

        {/* MCQ Answer Area */}
        {currentItem.type === 'mcq' && (
          <div className="space-y-2.5" role="group" aria-label="Answer choices">
            {currentItem.options.map((opt, idx) => {
              const selected = currentAns?.selectedIndex === idx;
              const isCorrect = idx === currentItem.correctIndex;
              let stateClass =
                'border-[var(--border-subtle)] bg-[var(--bg)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)]';
              let badgeClass = 'bg-[var(--surface)] text-[var(--fg-muted)] border border-[var(--border-subtle)]';
              let animClass = '';

              if (showMcqFeedback) {
                if (isCorrect) {
                  stateClass = 'border-[var(--success-border)] bg-[var(--success-soft)]';
                  badgeClass = 'bg-[var(--success)] text-white border-transparent';
                  if (selected) animClass = 'animate-correct';
                } else if (selected && !isCorrect) {
                  stateClass = 'border-[var(--danger-border)] bg-[var(--danger-soft)]';
                  badgeClass = 'bg-[var(--danger)] text-white border-transparent';
                  animClass = 'animate-wrong';
                } else {
                  stateClass = 'border-[var(--border-subtle)] bg-[var(--bg)] opacity-60';
                }
              } else if (selected) {
                stateClass = 'border-[var(--brand)] bg-[var(--brand-soft)]';
                badgeClass = 'bg-[var(--brand)] text-white border-transparent';
              }

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={showMcqFeedback}
                  aria-pressed={selected}
                  onClick={() => selectMcq(currentItem, idx)}
                  className={`w-full min-h-[54px] rounded-2xl border px-4 py-3 text-left flex items-center gap-3.5 transition cursor-pointer disabled:cursor-default ${stateClass} ${animClass}`}
                >
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-bold tabular-nums ${badgeClass}`}
                  >
                    {LETTERS[idx]}
                  </span>
                  <span className="flex-1 text-[15px] font-medium text-[var(--fg)] leading-snug">
                    {opt}
                  </span>
                  {showMcqFeedback && isCorrect && (
                    <CheckCircle2 size={20} className="shrink-0 text-[var(--success)]" aria-hidden="true" />
                  )}
                  {showMcqFeedback && selected && !isCorrect && (
                    <XCircle size={20} className="shrink-0 text-[var(--danger)]" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* MCQ Feedback & Explanation */}
        {showMcqFeedback && (
          <div
            role="status"
            aria-live="polite"
            className={`rounded-2xl border p-4 space-y-1.5 ${
              currentAns?.selectedIndex === currentItem.correctIndex
                ? 'border-[var(--success-border)] bg-[var(--success-soft)]'
                : 'border-[var(--danger-border)] bg-[var(--danger-soft)]'
            }`}
          >
            <p
              className={`text-sm font-bold m-0 ${
                currentAns?.selectedIndex === currentItem.correctIndex
                  ? 'text-[var(--success-text)]'
                  : 'text-[var(--danger-text)]'
              }`}
            >
              {currentAns?.selectedIndex === currentItem.correctIndex
                ? `Correct — ${currentItem.correctAnswer}: ${currentItem.answerLabel}`
                : `Incorrect — Answer is ${currentItem.correctAnswer}: ${currentItem.answerLabel}`}
            </p>
            <p className="text-sm text-[var(--fg)] leading-relaxed m-0">
              {currentItem.explanation}
            </p>
          </div>
        )}

        {/* Essay Active Recall Area */}
        {currentItem.type === 'essay' && (
          <div className="space-y-4">
            <div>
              <label
                htmlFor={`draft-${currentItem.id}`}
                className="block text-xs font-bold uppercase tracking-wider text-[var(--fg-muted)] mb-1.5"
              >
                Your Notes / Active Recall (Optional)
              </label>
              <textarea
                id={`draft-${currentItem.id}`}
                rows={3}
                value={currentAns?.draft ?? ''}
                onChange={(e) => setDraft(currentItem.id, e.target.value)}
                placeholder="Write key points from memory before revealing the model answer…"
                className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg)] p-3.5 text-sm text-[var(--fg)] placeholder:text-[var(--fg-muted)] focus:border-[var(--brand)] outline-none resize-y"
              />
            </div>

            {!currentAns?.revealed ? (
              <button
                type="button"
                onClick={() => revealEssay(currentItem.id)}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[var(--fg)] px-6 text-sm font-bold text-[var(--bg)] hover:opacity-90 cursor-pointer transition"
              >
                <Eye size={16} aria-hidden="true" />
                Reveal Model Answer
              </button>
            ) : (
              <div className="space-y-4">
                <div className="rounded-2xl border border-[var(--success-border)] bg-[var(--success-soft)] p-4 sm:p-5 space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-[var(--success-text)] m-0">
                    Model Answer
                  </p>
                  <ul className="space-y-1.5 pl-4 m-0 text-[15px] text-[var(--fg)] leading-relaxed">
                    {currentItem.answerPoints.map((pt, i) => (
                      <li key={i}>{renderRichText(pt)}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[var(--fg-muted)] mb-2 m-0">
                    Self-grading
                  </p>
                  <div className="flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      aria-pressed={currentAns.selfGrade === 'correct'}
                      onClick={() => gradeEssay(currentItem, 'correct')}
                      className={`inline-flex min-h-[46px] flex-1 min-w-[140px] items-center justify-center gap-2 rounded-2xl border px-4 text-sm font-bold cursor-pointer transition ${
                        currentAns.selfGrade === 'correct'
                          ? 'bg-[var(--success)] text-white border-transparent'
                          : 'border-[var(--success-border)] bg-[var(--success-soft)] text-[var(--success-text)]'
                      }`}
                    >
                      <CheckCircle2 size={17} aria-hidden="true" />
                      Got It Right
                    </button>
                    <button
                      type="button"
                      aria-pressed={currentAns.selfGrade === 'review'}
                      onClick={() => gradeEssay(currentItem, 'review')}
                      className={`inline-flex min-h-[46px] flex-1 min-w-[140px] items-center justify-center gap-2 rounded-2xl border px-4 text-sm font-bold cursor-pointer transition ${
                        currentAns.selfGrade === 'review'
                          ? 'bg-[var(--warn)] text-white border-transparent'
                          : 'border-[var(--warn-border)] bg-[var(--warn-soft)] text-[var(--warn-text)]'
                      }`}
                    >
                      <RotateCcw size={16} aria-hidden="true" />
                      Needs Review
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </article>

      {/* Bottom Controls */}
      <div className="flex items-center justify-between gap-3 pt-1">
        <button
          type="button"
          disabled={session.currentIndex === 0}
          onClick={() => goTo(session.currentIndex - 1)}
          className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--surface)] px-5 text-sm font-semibold text-[var(--fg)] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Previous
        </button>

        <span className="hidden sm:inline text-xs font-semibold tabular-nums text-[var(--fg-muted)]">
          {answeredCount}/{items.length} answered
        </span>

        {session.currentIndex < items.length - 1 ? (
          <button
            type="button"
            onClick={() => goTo(session.currentIndex + 1)}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[var(--fg)] px-6 text-sm font-bold text-[var(--bg)] hover:opacity-90 cursor-pointer transition"
          >
            Next
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onFinishSession}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[var(--brand)] px-6 text-sm font-bold text-white hover:opacity-95 cursor-pointer transition"
          >
            Finish &amp; Review
          </button>
        )}
      </div>

      {/* Question Grid Navigator Dialog */}
      <dialog
        ref={mapDialogRef}
        className="app-dialog"
        aria-labelledby="nav-map-title"
        onCancel={(e) => {
          e.preventDefault();
          setMapOpen(false);
        }}
        onClick={(e) => {
          if (e.target === mapDialogRef.current) setMapOpen(false);
        }}
      >
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
          <div>
            <h2 id="nav-map-title" className="text-lg font-bold m-0">
              Question Navigator
            </h2>
            <p className="text-xs text-[var(--fg-muted)] m-0">
              {answeredCount}/{items.length} answered · {flagSet.size} flagged total
            </p>
          </div>
          <button
            type="button"
            onClick={() => setMapOpen(false)}
            aria-label="Close navigator"
            className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-[var(--surface-muted)] cursor-pointer"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto max-h-[60dvh]">
          <div className="grid grid-cols-6 sm:grid-cols-10 gap-2">
            {items.map((item, idx) => {
              const a = session.answers[item.id];
              const isCur = idx === session.currentIndex;
              const fl = flagSet.has(item.id);
              let cls = 'bg-[var(--bg)] text-[var(--fg-muted)] border-[var(--border-subtle)]';
              if (session.mode === 'study') {
                if (item.type === 'mcq' && a?.selectedIndex !== undefined) {
                  cls =
                    a.selectedIndex === item.correctIndex
                      ? 'bg-[var(--success-soft)] text-[var(--success-text)] border-[var(--success-border)]'
                      : 'bg-[var(--danger-soft)] text-[var(--danger-text)] border-[var(--danger-border)]';
                } else if (item.type === 'essay' && a?.selfGrade) {
                  cls =
                    a.selfGrade === 'correct'
                      ? 'bg-[var(--success-soft)] text-[var(--success-text)] border-[var(--success-border)]'
                      : 'bg-[var(--warn-soft)] text-[var(--warn-text)] border-[var(--warn-border)]';
                }
              } else if (a?.selectedIndex !== undefined || a?.selfGrade) {
                cls = 'bg-[var(--brand-soft)] text-[var(--brand-text)] border-[var(--brand)]';
              }
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    goTo(idx);
                    setMapOpen(false);
                  }}
                  aria-label={`Question ${idx + 1}${fl ? ', flagged' : ''}`}
                  className={`relative h-10 rounded-xl border text-xs font-bold tabular-nums cursor-pointer ${cls} ${
                    isCur ? 'ring-2 ring-[var(--fg)] ring-offset-1 ring-offset-[var(--surface)]' : ''
                  }`}
                >
                  {idx + 1}
                  {fl && (
                    <span
                      className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full bg-[var(--warn)]"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
        <div className="flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] px-5 py-3">
          {!confirmFinish ? (
            <button
              type="button"
              onClick={() => setConfirmFinish(true)}
              className="min-h-[42px] rounded-full bg-[var(--brand)] px-5 text-xs font-bold text-white cursor-pointer"
            >
              Finish &amp; Score Now
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setConfirmFinish(false);
                  setMapOpen(false);
                  onFinishSession();
                }}
                className="min-h-[42px] rounded-full bg-[var(--danger)] px-4 text-xs font-bold text-white cursor-pointer"
              >
                Confirm Finish
              </button>
              <button
                type="button"
                onClick={() => setConfirmFinish(false)}
                className="min-h-[42px] rounded-full border border-[var(--border-subtle)] px-3.5 text-xs font-semibold text-[var(--fg)] cursor-pointer"
              >
                Keep Going
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={() => {
              setConfirmFinish(false);
              setMapOpen(false);
            }}
            className="min-h-[42px] rounded-full border border-[var(--border-subtle)] px-4 text-xs font-semibold text-[var(--fg)] cursor-pointer"
          >
            Close
          </button>
        </div>
      </dialog>
    </div>
  );
}
