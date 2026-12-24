import { describe, expect, it } from 'vitest';
import {
  ALL_ESSAYS,
  ALL_MCQS,
  ALL_STUDY_ITEMS,
  BANK,
  ITEM_BY_ID,
} from '../lib/bank';

const LETTERS = ['A', 'B', 'C', 'D', 'E'] as const;

describe('Question Bank Data Integrity (1,030 items)', () => {
  it('matches PDF p.2 Master Index reconciliation exactly', () => {
    expect(BANK.meta.totalEssays).toBe(315);
    expect(BANK.meta.totalMcqs).toBe(694);
    expect(BANK.meta.totalCases).toBe(21);
    expect(BANK.meta.totalItems).toBe(1030);
    expect(BANK.meta.listedMarks).toBe(45);

    const mockEssays = BANK.mocks.reduce((s, m) => s + m.essays.length, 0);
    const mockMcqs = BANK.mocks.reduce((s, m) => s + m.mcqs.length, 0);

    expect(ALL_ESSAYS.length + mockEssays).toBe(315);
    expect(ALL_MCQS.length + mockMcqs).toBe(694);
    expect(BANK.cases.length + BANK.mocks.length).toBe(21);
    expect(ALL_STUDY_ITEMS.length + mockEssays + mockMcqs + BANK.cases.length + BANK.mocks.length).toBe(1030);
  });

  it('reconciles per-subject counts and 45-mark weights', () => {
    const expected: Record<string, { marks: number; essays: number; mcqs: number }> = {
      pathology: { marks: 12, essays: 142, mcqs: 201 },
      anatomy: { marks: 9, essays: 28, mcqs: 94 },
      pharmacology: { marks: 6, essays: 21, mcqs: 65 },
      physiology: { marks: 5, essays: 25, mcqs: 74 },
      microbiology: { marks: 5, essays: 25, mcqs: 60 },
      histology: { marks: 4, essays: 19, mcqs: 62 },
      parasitology: { marks: 2, essays: 5, mcqs: 15 },
      clinical: { marks: 2, essays: 0, mcqs: 31 },
    };

    let markSum = 0;
    for (const s of BANK.subjects) {
      const exp = expected[s.id];
      expect(exp, `Unexpected subject ${s.id}`).toBeDefined();
      expect(s.marks).toBe(exp.marks);
      expect(s.essayCount).toBe(exp.essays);
      expect(s.mcqCount).toBe(exp.mcqs);
      expect(s.totalCount).toBe(exp.essays + exp.mcqs);
      expect(BANK.essays.filter((e) => e.subject === s.id).length).toBe(exp.essays);
      expect(BANK.mcqs.filter((m) => m.subject === s.id).length).toBe(exp.mcqs);
      markSum += s.marks;
    }
    expect(markSum).toBe(45);
    expect(BANK.predictedEssays.length).toBe(8);
    expect(BANK.predictedMcqs.length).toBe(50);
  });

  it('has globally unique IDs across all collections', () => {
    const ids = new Set<string>();
    const add = (id: string) => {
      expect(ids.has(id), `Duplicate ID: ${id}`).toBe(false);
      ids.add(id);
    };
    for (const item of ALL_STUDY_ITEMS) add(item.id);
    for (const c of BANK.cases) add(c.id);
    for (const m of BANK.mocks) {
      add(m.id);
      add(m.integratedCase.id);
      for (const e of m.essays) add(e.id);
      for (const q of m.mcqs) add(q.id);
    }
    expect(ids.size).toBe(1033); // 1030 items + 3 mock parent shells
  });

  it('validates every MCQ has clean options, matching answer key, and explanation', () => {
    for (const m of ALL_MCQS) {
      expect(m.question.trim().length, m.id).toBeGreaterThan(5);
      expect(m.options.length, m.id).toBeGreaterThanOrEqual(4);
      expect(m.options.length, m.id).toBeLessThanOrEqual(5);
      for (const opt of m.options) {
        expect(opt.trim().length, `${m.id} empty option`).toBeGreaterThan(0);
      }
      expect(m.correctIndex, m.id).toBeGreaterThanOrEqual(0);
      expect(m.correctIndex, m.id).toBeLessThan(m.options.length);
      expect(LETTERS[m.correctIndex], m.id).toBe(m.correctAnswer);
      expect(m.explanation.trim().length, m.id).toBeGreaterThan(0);
      expect(m.answerLabel.trim().length, m.id).toBeGreaterThan(0);
    }
  });

  it('validates every essay has non-empty prompt and model answer points', () => {
    for (const e of ALL_ESSAYS) {
      expect(e.question.trim().length, e.id).toBeGreaterThan(3);
      expect(e.modelAnswer.trim().length, e.id).toBeGreaterThan(0);
      expect(e.answerPoints.length, e.id).toBeGreaterThan(0);
    }
  });

  it('validates all 18 standalone cases (8 official + 10 predicted)', () => {
    expect(BANK.cases.length).toBe(18);
    expect(BANK.cases.filter((c) => c.pool === 'official').length).toBe(8);
    expect(BANK.cases.filter((c) => c.pool === 'predicted').length).toBe(10);
    for (const c of BANK.cases) {
      expect(c.title.trim().length, c.id).toBeGreaterThan(2);
      expect(c.vignette.trim().length, c.id).toBeGreaterThan(10);
      expect(c.parts.length, c.id).toBeGreaterThan(0);
      for (const p of c.parts) {
        expect(p.prompt.trim().length, `${c.id}:${p.label}`).toBeGreaterThan(2);
        expect(p.answer.trim().length, `${c.id}:${p.label}`).toBeGreaterThan(0);
      }
    }
  });

  it('validates all 3 mock exams and preserves Form C transparency note', () => {
    expect(BANK.mocks.map((m) => m.form)).toEqual(['A', 'B', 'C']);
    for (const m of BANK.mocks) {
      expect(m.mcqs.length).toBe(14);
      expect(m.integratedCase.parts.length).toBeGreaterThan(0);
      expect(m.essays.length).toBeGreaterThan(0);
      for (const e of m.essays) {
        expect(e.modelAnswer.trim().length, e.id).toBeGreaterThan(0);
      }
      for (const q of m.mcqs) {
        expect(LETTERS[q.correctIndex], q.id).toBe(q.correctAnswer);
        expect(q.options.length, q.id).toBe(4);
      }
    }
    const formC = BANK.mocks.find((m) => m.form === 'C')!;
    expect(formC.blueprintMarks.essays).toBe(27);
    expect(formC.blueprintMarks.total).toBe(47);
    expect(formC.blueprintNote).toBeTruthy();
  });

  it('validates all 22 2019 Paper 2 Recall Tracker rows and 5 corrected links', () => {
    expect(BANK.recallTracker.length).toBe(22);
    for (const row of BANK.recallTracker) {
      if (row.verifiedQuestionId) {
        expect(ITEM_BY_ID.has(row.verifiedQuestionId), `Row #${row.number}`).toBe(true);
      }
    }
    const corrected = BANK.recallTracker.filter((r) => r.mappingCorrected);
    expect(corrected.map((r) => r.number)).toEqual([1, 2, 3, 9, 17]);
    expect(corrected.find((r) => r.number === 1)?.verifiedQuestionId).toBe('microbiology-m-q14');
    expect(corrected.find((r) => r.number === 2)?.verifiedQuestionId).toBe('microbiology-m-q15');
    expect(corrected.find((r) => r.number === 3)?.verifiedQuestionId).toBe('microbiology-m-q16');
    expect(corrected.find((r) => r.number === 9)?.verifiedQuestionId).toBe('parasitology-e-tv3');
    expect(corrected.find((r) => r.number === 17)?.verifiedQuestionId).toBe('microbiology-m-q8');
  });

  it('contains no leftover PDF wrap-hyphen artifacts', () => {
    const wrapRe = /[a-zA-Z]-\s+(?!(?:and|or|to|vs)\b)[a-z]/;
    const hits: string[] = [];
    for (const m of ALL_MCQS) {
      for (const txt of [m.question, m.explanation, ...m.options]) {
        if (wrapRe.test(txt)) hits.push(`${m.id}: ${txt.slice(0, 80)}`);
      }
    }
    expect(hits).toEqual([]);
  });
});
