import rawBank from '../data/question-bank.json';
import type {
  CaseItem,
  EssayItem,
  McqItem,
  MockExam,
  ProgressStore,
  QuestionBank,
  StudyItem,
} from '../types/bank';

export const BANK: QuestionBank = rawBank as unknown as QuestionBank;

export const ALL_MCQS: McqItem[] = [...BANK.mcqs, ...BANK.predictedMcqs];
export const ALL_ESSAYS: EssayItem[] = [...BANK.essays, ...BANK.predictedEssays];
export const ALL_STUDY_ITEMS: StudyItem[] = [...ALL_MCQS, ...ALL_ESSAYS];

export const ITEM_BY_ID: ReadonlyMap<string, StudyItem> = new Map(
  ALL_STUDY_ITEMS.map((item) => [item.id, item]),
);

export const CASE_BY_ID: ReadonlyMap<string, CaseItem> = new Map(
  BANK.cases.map((c) => [c.id, c]),
);

export const MOCK_BY_FORM: ReadonlyMap<'A' | 'B' | 'C', MockExam> = new Map(
  BANK.mocks.map((m) => [m.form, m]),
);

export function getItemsForSubject(subjectId: string): {
  mcqs: McqItem[];
  essays: EssayItem[];
  all: StudyItem[];
} {
  if (subjectId === 'predicted') {
    return {
      mcqs: BANK.predictedMcqs,
      essays: BANK.predictedEssays,
      all: [...BANK.predictedMcqs, ...BANK.predictedEssays],
    };
  }
  const mcqs = BANK.mcqs.filter((q) => q.subject === subjectId);
  const essays = BANK.essays.filter((e) => e.subject === subjectId);
  return { mcqs, essays, all: [...mcqs, ...essays] };
}

export function getSubjectProgress(subjectId: string, progress: ProgressStore) {
  const { all } = getItemsForSubject(subjectId);
  let attempted = 0;
  let mastered = 0;
  let needsWork = 0;
  let flagged = 0;
  const flagSet = new Set(progress.flagged);

  for (const item of all) {
    const entry = progress.items[item.id];
    if (entry) {
      attempted += 1;
      if (entry.status === 'correct') mastered += 1;
      else needsWork += 1;
    }
    if (flagSet.has(item.id)) flagged += 1;
  }

  return {
    total: all.length,
    attempted,
    mastered,
    needsWork,
    flagged,
    progressPct: all.length > 0 ? Math.round((attempted / all.length) * 100) : 0,
    accuracyPct: attempted > 0 ? Math.round((mastered / attempted) * 100) : 0,
  };
}

export function getOverallProgress(progress: ProgressStore) {
  const flagSet = new Set(progress.flagged);
  let attempted = 0;
  let mastered = 0;
  let needsWork = 0;
  let flagged = 0;

  for (const item of ALL_STUDY_ITEMS) {
    const entry = progress.items[item.id];
    if (entry) {
      attempted += 1;
      if (entry.status === 'correct') mastered += 1;
      else needsWork += 1;
    }
    if (flagSet.has(item.id)) flagged += 1;
  }

  let casesDone = 0;
  for (const c of BANK.cases) {
    const cp = progress.cases[c.id];
    if (cp && Object.keys(cp.completedParts).length >= c.parts.length) {
      casesDone += 1;
    }
  }

  return {
    totalItems: ALL_STUDY_ITEMS.length,
    attempted,
    mastered,
    needsWork,
    flagged,
    casesDone,
    totalCases: BANK.cases.length,
    progressPct:
      ALL_STUDY_ITEMS.length > 0 ? Math.round((attempted / ALL_STUDY_ITEMS.length) * 100) : 0,
    accuracyPct: attempted > 0 ? Math.round((mastered / attempted) * 100) : 0,
  };
}

