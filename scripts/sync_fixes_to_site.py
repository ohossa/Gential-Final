#!/usr/bin/env python3
"""
Sync all verified 6-agent adversarial audit fixes from scripts/audit_fixes.py into
src/data/question-bank.json so the live Gential-Final site and ASU-Medical-Portal
MUG-3.json share identical medically verified answers, stems, and clean explanations.

Preserves exact 1,030 item count, unique IDs, correctAnswer/answerLabel alignment,
and adds transparent sourceNote annotations where the original PDF key differed.
"""
from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any

from audit_fixes import MEDICAL_PATCHES, PATCH_SOURCE_GUARDS, polish_text

ROOT = Path(__file__).resolve().parent.parent
BANK_PATH = ROOT / "src" / "data" / "question-bank.json"
BATCH_PATH = ROOT / "exports" / "MUG-3_batch_2026-12-24_final-urogenital-1-all_1030.json"

LETTERS = ["A", "B", "C", "D", "E"]
SUBJ_NORM = {
    "anatomy": "anatomy",
    "histology": "histology",
    "physiology": "physiology",
    "pathology": "pathology",
    "pharmacology": "pharmacology",
    "pharma": "pharmacology",
    "microbiology": "microbiology",
    "parasitology": "parasitology",
    "clinical": "clinical",
}


