import type { ActiveSession, HistoryEntry, MockDraft, ProgressStore } from '../types/bank';

const PROGRESS_KEY = 'ug1-progress-v1';
const SESSION_KEY = 'ug1-active-session-v1';
const THEME_KEY = 'ug1-theme';
const SOUND_KEY = 'ug1-sound';
const MOCK_DRAFT_PREFIX = 'ug1-mock-draft-';

export function emptyProgress(): ProgressStore {
  return {
    version: 1,
    items: {},
    cases: {},
    flagged: [],
    history: [],
    streak: { lastDate: null, days: 0 },
  };
}

function todayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function touchStreak(progress: ProgressStore): ProgressStore {
  const today = todayKey();
  if (progress.streak.lastDate === today) return progress;
  let days = 1;
  if (progress.streak.lastDate) {
    const prev = new Date(`${progress.streak.lastDate}T00:00:00`);
    const now = new Date(`${today}T00:00:00`);
    const diffDays = Math.round((now.getTime() - prev.getTime()) / 86_400_000);
    if (diffDays === 1) days = progress.streak.days + 1;
  }
  return { ...progress, streak: { lastDate: today, days } };
}

const VALID_STATUSES = new Set(['correct', 'incorrect', 'review']);
const VALID_CASE_GRADES = new Set(['got-it', 'review']);

function sanitizeItems(raw: unknown): ProgressStore['items'] {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: ProgressStore['items'] = {};
  for (const [id, entry] of Object.entries(raw as Record<string, unknown>)) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
    const e = entry as Record<string, unknown>;
    if (typeof e.status !== 'string' || !VALID_STATUSES.has(e.status)) continue;
    out[id] = {
      status: e.status as 'correct' | 'incorrect' | 'review',
      selectedIndex:
        typeof e.selectedIndex === 'number' && Number.isFinite(e.selectedIndex)
          ? e.selectedIndex
          : undefined,
      attempts: typeof e.attempts === 'number' && Number.isFinite(e.attempts) && e.attempts >= 0 ? e.attempts : 1,
      lastSeenAt: typeof e.lastSeenAt === 'number' && Number.isFinite(e.lastSeenAt) ? e.lastSeenAt : 0,
    };
  }
  return out;
}

function sanitizeCases(raw: unknown): ProgressStore['cases'] {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: ProgressStore['cases'] = {};
  for (const [id, entry] of Object.entries(raw as Record<string, unknown>)) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
    const e = entry as Record<string, unknown>;
    const completedParts: Record<string, 'got-it' | 'review'> = {};
    if (e.completedParts && typeof e.completedParts === 'object' && !Array.isArray(e.completedParts)) {
      for (const [part, grade] of Object.entries(e.completedParts as Record<string, unknown>)) {
        if (typeof grade === 'string' && VALID_CASE_GRADES.has(grade)) {
          completedParts[part] = grade as 'got-it' | 'review';
        }
      }
    }
    out[id] = {
      completedParts,
      lastSeenAt: typeof e.lastSeenAt === 'number' && Number.isFinite(e.lastSeenAt) ? e.lastSeenAt : 0,
    };
  }
  return out;
}

function normalizeStore(candidate: Partial<ProgressStore>): ProgressStore {
  return {
    version: 1,
    items: sanitizeItems(candidate.items),
    cases: sanitizeCases(candidate.cases),
    flagged: Array.isArray(candidate.flagged) ? candidate.flagged.filter((x) => typeof x === 'string') : [],
    history: Array.isArray(candidate.history)
      ? candidate.history.filter((h) => h && typeof h === 'object' && typeof h.id === 'string').slice(0, 60)
      : [],
    streak:
      candidate.streak && typeof candidate.streak === 'object'
        ? {
            lastDate: typeof candidate.streak.lastDate === 'string' ? candidate.streak.lastDate : null,
            days: typeof candidate.streak.days === 'number' && Number.isFinite(candidate.streak.days) ? candidate.streak.days : 0,
          }
        : { lastDate: null, days: 0 },
  };
}

export function loadProgress(): ProgressStore {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return emptyProgress();
    const parsed = JSON.parse(raw) as Partial<ProgressStore>;
    if (!parsed || typeof parsed !== 'object') return emptyProgress();
    return normalizeStore(parsed);
  } catch {
    return emptyProgress();
  }
}

export function saveProgress(store: ProgressStore): void {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(store));
  } catch {
    // Storage quota or private browsing — fail gracefully without breaking study flow
  }
}