export function getUniqueTopics(items: StudyItem[]): { name: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const item of items) {
    const key = item.topic?.trim() || item.subjectLabel;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

export function chunkItems<T>(items: T[], size: number): T[][] {
  if (size <= 0 || size >= items.length) return [items];
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

export function shuffleCopy<T>(items: T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export interface SearchResult {
  kind: 'mcq' | 'essay' | 'case' | 'mock-mcq' | 'mock-essay' | 'recall';
  id: string;
  code: string;
  subject: string;
  title: string;
  snippet: string;
  route: string;
  stars?: number;
}

export function searchBank(query: string, filterSubject = 'all', filterKind = 'all'): SearchResult[] {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];
  const terms = q.split(/\s+/).filter(Boolean);
  const results: SearchResult[] = [];

  const matches = (haystack: string) => {
    const low = haystack.toLowerCase();
    return terms.every((t) => low.includes(t));
  };

  if (filterKind === 'all' || filterKind === 'mcq') {
    for (const m of ALL_MCQS) {
      if (filterSubject !== 'all' && m.subject !== filterSubject) continue;
      const hay = `${m.code} ${m.question} ${m.options.join(' ')} ${m.explanation} ${m.topic}`;
      if (matches(hay)) {
        results.push({
          kind: 'mcq',
          id: m.id,
          code: m.code,
          subject: m.subject,
          title: m.question,
          snippet: `${m.correctAnswer}: ${m.answerLabel} — ${m.explanation}`,
          route: `#/item/${encodeURIComponent(m.id)}`,
          stars: m.stars,
        });
      }
    }
  }

  if (filterKind === 'all' || filterKind === 'essay') {
    for (const e of ALL_ESSAYS) {
      if (filterSubject !== 'all' && e.subject !== filterSubject) continue;
      const hay = `${e.code} ${e.question} ${e.modelAnswer} ${e.topic}`;
      if (matches(hay)) {
        results.push({
          kind: 'essay',
          id: e.id,
          code: e.code,
          subject: e.subject,
          title: e.question,
          snippet: e.modelAnswer.replace(/\*\*/g, ''),
          route: `#/item/${encodeURIComponent(e.id)}`,
          stars: e.stars,
        });
      }
    }
  }

  if (filterKind === 'all' || filterKind === 'case') {
    for (const c of BANK.cases) {
      if (filterSubject !== 'all' && !c.subjects.includes(filterSubject)) continue;
      const hay = `${c.code} ${c.title} ${c.vignette} ${c.parts.map((p) => `${p.prompt} ${p.answer}`).join(' ')}`;
      if (matches(hay)) {
        results.push({
          kind: 'case',
          id: c.id,
          code: c.code,
          subject: c.subjects[0] ?? 'integrated',
          title: c.title,
          snippet: c.vignette,
          route: `#/cases/${encodeURIComponent(c.id)}`,
        });
      }
    }
  }

  if (filterKind === 'all' || filterKind === 'mock') {
    for (const mk of BANK.mocks) {
      for (const q of mk.mcqs) {
        if (filterSubject !== 'all' && q.subject !== filterSubject) continue;
        const hay = `${q.code} ${q.question} ${q.options.join(' ')} ${q.explanation}`;
        if (matches(hay)) {
          results.push({
            kind: 'mock-mcq',
            id: q.id,
            code: `Form ${mk.form} · ${q.code}`,
            subject: q.subject,
            title: q.question,
            snippet: `${q.correctAnswer}: ${q.answerLabel}`,
            route: `#/mock/${mk.form.toLowerCase()}`,
          });
        }
      }
      for (const e of mk.essays) {
        if (filterSubject !== 'all' && e.subject !== filterSubject) continue;
        const hay = `${e.question} ${e.modelAnswer}`;
        if (matches(hay)) {
          results.push({
            kind: 'mock-essay',
            id: e.id,
            code: `Form ${mk.form} Essay`,
            subject: e.subject,
            title: e.question,
            snippet: e.modelAnswer.replace(/\*\*/g, ''),
            route: `#/mock/${mk.form.toLowerCase()}`,
          });
        }
      }
    }
  }

  return results.slice(0, 120);
}