def norm(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", " ", (s or "").lower()).strip()


def split_points(model_answer: str) -> list[str]:
    pts = [p.strip().lstrip("-• ").strip() for p in model_answer.splitlines() if p.strip()]
    return pts if pts else [model_answer.strip()]


def main() -> None:
    qb = json.loads(BANK_PATH.read_text(encoding="utf-8"))
    batch_qs = json.loads(BATCH_PATH.read_text(encoding="utf-8"))["questions"]

    # Build lookup index of all items in question-bank.json keyed by (code, subject_norm, sourcePage) and normalized text
    site_items: list[tuple[str, dict[str, Any]]] = []
    for coll in ("mcqs", "essays", "predictedMcqs", "predictedEssays"):
        for item in qb[coll]:
            site_items.append((coll, item))
    for c in qb["cases"]:
        site_items.append(("cases", c))
    for mk in qb["mocks"]:
        for m in mk["mcqs"]:
            site_items.append((f"mock-{mk['form']}-mcq", m))
        for e in mk["essays"]:
            site_items.append((f"mock-{mk['form']}-essay", e))
        site_items.append((f"mock-{mk['form']}-case", mk["integratedCase"]))

    by_text_and_subj: dict[tuple[str, str], list[tuple[str, dict[str, Any]]]] = {}
    by_code_subj: dict[tuple[str, str], list[tuple[str, dict[str, Any]]]] = {}
    for coll, item in site_items:
        txt = item.get("question") or item.get("title") or ""
        if coll == "cases" or coll.endswith("-case"):
            txt = f"{item.get('title', '')}\n\n{item.get('vignette', '')}"
        sub = SUBJ_NORM.get((item.get("subject") or "").lower(), "")
        if not sub and item.get("subjects"):
            sub = SUBJ_NORM.get(item["subjects"][0].lower(), "")
        by_text_and_subj.setdefault((norm(txt)[:80], sub), []).append((coll, item))
        code = (item.get("code") or "").strip()
        if code:
            by_code_subj.setdefault((code, sub), []).append((coll, item))

    updated_count = 0
    unmatched: list[tuple[int, str]] = []

    def find_site_item(bq: dict[str, Any]) -> tuple[str, dict[str, Any]] | None:
        sref = bq["sourceRef"]
        parts = [p.strip() for p in sref.split(" | ")]
        code = parts[2] if len(parts) >= 3 else ""
        sub = SUBJ_NORM.get((bq.get("subject") or "").lower(), "")
        bt = norm(bq.get("text", ""))[:80]
        # Exact text + subject match first
        cands = by_text_and_subj.get((bt, sub), [])
        if len(cands) == 1:
            return cands[0]
        # Try code + subject
        cc = by_code_subj.get((code, sub), [])
        if len(cc) == 1:
            return cc[0]
        # Try text match across all subjects (handles mock/case labels)
        for (ktxt, _), lst in by_text_and_subj.items():
            if bt and ktxt == bt and len(lst) == 1:
                return lst[0]
        # Try title prefix match for cases
        if bq["type"] == "case":
            title_n = norm(bq["text"].split("\n\n")[0])[:40]
            for coll, item in site_items:
                if (coll == "cases" or coll.endswith("-case")) and norm(item.get("title", ""))[:40] == title_n:
                    return (coll, item)
        return None

    # Apply the 4 base fixes cleanly to site items too
    for bq in batch_qs:
        sref = bq["sourceRef"]
        if "Pathology MCQs | Q96 |" in sref:
            found = find_site_item(bq)
            if found:
                _, item = found
                item["correctIndex"] = 2
                item["correctAnswer"] = LETTERS[2]
                item["answerLabel"] = item["options"][2]
                item["explanation"] = "In a post-pubertal adult (38yo) with a unilateral undescended (inguinal) testis and a normal contralateral scrotal testis, orchiectomy (removing the cryptorchid testis) is recommended due to high germ cell tumor risk and negligible spermatogenic benefit from orchiopexy."
                item["sourceNote"] = "Corrected from the source PDF key ('Orchiopexy') based on clinical standard for post-pubertal unilateral cryptorchidism."
                updated_count += 1
        elif "Pathology MCQs | Q90 |" in sref:
            found = find_site_item(bq)
            if found:
                _, item = found
                item["explanation"] = "Biopsy showing exclusively Sertoli cells with complete absence of germ cells defines Sertoli-cell-only syndrome (germ cell aplasia), presenting with non-obstructive azoospermia and infertility."
                updated_count += 1
        elif "Predicted Pool MCQs | M31 |" in sref:
            found = find_site_item(bq)
            if found:
                _, item = found
                item["question"] = "Which breast condition classically shows 'blue-dome' gross cysts?"
                item["explanation"] = "Dilated ducts filled with translucent fluid in fibrocystic change appear blue through intact overlying stroma ('blue-dome cysts')."
                updated_count += 1
        elif "Mock Form C Essays | FormC-E5 |" in sref:
            found = find_site_item(bq)
            if found:
                _, item = found
                ma = "The 3 layers of the uterine wall are: (1) Endometrium (inner mucosal lining), (2) Myometrium (thick smooth muscle — stratum submucosum, vasculare, and subserosum), and (3) Perimetrium (outer serosa/adventitia). Endometrial changes: Proliferative phase (estrogen-driven; straight tubular glands, dense cellular stroma) vs. Secretory phase (progesterone-driven; tortuous saw-tooth glands containing glycogen secretions, edematous stroma, prominent spiral arterioles)."
                item["modelAnswer"] = ma
                item["answerPoints"] = split_points(ma)
                item["sourceNote"] = "Expanded from the source PDF key to explicitly list all 3 uterine wall layers."
                updated_count += 1

    # Apply all MEDICAL_PATCHES
    for pidx, patch in MEDICAL_PATCHES.items():
        bq = batch_qs[pidx]
        assert bq["sourceRef"] == PATCH_SOURCE_GUARDS[pidx], f"Guard mismatch at {pidx}"
        found = find_site_item(bq)
        if not found:
            unmatched.append((pidx, bq["sourceRef"]))
            continue
        coll, item = found
        if "text" in patch:
            if coll == "cases" or coll.endswith("-case"):
                parts = patch["text"].split("\n\n", 1)
                item["title"] = parts[0].strip()
                if len(parts) > 1:
                    item["vignette"] = parts[1].strip()
            else:
                item["question"] = patch["text"]
        if "options" in patch:
            item["options"] = list(patch["options"])
        if "correctIndex" in patch:
            item["correctIndex"] = int(patch["correctIndex"])
        if "options" in patch or "correctIndex" in patch:
            ci = int(item["correctIndex"])
            item["correctAnswer"] = LETTERS[ci]
            item["answerLabel"] = item["options"][ci]
        if "explanation" in patch and "explanation" in item:
            item["explanation"] = patch["explanation"]
        if "modelAnswer" in patch and "modelAnswer" in item:
            item["modelAnswer"] = patch["modelAnswer"]
            if "answerPoints" in item:
                item["answerPoints"] = split_points(patch["modelAnswer"])
        if "subQuestions" in patch and "parts" in item:
            for sq_idx, sqp in patch["subQuestions"].items():
                if 0 <= sq_idx < len(item["parts"]):
                    pt = item["parts"][sq_idx]
                    if "text" in sqp:
                        pt["prompt"] = re.sub(r"^Part\s+[A-Z]\.\s*", "", sqp["text"]).strip()
                    if "modelAnswer" in sqp:
                        pt["answer"] = sqp["modelAnswer"]
        updated_count += 1

    # Global polish pass (spelling, wrap spaces, shorthand) across every string in bank collections
    def polish_obj(obj: Any) -> Any:
        if isinstance(obj, str):
            return polish_text(obj)
        if isinstance(obj, list):
            return [polish_obj(x) for x in obj]
        if isinstance(obj, dict):
            return {k: polish_obj(v) for k, v in obj.items()}
        return obj

    for coll in ("mcqs", "essays", "predictedMcqs", "predictedEssays", "cases", "mocks"):
        qb[coll] = polish_obj(qb[coll])

    # Strip any trailing " | " note-before-answer left on non-patched items (none expected) and ensure answerPoints synced
    for coll in ("essays", "predictedEssays"):
        for item in qb[coll]:
            item["answerPoints"] = split_points(item["modelAnswer"])

    # Clean sourceNote for patched editorial note on P-Case 10? Keep transparent duplicate-label note only in sourceNote if safe.
    BANK_PATH.write_text(json.dumps(qb, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Synced {updated_count} fixes into question-bank.json (unmatched={len(unmatched)})")
    for u in unmatched:
        print("  UNMATCHED:", u)


if __name__ == "__main__":
    main()
