# FINAL UROGENITAL 1 — Interactive Study Portal

A static web app with local-storage persistence for **Ain Shams University Faculty of Medicine (Year 3)** containing all **1,030 pure Genital System & Breast items** from `FINAL UROGENITAL 1 MCQ&ESSAY.pdf` (original compilation: **إعداد: زميلكم أمين محمد**) — zero Renal/Urinary Part 2 questions.

- **Live Site (GitHub Pages):** https://ohossa.github.io/Gential-Final/
- **Repository:** https://github.com/ohossa/Gential-Final

## Exact Question Bank Reconciliation (1,030 / 1,030)

| Section | Exam Weight | Essays | MCQs | Cases | Total |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Pathology | 12M (9E + 3M) | 142 | 201 | — | 343 |
| Anatomy | 9M (7E + 2M) | 28 | 94 | — | 122 |
| Pharmacology | 6M (6E only) | 21 | 65 | — | 86 |
| Physiology | 5M (3E + 2M) | 25 | 74 | — | 99 |
| Microbiology | 5M (3E + 2M) | 25 | 60 | — | 85 |
| Histology | 4M (2E + 2M) | 19 | 62 | — | 81 |
| Parasitology | 2M (2M blueprint) | 5 | 15 | — | 20 |
| Clinical STIs | 2M (2M only) | 0 | 31 | — | 31 |
| Predicted Training Pool | High Prob. | 8 | 50 | — | 58 |
| Integrated Clinical Cases | Cross-subject | — | — | 18 (8 PYQ + 10 Pred.) | 18 |
| Mock Exam Form A | 45M (90 min) | 14 (25M) | 14 (14M) | 1 (6M) | 29 |
| Mock Exam Form B | 45M (90 min) | 13 (25M) | 14 (14M) | 1 (6M) | 28 |
| Mock Exam Form C | 47M raw* (90 min) | 15 (27M*) | 14 (14M) | 1 (6M) | 30 |
| **Grand Total** | **45M blueprint** | **315** | **694** | **21** | **1,030** |

\*See [docs/DATA_AUDIT.md](docs/DATA_AUDIT.md) for transparent notes about printed PDF quirks preserved verbatim (including Form C's `27M` essay badges vs. `25M` header, duplicate `P-Case 10` labels, and the 5 corrected 2019 Paper 2 Recall Tracker links).

## Features

- **45-Mark Blueprint Overview:** Interactive proportional strip reflecting exact exam mark weights, with live per-subject study progress.
- **Subject Drill Engine:** Filter by question type (MCQ / Essay), status (Unseen / Weak / Flagged), high-yield star rating (`★3+`, `★4+`, `★5`), and topic/source pool. Practice in PDF order or shuffled, Study Mode (instant feedback) or Exam Mode (deferred scoring), and deterministic 20- or 40-item sets.
- **Active Recall Essays:** Optional scratchpad before revealing structured bullet-point model answers, with `Got It Right` / `Needs Review` self-grading.
- **18 Integrated Clinical Cases:** 8 Official PYQ + 10 Predicted cross-subject cases with per-part drafting, reveal toggles, and self-grading.
- **3 Timed Simulated Mock Exams (Forms A, B & C):** 90-minute countdown timer with pause/hide, zero spoilers until submission, auto-graded MCQs, live self-grading rubric for case parts and essays, and draft autosave.
- **2019 Paper 2 Recall Tracker:** All 22 recalled items with Quiz Mode (hide/reveal) and verified direct jumps into the bank.
- **Rapid Cram & Print Sheet:** Clean scrollable view with subject/type/star filters, Hide/Show All answers, and `@media print` styling.
- **Global Instant Search (`⌘K` / `Ctrl+K`):** Search across MCQs, essays, cases, and mock exams by term, drug, tumor, organism, or question code.
- **Local Privacy-First Storage:** Zero backend or account required. All mastery, flags, mock drafts, streaks, and history persist in `localStorage` with JSON Export/Import backup and a confirmed reset flow.
- **Accessibility & Appearance:** System Light/Dark mode respected by default (with Light/Dark/System override), self-hosted Archivo/Manrope/Amiri WOFF2 fonts, WCAG AA+ contrast tokens, keyboard navigation, reduced-motion, reduced-transparency, high-contrast, and forced-colors support.

## Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `⌘K` / `Ctrl+K` | Open global search |
| `A`–`E` or `1`–`5` | Answer current MCQ |
| `←` / `→` | Previous / Next question |
| `Enter` | Advance after answering (when focus is not on a button/input) |
| `Space` / `R` | Reveal essay model answer |
| `F` | Flag / unflag current question |

## Development

Requires **Node.js >= 20**.

```bash
npm install
npm run dev
```

### Verification Commands

```bash
npm run typecheck          # Strict TypeScript check (app + node configs)
npm test                   # Vitest data integrity, storage, and UI integration tests
npm run build              # Local production build (base path '/')
VITE_BASE_PATH=/Gential-Final/ npm run build   # GitHub Pages production build
```

### Re-extracting from Source PDF

Source PDFs are intentionally excluded from git via `.gitignore`. To regenerate `src/data/question-bank.json` locally using PyMuPDF (`fitz`):

```bash
python3 scripts/extract_pdf.py
```

## Deployment

Pushing to `main` triggers [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml), which runs `npm ci`, `npm test`, builds with `VITE_BASE_PATH=/Gential-Final/`, and deploys `./dist` to GitHub Pages.

## Credits

Content compiled by **إعداد: زميلكم أمين محمد** (Ain Shams University, Faculty of Medicine, Year 3).

> «اللهم إني أستودعك ما قرأت وما حفظت وما تعلمت فردّه لي عند حاجتي إليه إنك على كل شيء قدير»
