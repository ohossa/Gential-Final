import { useCallback, useEffect, useState } from 'react';
import { SearchDialog } from './components/SearchDialog';
import { SettingsDialog } from './components/SettingsDialog';
import { Shell } from './components/Shell';
import { ITEM_BY_ID, shuffleCopy } from './lib/bank';
import { navigate, parseHash, type AppRoute } from './lib/router';
import { playFeedback } from './lib/sound';
import {
  appendHistory,
  applyThemePref,
  clearActiveSession,
  clearAllProgress,
  loadActiveSession,
  loadProgress,
  loadSoundEnabled,
  loadThemePref,
  recordCasePart,
  recordItemAttempt,
  saveActiveSession,
  saveProgress,
  saveSoundEnabled,
  toggleFlag,
  type ThemePref,
} from './lib/storage';
import type { ActiveSession, ProgressStore } from './types/bank';
import { CasesView } from './views/CasesView';
import { CramView } from './views/CramView';
import { HistoryView } from './views/HistoryView';
import { HomeView } from './views/HomeView';
import { MockRunnerView, MocksHubView } from './views/MockExamsView';
import { QuizView } from './views/QuizView';
import { RecallTrackerView } from './views/RecallTrackerView';
import { SubjectView } from './views/SubjectView';

export function App() {
  const [route, setRoute] = useState<AppRoute>(() => parseHash(window.location.hash));
  const [progress, setProgress] = useState<ProgressStore>(() => loadProgress());
  const [activeSession, setActiveSession] = useState<ActiveSession | null>(() =>
    loadActiveSession(),
  );
  // Isolated single-item session for #/item/:id so opening search/recall links never wipes an unfinished drill
  const [itemSession, setItemSession] = useState<ActiveSession | null>(null);
  const [themePref, setThemePref] = useState<ThemePref>(() => loadThemePref());
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => loadSoundEnabled());
  const [searchOpen, setSearchOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Hash navigation sync
  useEffect(() => {
    const onHash = () => setRoute(parseHash(window.location.hash));
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // Always snap to top on route change (handles Back/Forward and CSS smooth-scroll)
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [route]);

  // Theme sync + OS color-scheme listener when on System
  useEffect(() => {
    applyThemePref(themePref);
    if (themePref !== 'system' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => applyThemePref('system');
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [themePref]);

  // Global Cmd/Ctrl+K search shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Persist active session
  useEffect(() => {
    saveActiveSession(activeSession);
  }, [activeSession]);

  const startSession = useCallback(
    (opts: {
      title: string;
      subtitle: string;
      backRoute?: string;
      subjectId?: string;
      itemIds: string[];
      mode?: 'study' | 'exam';
      shuffle?: boolean;
      limit?: number;
    }) => {
      const ids = opts.shuffle ? shuffleCopy(opts.itemIds) : opts.itemIds;
      const finalIds = opts.limit && opts.limit > 0 ? ids.slice(0, opts.limit) : ids;
      const next: ActiveSession = {
        id: `sess-${Date.now()}`,
        title: opts.title,
        subtitle: opts.subtitle,
        backRoute: opts.backRoute ?? '#/',
        subjectId: opts.subjectId,
        itemIds: finalIds,
        mode: opts.mode ?? 'study',
        currentIndex: 0,
        answers: {},
        elapsedSeconds: 0,
        submitted: false,
        startedAt: Date.now(),
      };
      setActiveSession(next);
      navigate('#/study');
    },
    [],
  );

  // If user opens a direct #/item/:id link (from search or recall tracker), run it in isolated ephemeral state
  const itemRouteObj = route.page === 'item' ? ITEM_BY_ID.get(route.itemId) : undefined;
  useEffect(() => {
    if (route.page === 'item' && itemRouteObj) {
      setItemSession({
        id: `item-${itemRouteObj.id}-${Date.now()}`,
        title: `${itemRouteObj.subjectLabel} · ${itemRouteObj.code}`,
        subtitle: itemRouteObj.topic,
        backRoute: `#/subject/${itemRouteObj.subject}`,
        subjectId: itemRouteObj.subject,
        itemIds: [itemRouteObj.id],
        mode: 'study',
        currentIndex: 0,
        answers: {},
        elapsedSeconds: 0,
        submitted: false,
        startedAt: Date.now(),
      });
    } else if (route.page !== 'item') {
      setItemSession(null);
    }
  }, [route, itemRouteObj]);

  const handleRecordAttempt = useCallback(
    (itemId: string, status: 'correct' | 'incorrect' | 'review', selectedIndex?: number) => {
      setProgress((prev) => recordItemAttempt(prev, itemId, status, selectedIndex));
      if (status === 'correct') playFeedback('correct', soundEnabled);
      else if (status === 'incorrect') playFeedback('wrong', soundEnabled);
    },
    [soundEnabled],
  );

  const handleToggleFlag = useCallback((itemId: string) => {
    setProgress((prev) => toggleFlag(prev, itemId));
  }, []);

  const handleFinishSession = useCallback(() => {
    const isItemView = route.page === 'item';
    const current = isItemView ? itemSession : activeSession;
    if (!current || current.submitted) return;
    const items = current.itemIds
      .map((id) => ITEM_BY_ID.get(id))
      .filter((x): x is NonNullable<typeof x> => Boolean(x));

    let nextProgress = progress;
    let correct = 0;
    const missedIds: string[] = [];

    for (const item of items) {
      const a = current.answers[item.id];
      if (item.type === 'mcq') {
        const isCorrect = a?.selectedIndex === item.correctIndex;
        if (isCorrect) correct += 1;
        else missedIds.push(item.id);
        if (current.mode === 'exam' && a?.selectedIndex !== undefined) {
          nextProgress = recordItemAttempt(
            nextProgress,
            item.id,
            isCorrect ? 'correct' : 'incorrect',
            a.selectedIndex,
          );
        }
      } else {
        if (a?.selfGrade === 'correct') correct += 1;
        else missedIds.push(item.id);
      }
    }

    const total = items.length;
    const percent = total > 0 ? Math.round((correct / total) * 100) : 0;

    nextProgress = appendHistory(nextProgress, {
      id: `hist-${current.id}`,
      kind: 'drill',
      title: current.title,
      subtitle: current.subtitle,
      subjectId: current.subjectId,
      score: correct,
      total,
      percent,
      durationSeconds: current.elapsedSeconds,
      completedAt: Date.now(),
      missedIds,
    });
    setProgress(nextProgress);
    if (isItemView) {
      setItemSession({ ...current, submitted: true });
    } else {
      setActiveSession({ ...current, submitted: true });
    }
    playFeedback('complete', soundEnabled);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [activeSession, itemSession, progress, route.page, soundEnabled]);

  const handleTickTimer = useCallback(() => {
    setActiveSession((prev) =>
      prev && !prev.submitted ? { ...prev, elapsedSeconds: prev.elapsedSeconds + 1 } : prev,
    );
  }, []);

  const handleTickItemTimer = useCallback(() => {
    setItemSession((prev) =>
      prev && !prev.submitted ? { ...prev, elapsedSeconds: prev.elapsedSeconds + 1 } : prev,
    );
  }, []);

  const handleToggleSound = () => {
    setSoundEnabled((prev) => {
      const next = !prev;
      saveSoundEnabled(next);
      return next;
    });
  };

  return (
    <Shell
      route={route}
      soundEnabled={soundEnabled}
      onToggleSound={handleToggleSound}
      onOpenSearch={() => setSearchOpen(true)}
      onOpenSettings={() => setSettingsOpen(true)}
    >
      {route.page === 'home' && (
        <HomeView
          progress={progress}
          activeSession={activeSession}
          onStartQuickSession={(opts) =>
            startSession({
              title: opts.title,
              subtitle: opts.subtitle,
              itemIds: opts.itemIds,
              shuffle: opts.shuffle,
              limit: opts.limit,
              backRoute: '#/',
            })
          }
          onResumeSession={() => navigate('#/study')}
        />
      )}

      {route.page === 'subject' && (
        <SubjectView
          key={route.subjectId}
          subjectId={route.subjectId}
          progress={progress}
          onStartSession={startSession}
        />
      )}

      {route.page === 'study' && activeSession && (
        <QuizView
          session={activeSession}
          progress={progress}
          onUpdateSession={setActiveSession}
          onTickTimer={handleTickTimer}
          onRecordAttempt={handleRecordAttempt}
          onToggleFlag={handleToggleFlag}
          onFinishSession={handleFinishSession}
          onExit={() => {
            if (activeSession.submitted) {
              clearActiveSession();
              const back = activeSession.backRoute;
              setActiveSession(null);
              navigate(back);
            } else {
              navigate(activeSession.backRoute);
            }
          }}
          onRetryMissed={(missedIds) =>
            startSession({
              title: `Retry Missed — ${activeSession.title}`,
              subtitle: `${missedIds.length} items to master`,
              backRoute: activeSession.backRoute,
              subjectId: activeSession.subjectId,
              itemIds: missedIds,
            })
          }
        />
      )}

      {route.page === 'item' && itemRouteObj && itemSession && (
        <QuizView
          session={itemSession}
          progress={progress}
          onUpdateSession={setItemSession}
          onTickTimer={handleTickItemTimer}
          onRecordAttempt={handleRecordAttempt}
          onToggleFlag={handleToggleFlag}
          onFinishSession={handleFinishSession}
          onExit={() => {
            const back = itemSession.backRoute;
            setItemSession(null);
            navigate(back);
          }}
          onRetryMissed={(missedIds) =>
            startSession({
              title: `Retry Missed — ${itemSession.title}`,
              subtitle: `${missedIds.length} items to master`,
              backRoute: itemSession.backRoute,
              subjectId: itemSession.subjectId,
              itemIds: missedIds,
            })
          }
        />
      )}

      {route.page === 'item' && !itemRouteObj && (
        <div className="mx-auto max-w-2xl px-4 py-16 text-center space-y-4">
          <h1 className="text-2xl font-bold m-0">Question not found</h1>
          <button
            type="button"
            onClick={() => navigate('#/')}
            className="min-h-[44px] rounded-full bg-[var(--brand)] px-6 text-sm font-bold text-white cursor-pointer"
          >
            Back to Overview
          </button>
        </div>
      )}

      {route.page === 'cases' && (
        <CasesView
          initialCaseId={route.caseId}
          progress={progress}
          onGradePart={(caseId, partLabel, grade) =>
            setProgress((prev) => recordCasePart(prev, caseId, partLabel, grade))
          }
        />
      )}

      {route.page === 'mocks' && <MocksHubView progress={progress} />}

      {route.page === 'mock' && (
        <MockRunnerView
          key={route.form}
          form={route.form}
          onSaveMockResult={({ form, title, score, total, durationSeconds, historyId }) => {
            const percent = total > 0 ? Math.round((score / total) * 100) : 0;
            setProgress((prev) =>
              appendHistory(prev, {
                id: historyId,
                kind: 'mock',
                mockForm: form,
                title,
                subtitle: `${score}/${total} marks`,
                score,
                total,
                percent,
                durationSeconds,
                completedAt: Date.now(),
              }),
            );
            playFeedback('complete', soundEnabled);
          }}
        />
      )}

      {route.page === 'recall' && <RecallTrackerView />}

      {route.page === 'cram' && <CramView />}

      {route.page === 'history' && (
        <HistoryView
          progress={progress}
          onRetryMissed={(missedIds, title) =>
            startSession({
              title,
              subtitle: 'Retry missed items',
              itemIds: missedIds,
              backRoute: '#/history',
            })
          }
        />
      )}

      <SearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />
      <SettingsDialog
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        themePref={themePref}
        onChangeTheme={setThemePref}
        progress={progress}
        onImportProgress={(next) => {
          saveProgress(next);
          setProgress(next);
        }}
        onResetAll={() => {
          setProgress(clearAllProgress());
          setActiveSession(null);
        }}
      />
    </Shell>
  );
}
export default App;
