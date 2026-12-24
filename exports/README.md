# `asu.codes` (`MUG-3`) Import Exports

Generated deterministically from `src/data/question-bank.json` via `python3 scripts/export_asucodes.py`.

## Files

| File | Purpose |
| :--- | :--- |
| `MUG-3_batch_2026-12-24_final-urogenital-1-all_1030.json` | Exact `asu.codes` Data Format v2 incoming batch JSON (`{"moduleCode": "MUG-3", "questions": [...]}`) containing **all 1,030 items** verbatim (zero duplicates removed). |
| `FINAL_UROGENITAL_1_ALL_1030_QUESTIONS.md` | Complete human-readable list of all 1,030 questions, answers, explanations, model answers, case parts, and the 22-row 2019 Paper 2 Recall Tracker index. |

## Exact Counts (1,030 Total — Zero Duplicates Stripped)

- **MCQs:** `694` (602 subject + 50 predicted + 42 across Mock Forms A/B/C)
- **Essays:** `315` (265 subject + 8 predicted + 42 across Mock Forms A/B/C)
- **Cases:** `21` (8 Official PYQ + 10 Predicted + 3 Mock integrated cases)
- **Chapter routing:** `{1: 147, 2: 102, 3: 124, 5: 386, 6: 103, 7: 105, 8: 26, 209: 37}`
- **Subject breakdown:** `{'Anatomy': 147, 'Clinical': 37, 'Histology': 102, 'Microbiology': 105, 'Parasitology': 26, 'Pathology': 386, 'Pharmacology': 103, 'Physiology': 124}`

## Validation Results (Verified Read-Only Against `ASU-Medical-Portal` Validators)

- `questionQualityIssues()` across all 1,030 items: **`0` errors**
- `validateModuleFile()` across all 1,030 items: **`0` errors**
- Exact `contentFingerprint()` overlap with existing `MUG-3.json` (2,547 items): `0` exact matches (`1` internal batch duplicate kept verbatim; fuzzy/near duplicates should be reviewed later during deduplication)

## How to Import into `asu.codes` (`ASU-Medical-Portal`)

> **Heads-up from dry-run:** In the current `ASU-Medical-Portal/src/imports/year-3/semester-1/MUG-3.json`, `MUG3-CH1-ANAT-1036` (along with `-1031`..`-1039`) sits in other chapters (`2`, `3`, `5`, `6`), while `import-batch.ts`'s `nextQuestionId()` only scans the target chapter. Before importing, update `nextQuestionId()` to scan across all `bank.chapters` so it doesn't collide on `MUG3-CH1-ANAT-1036`.

1. Copy `MUG-3_batch_2026-12-24_final-urogenital-1-all_1030.json` into the `MUG-3` `_ready/` intake folder:

```bash
cp "exports/MUG-3_batch_2026-12-24_final-urogenital-1-all_1030.json" \
  "/Users/omarhossa/Documents/Medcine ASU/ASU-Medical-Portal/data-format-v2/question-intake/year-3/semester-1/MUG-3 [Urogenital System]/_ready/"
```

2. Run `import-batch.ts` (note: `import-batch.ts` automatically detects and skips duplicates already present inside `MUG-3.json` and records every skipped/added item in `.import-report.json`):

```bash
cd "/Users/omarhossa/Documents/Medcine ASU/ASU-Medical-Portal"
npx tsx data-format-v2/scripts/import-batch.ts \
  "data-format-v2/question-intake/year-3/semester-1/MUG-3 [Urogenital System]/_ready/MUG-3_batch_2026-12-24_final-urogenital-1-all_1030.json" \
  src/imports/year-3/semester-1/MUG-3.json
npx tsx data-format-v2/scripts/validate-banks.ts src/imports/year-3/semester-1/MUG-3.json
```

If you want to keep **even cross-chapter duplicates** during import, pass `--allow-cross-chapter-duplicates`.
