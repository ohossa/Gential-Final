# `asu.codes` (`MUG-3`) Import Exports

Generated deterministically from `src/data/question-bank.json` via `python3 scripts/export_asucodes.py`.

## Files

| File | Purpose |
| :--- | :--- |
| `MUG-3_batch_2026-12-24_final-urogenital-1-all_1030.json` | Full `asu.codes` Data Format v2 incoming batch JSON (`{"moduleCode": "MUG-3", "questions": [...]}`) containing **all 1,030 items** (including the 37 Clinical STI MCQs routed directly to `Microbiology`/`Pharmacology`/`Parasitology` — zero `ch 209` Renal contamination). |
| `FINAL_UROGENITAL_1_ALL_1030_QUESTIONS.md` | Complete human-readable list of all 1,030 questions, answers, explanations, model answers, case parts, and the 22-row 2019 Paper 2 Recall Tracker index. |

## Exact Batch Counts (1,030 Total — Deduplicated During Integration)

- **MCQs:** `694` (602 subject + 50 predicted + 42 across Mock Forms A/B/C)
- **Essays:** `315` (265 subject + 8 predicted + 42 across Mock Forms A/B/C)
- **Cases:** `21` (8 Official PYQ + 10 Predicted + 3 Mock integrated cases)
- **Chapter routing:** `{1: 147, 2: 102, 3: 124, 5: 386, 6: 112, 7: 129, 8: 30}`
- **Subject breakdown:** `{'Anatomy': 147, 'Histology': 102, 'Microbiology': 129, 'Parasitology': 30, 'Pathology': 386, 'Pharmacology': 112, 'Physiology': 124}`

## Deduplicated `MUG-3.json` Integration (Recommended)

Do **not** blindly run `import-batch.ts` directly on the un-deduplicated 1,030-item batch. Use the deterministic integrator (`scripts/integrate_genital_final_into_mug3.py` + `scripts/audit_fixes.py`), which reads from the untouched pre-import backup, applies all 6-agent adversarial medical/taxonomy fixes, merges duplicates (`801` unique new additions, `229` dropped/merged, `1` weaker existing item retired, `2` misplaced existing items relocated → `MUG-3.json` **`3,347`** total), keeps `ch 209` (Renal Clinical) untouched at `10` items, and syncs `ch 301` Pathology to `15` lectures:

```bash
python3 scripts/integrate_genital_final_into_mug3.py
cd "/Users/omarhossa/Documents/Medcine ASU/ASU-Medical-Portal"
node scripts/generate-bank-manifest.mjs
npx tsx data-format-v2/scripts/validate-banks.ts src/imports/year-3/semester-1/MUG-3.json
```

*(Note: `nextQuestionId()` in `ASU-Medical-Portal/data-format-v2/scripts/import-batch.ts` has also been fixed to scan globally across all chapters and reject non-numeric suffixes / `>9999` overflow.)*
