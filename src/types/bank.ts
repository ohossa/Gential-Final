export type SubjectId =
  | 'pathology'
  | 'anatomy'
  | 'pharmacology'
  | 'physiology'
  | 'microbiology'
  | 'histology'
  | 'parasitology'
  | 'clinical'
  | 'predicted';

export interface BankMeta {
  title: string;
  subtitle: string;
  institution: string;
  sourceCredit: string;
  closingPrayer: string;
  scopeNoteAr: string;
  totalItems: number;
  totalMcqs: number;
  totalEssays: number;
  totalCases: number;
  listedMarks: number;
  subjectMarks: Record<string, number>;
}

export interface SubjectMeta {
  id: Exclude<SubjectId, 'predicted'>;
  order: number;
  name: string;
  subtitle: string;
  marks: number;
  marksDetail: string;
  essayCount: number;
  mcqCount: number;
  totalCount: number;
}

export interface McqItem {
  id: string;
  code: string;
  subject: SubjectId;
  subjectLabel: string;
  type: 'mcq';
  question: string;
  options: string[];
  correctAnswer: 'A' | 'B' | 'C' | 'D' | 'E';
  correctIndex: number;
  answerLabel: string;
  explanation: string;
  stars: number;
  sourceTag: string | null;
  topic: string;
  sourcePage: number;
  sourceNote?: string;
  relatedSubjects?: string[];
}

export interface EssayItem {
  id: string;
  code: string;
  subject: SubjectId;
  subjectLabel: string;
  type: 'essay';
  subtype: 'essay' | 'spot-case' | 'extended';
  question: string;
  modelAnswer: string;
  answerPoints: string[];
  marks: number | null;
  stars: number;
  topic: string;
  sourcePage: number;
  sourceNote?: string;
}

export type StudyItem = McqItem | EssayItem;

export interface CasePart {
  label: string;
  prompt: string;
  marks: number | null;
  answer: string;
}

export interface CaseItem {
  id: string;
  code: string;
  pool: 'official' | 'predicted';
  title: string;
  vignette: string;
  marksLabel: string | null;
  totalMarks: number | null;
  subjects: string[];
  parts: CasePart[];
  sourcePage: number;
  sourceNote?: string;
}

export interface MockCasePart {
  label: string;
  subject: string;
  marks: number;
  prompt: string;
  modelAnswer: string;
}

export interface MockEssay {
  id: string;
  section: string;
  number: number;
  subject: string;
  marks: number;
  question: string;
  modelAnswer: string;
  sourceNote?: string;
}

export interface MockMcq {
  id: string;
  code: string;
  tag: string;
  subject: string;
  marks: number;
  question: string;
  options: string[];
  correctAnswer: 'A' | 'B' | 'C' | 'D';
  correctIndex: number;
  answerLabel: string;
  explanation: string;
}

export interface MockExam {
  id: string;
  form: 'A' | 'B' | 'C';
  title: string;
  focus: string;
  durationMinutes: number;
  blueprintMarks: {
    case: number;
    essays: number;
    mcqs: number;
    total: number;
  };
  blueprintNote?: string;
  integratedCase: {
    id: string;
    code: string;
    title: string;
    vignette: string;
    totalMarks: number;
    parts: MockCasePart[];
  };
  essays: MockEssay[];
  mcqs: MockMcq[];
  rubricSummary: string[];
  sourcePages: number[];
}

export interface RecallRow {
  number: number;
  focus: string;
  officialAnswer: string;
  pdfMappedLocation: string;
  verifiedQuestionId: string | null;
  verifiedType: 'mcq' | 'essay';
  verifiedSubject: string | null;
  verifiedCode: string | null;
  verifiedMatchScore: number;
  mappingCorrected: boolean;
  mappingNote?: string;
}

export interface QuestionBank {
  meta: BankMeta;
  subjects: SubjectMeta[];
  mcqs: McqItem[];
  essays: EssayItem[];
  predictedMcqs: McqItem[];
  predictedEssays: EssayItem[];
  cases: CaseItem[];
  mocks: MockExam[];
  recallTracker: RecallRow[];
}

export interface ItemProgress {
  status: 'correct' | 'incorrect' | 'review';
  selectedIndex?: number;
  attempts: number;
  lastSeenAt: number;
}

export interface CaseProgress {
  completedParts: Record<string, 'got-it' | 'review'>;
  lastSeenAt: number;
}

export interface HistoryEntry {
  id: string;
  kind: 'drill' | 'mock';
  title: string;
  subtitle: string;
  subjectId?: string;
  score: number;
  total: number;
  percent: number;
  durationSeconds: number;
  completedAt: number;
  missedIds?: string[];
  mockForm?: 'A' | 'B' | 'C';
}

export interface ProgressStore {
  version: 1;
  items: Record<string, ItemProgress>;
  cases: Record<string, CaseProgress>;
  flagged: string[];
  history: HistoryEntry[];
  streak: {
    lastDate: string | null;
    days: number;
  };
}

export interface ActiveSession {
  id: string;
  title: string;
  subtitle: string;
  backRoute: string;
  itemIds: string[];
  mode: 'study' | 'exam';
  currentIndex: number;
  answers: Record<string, { selectedIndex?: number; selfGrade?: 'correct' | 'review'; draft?: string; revealed?: boolean }>;
  elapsedSeconds: number;
  submitted: boolean;
  startedAt: number;
  subjectId?: string;
}

export interface MockDraft {
  form: 'A' | 'B' | 'C';
  caseDrafts: Record<string, string>;
  essayDrafts: Record<string, string>;
  mcqAnswers: Record<string, number>;
  caseGrades: Record<string, number>;
  essayGrades: Record<string, number>;
  elapsedSeconds: number;
  submitted: boolean;
  activeTab: 'case' | 'essays' | 'mcqs' | 'rubric';
  updatedAt: number;
}
