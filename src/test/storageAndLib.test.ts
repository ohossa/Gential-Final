import { createElement } from 'react';
import { beforeEach, describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { chunkItems, searchBank } from '../lib/bank';
import { formatDuration, formatMarks, renderRichText } from '../lib/formatText';
import { parseHash } from '../lib/router';
import {
  clearAllProgress,
  emptyProgress,
  exportProgressJson,
  loadProgress,
  parseImportedProgress,
  recordCasePart,
  recordItemAttempt,
  toggleFlag,
  touchStreak,
} from '../lib/storage';

describe('storage helpers', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('records attempts, updates streak, toggles flags, and persists to localStorage', () => {
    let s = emptyProgress();
    s = recordItemAttempt(s, 'pathology-m-q1', 'correct', 0);
    s = recordItemAttempt(s, 'pathology-m-q1', 'incorrect', 1);
    expect(s.items['pathology-m-q1'].attempts).toBe(2);
    expect(s.items['pathology-m-q1'].status).toBe('incorrect');
    expect(s.streak.days).toBe(1);

    s = toggleFlag(s, 'pathology-m-q1');
    expect(s.flagged).toContain('pathology-m-q1');
    s = toggleFlag(s, 'pathology-m-q1');
    expect(s.flagged).not.toContain('pathology-m-q1');

    s = recordCasePart(s, 'official-c1', 'a', 'got-it');
    expect(loadProgress().cases['official-c1'].completedParts.a).toBe('got-it');
  });

  it('increments streak on consecutive day and resets after gap', () => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yKey = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;
    const bumped = touchStreak({ ...emptyProgress(), streak: { lastDate: yKey, days: 4 } });
    expect(bumped.streak.days).toBe(5);

    const old = touchStreak({ ...emptyProgress(), streak: { lastDate: '2020-01-01', days: 10 } });
    expect(old.streak.days).toBe(1);
  });

  it('exports and imports progress JSON cleanly and rejects invalid input', () => {
    let s = emptyProgress();
    s = recordItemAttempt(s, 'anatomy-m-q1', 'correct', 2);
    s = toggleFlag(s, 'anatomy-m-q1');

    const json = exportProgressJson(s);
    const parsed = parseImportedProgress(json);
    expect(parsed).not.toBeNull();
    expect(parsed!.items['anatomy-m-q1'].status).toBe('correct');
    expect(parsed!.flagged).toEqual(['anatomy-m-q1']);

    expect(parseImportedProgress('not json')).toBeNull();
    expect(parseImportedProgress('{"foo": 123}')).toBeNull();
  });

  it('clears all progress, active sessions, and mock drafts', () => {
    recordItemAttempt(emptyProgress(), 'pathology-m-q1', 'correct', 0);
    localStorage.setItem('ug1-active-session-v1', '{}');
    localStorage.setItem('ug1-mock-draft-A', '{}');
    const cleared = clearAllProgress();
    expect(cleared.items).toEqual({});
    expect(localStorage.getItem('ug1-active-session-v1')).toBeNull();
    expect(localStorage.getItem('ug1-mock-draft-A')).toBeNull();
  });
});

describe('bank, router, and format utilities', () => {
  it('chunks items deterministically', () => {
    const arr = Array.from({ length: 45 }, (_, i) => i + 1);
    const c = chunkItems(arr, 20);
    expect(c.map((x) => x.length)).toEqual([20, 20, 5]);
    expect(chunkItems(arr, 100)).toEqual([arr]);
  });

  it('searches across MCQs, essays, cases, and mocks', () => {
    const res = searchBank('granulosa');
    expect(res.length).toBeGreaterThan(0);
    expect(searchBank('a').length).toBe(0);
    const caseRes = searchBank('granulosa', 'all', 'case');
    expect(caseRes.every((r) => r.kind === 'case')).toBe(true);
    const mockRes = searchBank('tamsulosin', 'all', 'mock');
    expect(mockRes.every((r) => r.kind === 'mock-mcq' || r.kind === 'mock-essay')).toBe(true);
  });

  it('parses all hash routes properly', () => {
    expect(parseHash('')).toEqual({ page: 'home' });
    expect(parseHash('#/subject/pathology')).toEqual({ page: 'subject', subjectId: 'pathology' });
    expect(parseHash('#/cases/case-1')).toEqual({ page: 'cases', caseId: 'case-1' });
    expect(parseHash('#/mock/c')).toEqual({ page: 'mock', form: 'C' });
    expect(parseHash('#/mock/z')).toEqual({ page: 'mocks' });
    expect(parseHash('#/recall')).toEqual({ page: 'recall' });
    expect(parseHash('#/cram')).toEqual({ page: 'cram' });
    expect(parseHash('#/history')).toEqual({ page: 'history' });
    expect(parseHash('#/item/pathology-m-q1')).toEqual({ page: 'item', itemId: 'pathology-m-q1' });
  });

  it('formats durations, marks, and safe bold markdown nodes', () => {
    expect(formatDuration(65)).toBe('01:05');
    expect(formatDuration(3661)).toBe('1:01:01');
    expect(formatMarks(1)).toBe('1 Mark');
    expect(formatMarks(2.5)).toBe('2.5 Marks');
    expect(formatMarks(null)).toBeNull();

    const { container } = render(createElement('div', null, renderRichText('Normal **bold text** end')));
    expect(container.querySelector('strong')?.textContent).toBe('bold text');
    expect(container.textContent).toBe('Normal bold text end');
  });
});