export function recordItemAttempt(
  store: ProgressStore,
  itemId: string,
  status: 'correct' | 'incorrect' | 'review',
  selectedIndex?: number,
): ProgressStore {
  const prev = store.items[itemId];
  const updated = touchStreak({
    ...store,
    items: {
      ...store.items,
      [itemId]: {
        status,
        selectedIndex,
        attempts: (prev?.attempts ?? 0) + 1,
        lastSeenAt: Date.now(),
      },
    },
  });
  saveProgress(updated);
  return updated;
}

export function toggleFlag(store: ProgressStore, itemId: string): ProgressStore {
  const exists = store.flagged.includes(itemId);
  const flagged = exists
    ? store.flagged.filter((id) => id !== itemId)
    : [...store.flagged, itemId];
  const updated = { ...store, flagged };
  saveProgress(updated);
  return updated;
}

export function recordCasePart(
  store: ProgressStore,
  caseId: string,
  partLabel: string,
  grade: 'got-it' | 'review',
): ProgressStore {
  const prev = store.cases[caseId] ?? { completedParts: {}, lastSeenAt: 0 };
  const updated = touchStreak({
    ...store,
    cases: {
      ...store.cases,
      [caseId]: {
        completedParts: { ...prev.completedParts, [partLabel]: grade },
        lastSeenAt: Date.now(),
      },
    },
  });
  saveProgress(updated);
  return updated;
}

export function appendHistory(store: ProgressStore, entry: HistoryEntry): ProgressStore {
  const existingIdx = store.history.findIndex((h) => h.id === entry.id);
  const nextHistory =
    existingIdx >= 0
      ? store.history.map((h, i) => (i === existingIdx ? entry : h))
      : [entry, ...store.history];
  const updated = touchStreak({
    ...store,
    history: nextHistory.slice(0, 60),
  });
  saveProgress(updated);
  return updated;
}

export function clearAllProgress(): ProgressStore {
  const fresh = emptyProgress();
  saveProgress(fresh);
  clearActiveSession();
  for (const form of ['A', 'B', 'C'] as const) {
    clearMockDraft(form);
  }
  return fresh;
}

export function exportProgressJson(store: ProgressStore): string {
  return JSON.stringify({ app: 'FINAL-UROGENITAL-1', exportedAt: new Date().toISOString(), progress: store }, null, 2);
}

export function parseImportedProgress(raw: string): ProgressStore | null {
  try {
    const parsed = JSON.parse(raw) as { progress?: Partial<ProgressStore> } & Partial<ProgressStore>;
    const candidate = parsed.progress ?? parsed;
    if (!candidate || typeof candidate !== 'object' || !candidate.items || typeof candidate.items !== 'object' || Array.isArray(candidate.items)) {
      return null;
    }
    return normalizeStore(candidate);
  } catch {
    return null;
  }
}

export function loadActiveSession(): ActiveSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as ActiveSession;
    if (!s || !Array.isArray(s.itemIds) || s.itemIds.length === 0) return null;
    return s;
  } catch {
    return null;
  }
}

export function saveActiveSession(session: ActiveSession | null): void {
  try {
    if (!session) localStorage.removeItem(SESSION_KEY);
    else localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearActiveSession(): void {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {}
}

export function loadMockDraft(form: 'A' | 'B' | 'C'): MockDraft | null {
  try {
    const raw = localStorage.getItem(`${MOCK_DRAFT_PREFIX}${form}`);
    if (!raw) return null;
    return JSON.parse(raw) as MockDraft;
  } catch {
    return null;
  }
}

export function saveMockDraft(draft: MockDraft): void {
  try {
    localStorage.setItem(`${MOCK_DRAFT_PREFIX}${draft.form}`, JSON.stringify(draft));
  } catch {}
}

export function clearMockDraft(form: 'A' | 'B' | 'C'): void {
  try {
    localStorage.removeItem(`${MOCK_DRAFT_PREFIX}${form}`);
  } catch {}
}

export type ThemePref = 'system' | 'light' | 'dark';

export function loadThemePref(): ThemePref {
  try {
    const v = localStorage.getItem(THEME_KEY);
    if (v === 'light' || v === 'dark' || v === 'system') return v;
  } catch {}
  return 'system';
}

export function applyThemePref(pref: ThemePref): boolean {
  const sysDark =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;
  const isDark = pref === 'dark' ? true : pref === 'light' ? false : sysDark;
  document.documentElement.classList.toggle('dark', isDark);
  document.documentElement.style.colorScheme = isDark ? 'dark' : 'light';
  try {
    if (pref === 'system') localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, pref);
  } catch {}
  return isDark;
}

export function loadSoundEnabled(): boolean {
  try {
    return localStorage.getItem(SOUND_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveSoundEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(SOUND_KEY, enabled ? '1' : '0');
  } catch {}
}
