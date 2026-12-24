# Source Data Audit & Reconciliation

This document records the exact extraction audit from `FINAL UROGENITAL 1 MCQ&ESSAY.pdf` (186 pages) into `src/data/question-bank.json` via `scripts/extract_pdf.py`.

## Reconciliation Against Master Index (PDF p. 2)

- **Essays:** 315 / 315 (265 subject + 8 predicted + 42 across Mock Forms A, B, C)
- **MCQs:** 694 / 694 (602 subject + 50 predicted + 42 across Mock Forms A, B, C)
- **Cases:** 21 / 21 (8 official PYQ + 10 predicted + 3 integrated mock cases)
- **Grand Total:** **1,030 / 1,030**
- **Missing essay model answers:** 0
- **MCQ answer-label alignment mismatches:** 0
- **Line-wrap hyphen-space artifacts remaining:** 0 (23 healed via `norm_ws`)
- **Unique IDs across all collections:** Verified via automated Vitest integrity suite

## Verified Recall Tracker Corrections (PDF p. 175)

The 2019 Paper 2 Recall Tracker table in the PDF contains 22 items. Five rows had stale reference labels pointing to shifted indices; the app preserves the PDF reference note and links to the verified matching item:

| Row | Focus | PDF Label | Verified Item |
| :---: | :--- | :--- | :--- |
| `#1` | *(see tracker)* | `Micro MCQ #16` | `microbiology-m-q14` (`Q14`) |
| `#2` | *(see tracker)* | `Micro MCQ #17` | `microbiology-m-q15` (`Q15`) |
| `#3` | *(see tracker)* | `Micro MCQ #18` | `microbiology-m-q16` (`Q16`) |
| `#9` | Preterm labor | `Para MCQ #4` | `parasitology-e-tv3` (`TV3`, essay) |
| `#17` | *(see tracker)* | `Micro MCQ #10` | `microbiology-m-q8` (`Q8`) |

## Preserved Source-PDF Quirks (`sourceNote` / `blueprintNote`)

No printed answers or marks were silently rewritten. Known ambiguities from the source PDF are surfaced directly in the UI with transparent notes:

1. **`pathology-m-q81`:** Urinary-bladder CIS recall remained in the Male Pathology sheet; memo notes the key is uncertain (`tightly cohesive` is usually FALSE for CIS, yet PDF key lists `A`).
2. **`pathology-m-q90`:** Answer (`Infertility`) is inferred from the stem; Sertoli-cell-only syndrome is not detailed in the source memo.
3. **`pathology-m-q96`:** Adult unilateral cryptorchidism is keyed as `Orchiopexy`; note explains that orchiectomy is often discussed for post-pubertal undescended testis.
4. **`predicted-m-m31`:** Mid-stem self-correction from `ovarian tumor` to `BREAST condition` (`blue-dome cysts` belongs to fibrocystic disease of the breast).
5. **`predicted-p-case-10` & `predicted-p-case-10-genital`:** Both predicted cases are labeled `P-Case 10` in the PDF (and `P-Case 2` is skipped); both are preserved intact with distinct IDs.
6. **Mock Form C (`mock-c`):** Individual printed essay mark badges sum to `27 Marks` (`7 Patho + 7 Anat + 6 Pharma + 7 Minor`), giving a raw total of `47 Marks`, while the PDF rubric header prints `25M` / `45*`.
7. **Mock Form C Essay #13 (`mock-c-e-minor-5`):** PDF key summarizes proliferative vs. secretory endometrial changes without listing the 3 uterine wall layers (endometrium, myometrium, perimetrium).

## Safe Formatting

Ten anatomical/case answers (`AC1`–`AC10`) contain literal `**bold**` markers from the source PDF. They are rendered safely as `<strong>` React nodes via `renderRichText()` in `src/lib/formatText.tsx` without `dangerouslySetInnerHTML`.
