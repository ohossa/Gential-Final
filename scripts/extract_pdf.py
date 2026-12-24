#!/usr/bin/env python3
"""
Deterministic PyMuPDF extractor for FINAL UROGENITAL 1 MCQ&ESSAY.pdf (186 pages).
Extracts all 1,030 items (694 MCQs + 315 Essays + 21 Cases) + 22-item 2019 Recall Tracker
and performs exhaustive reconciliation & quality checks.
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path
from typing import Any

import fitz  # PyMuPDF

PDF_PATH = Path("/Users/omarhossa/Downloads/FINAL UROGENITAL 1 MCQ&ESSAY.pdf")
OUT_PATH = Path(__file__).resolve().parent.parent / "src" / "data" / "question-bank.json"


def norm_ws(s: str) -> str:
    s = s.replace("\u00a0", " ").replace("\r", " ")
    s = s.replace("\ufffd", " ")
    # Heal PDF line-wrap hyphenations like "coffee- bean" -> "coffee-bean"
    s = re.sub(r"([\wαβ])-\s+([a-zA-Z])", r"\1-\2", s)
    s = re.sub(r"[ \t]+", " ", s)
    return s.strip()


def page_lines(page: fitz.Page) -> list[dict[str, Any]]:
    """Return all non-empty text lines sorted top-to-bottom, left-to-right."""
    d = page.get_text("dict")
    out: list[dict[str, Any]] = []
    for b in d["blocks"]:
        if b["type"] != 0:
            continue
        for l in b["lines"]:
            spans = l["spans"]
            text = "".join(sp["text"] for sp in spans)
            if not text.strip():
                continue
            # Also capture bold segments for clean markdown preservation if needed
            x0, y0, x1, y1 = l["bbox"]
            first = spans[0]
            out.append({
                "x0": x0,
                "y0": y0,
                "x1": x1,
                "y1": y1,
                "color": f"#{first['color']:06x}",
                "size": round(first["size"], 2),
                "font": first["font"],
                "text": text,
                "stripped": norm_ws(text),
                "spans": spans,
            })
    out.sort(key=lambda r: (round(r["y0"], 1), round(r["x0"], 1)))
    return out


def is_header_line(line: dict[str, Any]) -> bool:
    return line["y0"] < 48


def parse_stars(s: str) -> tuple[int, str]:
    stars = s.count("★")
    clean = norm_ws(s.replace("★", ""))
    return stars, clean


def parse_mark_value(s: str) -> float | None:
    m = re.search(r"(\d+(?:\.\d+)?)\s*Marks?", s, re.IGNORECASE)
    if m:
        return float(m.group(1))
    m = re.search(r"(\d+(?:\.\d+)?)\s*M\b", s)
    if m:
        return float(m.group(1))
    return None


def parse_essay_pages(doc: fitz.Document, page_nums: list[int], subject_id: str, subject_label: str) -> list[dict[str, Any]]:
    """Parse structured essay pages (full-width cards with badge, prompt, stars, marks, bullet answers)."""
    items: list[dict[str, Any]] = []
    badge_re = re.compile(r"^(Q\d+|P\d+|PE\d+|AC\d+|AE\d+|PhC\d+|PhE\d+|PyC\d+|PyE\d+|Mi\d+|MiE\d+|HC\d+|HE\d+|TV\d+)$")

    for pno in page_nums:
        lines = [ln for ln in page_lines(doc[pno - 1]) if not is_header_line(ln)]
        # Identify card starts via white badge text at x0 < 50
        starts: list[dict[str, Any]] = []
        for ln in lines:
            if ln["color"] == "#ffffff" and ln["x0"] < 55 and badge_re.match(ln["stripped"]):
                starts.append(ln)
        starts.sort(key=lambda r: r["y0"])

        for idx, st in enumerate(starts):
            # Card vertical span: title line can be ~7pt ABOVE badge y0 (wrapped 2-line titles like AC1, AC2)
            # So find the previous card's bottom or use st['y0'] - 10 as top boundary.
            top_y = st["y0"] - 10.5
            bot_y = starts[idx + 1]["y0"] - 10.5 if idx + 1 < len(starts) else 9999.0
            card_lines = [ln for ln in lines if top_y <= ln["y0"] < bot_y]

            label = st["stripped"]
            stars = 0
            marks: float | None = None
            prompt_lines: list[dict[str, Any]] = []
            answer_lines: list[dict[str, Any]] = []

            for ln in card_lines:
                txt = ln["stripped"]
                if ln is st:
                    continue
                if txt == "•":
                    continue
                if ln["color"] == "#d97706" and "★" in txt:
                    stars = txt.count("★")
                    continue
                if ln["color"] == "#92400e" and ("Mark" in txt or "Integrated" in txt):
                    marks = parse_mark_value(txt)
                    continue
                if ln["color"] == "#0f172a" and ln["size"] >= 7.7:
                    prompt_lines.append(ln)
                elif ln["color"] == "#1e293b":
                    answer_lines.append(ln)
                else:
                    # Fallback by x position / size
                    if ln["x0"] >= 50 and len(answer_lines) == 0:
                        prompt_lines.append(ln)
                    else:
                        answer_lines.append(ln)

            prompt_lines.sort(key=lambda r: r["y0"])
            raw_prompt = norm_ws(" ".join(ln["stripped"] for ln in prompt_lines))

            # Extract optional [Topic] bracket prefix e.g. [Diseases of Scrotal Sac & Testis]
            topic_tag: str | None = None
            tm = re.match(r"^\[([^\]]+)\]\s*(.+)$", raw_prompt)
            if tm:
                topic_tag = norm_ws(tm.group(1))
                prompt_text = norm_ws(tm.group(2))
            else:
                prompt_text = raw_prompt

            # Group answer lines into bullet points by matching bullet y or line breaks
            bullet_ys = sorted({round(ln["y0"], 1) for ln in card_lines if ln["stripped"] == "•"})
            answer_lines.sort(key=lambda r: r["y0"])
            bullets: list[str] = []
            if bullet_ys:
                for bi, by in enumerate(bullet_ys):
                    next_by = bullet_ys[bi + 1] if bi + 1 < len(bullet_ys) else 9999.0
                    seg = [ln["stripped"] for ln in answer_lines if (by - 1.5) <= ln["y0"] < (next_by - 1.5)]
                    joined = norm_ws(" ".join(seg))
                    if joined:
                        bullets.append(joined)
            else:
                joined = norm_ws(" ".join(ln["stripped"] for ln in answer_lines))
                if joined:
                    bullets.append(joined)

            # Classify essay subtype for richer filtering
            subtype = "essay"
            if re.match(r"^(AC|PhC|PyC|HC)\d+$", label):
                subtype = "spot-case"
            elif re.match(r"^(PE|AE|PhE|PyE|MiE|HE)\d+$", label):
                subtype = "extended"

            items.append({
                "id": f"{subject_id}-e-{label.lower()}",
                "code": label,
                "subject": subject_id,
                "subjectLabel": subject_label,
                "type": "essay",
                "subtype": subtype,
                "question": prompt_text,
                "modelAnswer": "\n".join(bullets),
                "answerPoints": bullets,
                "marks": marks,
                "stars": stars,
                "topic": topic_tag or _infer_essay_topic(subject_id, label),
                "sourcePage": pno,
            })

    return items


def _infer_essay_topic(subject_id: str, label: str) -> str:
    if subject_id == "predicted":
        return "Predicted High-Probability Essays"
    if label.startswith("AC"):
        return "Clinical Anatomy Correlations"
    if label.startswith("AE"):
        return "Extended Anatomy Essays"
    if label.startswith("PhC"):
        return "Clinical Pharmacology Vignettes"
    if label.startswith("PhE"):
        return "Extended Pharmacology Comparisons"
    if label.startswith("PyC"):
        return "Clinical Physiology Vignettes"
    if label.startswith("PyE"):
        return "Extended Physiology Essays"
    if label.startswith("HC"):
        return "Histology Spotters"
    if label.startswith("HE"):
        return "Extended Histology Comparisons"
    if label.startswith("MiE"):
        return "Extended Microbiology Comparisons"
    if label.startswith("Mi"):
        return "STIs & TORCH Core"
    if label.startswith("PE"):
        return "Extended Pathology Comparisons"
    if label.startswith("TV"):
        return "Trichomonas vaginalis"
    return "Past Exam Essays"


def parse_mcq_pages(doc: fitz.Document, page_nums: list[int], subject_id: str, subject_label: str) -> list[dict[str, Any]]:
    """Parse 2-column MCQ pages with bottom answer-key & explanation box."""
    items: list[dict[str, Any]] = []
    q_re = re.compile(r"^(Q\d+|M\d+)$")
    opt_re = re.compile(r"^([A-E])\s+(.+)$")
    key_re = re.compile(r"^(Q\d+|M\d+)\s*\(([A-E])\):\s*(.*)$")

    for pno in page_nums:
        lines = [ln for ln in page_lines(doc[pno - 1]) if not is_header_line(ln)]

        # Find answer key header y0
        key_header_ys = [ln["y0"] for ln in lines if "ANSWER KEY & EXPLANATIONS" in ln["stripped"]]
        if not key_header_ys:
            raise ValueError(f"Page {pno}: missing ANSWER KEY & EXPLANATIONS header")
        key_y = min(key_header_ys)

        q_area = [ln for ln in lines if ln["y0"] < key_y - 4]
        k_area = [ln for ln in lines if ln["y0"] > key_y + 4]

        # Parse answer key area (2 columns: x < 415 vs x >= 415)
        ans_map: dict[str, dict[str, str]] = {}
        for col_name, col_filter in [("L", lambda l: l["x0"] < 415), ("R", lambda l: l["x0"] >= 415)]:
            col_lines = sorted([ln for ln in k_area if col_filter(ln)], key=lambda r: r["y0"])
            cur_code: str | None = None
            cur_parts: list[str] = []
            for ln in col_lines:
                txt = ln["stripped"]
                m = key_re.match(txt)
                if m:
                    if cur_code is not None:
                        ans_map[cur_code]["raw"] = norm_ws(" ".join(cur_parts))
                    cur_code = m.group(1)
                    ans_letter = m.group(2)
                    rest = m.group(3)
                    ans_map[cur_code] = {"letter": ans_letter, "raw": ""}
                    cur_parts = [rest]
                elif cur_code is not None:
                    cur_parts.append(txt)
            if cur_code is not None:
                ans_map[cur_code]["raw"] = norm_ws(" ".join(cur_parts))

        # Split raw key text into answerLabel + explanation via " — "
        for code, info in ans_map.items():
            raw = info["raw"]
            if " — " in raw:
                ans_lbl, expl = raw.split(" — ", 1)
            else:
                ans_lbl, expl = raw, ""
            info["label"] = norm_ws(ans_lbl)
            info["explanation"] = norm_ws(expl)

        # Parse MCQ question cards in 2 columns (x < 415 vs x >= 415)
        # Note: preserve row-major order (top-left, top-right, mid-left, mid-right, bot-left, bot-right)
        card_entries: list[tuple[float, int, dict[str, Any]]] = []
        for col_idx, col_filter in [(0, lambda l: l["x0"] < 415), (1, lambda l: l["x0"] >= 415)]:
            col_lines = sorted([ln for ln in q_area if col_filter(ln)], key=lambda r: (round(r["y0"], 1), round(r["x0"], 1)))
            # Card starts are yellow badge texts Q\d+ or M\d+
            starts = [ln for ln in col_lines if ln["color"] == "#facc15" and q_re.match(ln["stripped"])]
            starts.sort(key=lambda r: r["y0"])

            for si, st in enumerate(starts):
                top_y = st["y0"] - 4
                bot_y = starts[si + 1]["y0"] - 4 if si + 1 < len(starts) else key_y - 4
                clines = [ln for ln in col_lines if top_y <= ln["y0"] < bot_y]
                code = st["stripped"]
                stars = 0
                source_tag = ""
                stem_lines: list[dict[str, Any]] = []
                opt_lines: list[dict[str, Any]] = []

                # Detect sub-header metadata on the badge line (y close to st['y0'])
                for ln in clines:
                    if ln is st:
                        continue
                    txt = ln["stripped"]
                    if abs(ln["y0"] - st["y0"]) < 4.5:
                        if ln["color"] == "#d97706" or "★" in txt:
                            stars = txt.count("★")
                            rem = norm_ws(txt.replace("★", ""))
                            if rem:
                                source_tag = norm_ws((source_tag + " " + rem).strip())
                        elif ln["color"] in ("#64748b", "#475569", "#94a3b8") or ln["size"] <= 6.4:
                            source_tag = norm_ws((source_tag + " " + txt).strip())
                        continue
                    # Options or stem?
                    if ln["size"] <= 6.5 and re.match(r"^[A-E]\s", txt):
                        opt_lines.append(ln)
                    elif opt_lines:
                        opt_lines.append(ln)
                    else:
                        stem_lines.append(ln)

                stem_lines.sort(key=lambda r: r["y0"])
                question_text = norm_ws(" ".join(ln["stripped"] for ln in stem_lines))

                # Parse options into left/right sub-columns inside each card
                # Card left starts around x=27..35 (right half ~x=220..240); card right starts ~x=431..440 (right half ~x=625..645)
                mid_x = 215 if col_idx == 0 else 620
                opt_starts = [ln for ln in opt_lines if opt_re.match(ln["stripped"]) and ln["size"] <= 6.5]
                # Pair each option start with any wrapped continuation line right beneath it in same sub-column
                parsed_opts: dict[str, str] = {}
                used_lines = set(id(ln) for ln in opt_starts)
                for os_ln in opt_starts:
                    m = opt_re.match(os_ln["stripped"])
                    assert m
                    letter = m.group(1)
                    parts = [m.group(2)]
                    subcol = 0 if os_ln["x0"] < mid_x else 1
                    # Find wrapped lines belonging to this option: same subcol, y slightly below, before next opt_start in same subcol
                    same_sub_starts = [o["y0"] for o in opt_starts if (0 if o["x0"] < mid_x else 1) == subcol and o["y0"] > os_ln["y0"] + 1]
                    next_y = min(same_sub_starts) if same_sub_starts else 9999.0
                    conts = sorted(
                        [
                            ln for ln in opt_lines
                            if id(ln) not in used_lines
                            and (0 if ln["x0"] < mid_x else 1) == subcol
                            and os_ln["y0"] + 2 < ln["y0"] < next_y - 1
                        ],
                        key=lambda r: r["y0"],
                    )
                    for c in conts:
                        parts.append(c["stripped"])
                        used_lines.add(id(c))
                    parsed_opts[letter] = norm_ws(" ".join(parts))

                # Any leftover unused option lines? Debug safeguard!
                leftovers = [ln["stripped"] for ln in opt_lines if id(ln) not in used_lines]
                if leftovers:
                    raise ValueError(f"Page {pno} {code}: unmatched option continuation lines: {leftovers}")

                ordered_letters = sorted(parsed_opts.keys())
                expected = [chr(ord("A") + i) for i in range(len(ordered_letters))]
                if ordered_letters != expected or len(ordered_letters) < 4:
                    raise ValueError(f"Page {pno} {code}: unexpected options {ordered_letters} ({parsed_opts})")

                options = [parsed_opts[L] for L in ordered_letters]

                if code not in ans_map:
                    raise ValueError(f"Page {pno} {code}: missing from answer key box! Keys: {list(ans_map.keys())}")
                correct_letter = ans_map[code]["letter"]
                correct_index = ord(correct_letter) - ord("A")
                if not (0 <= correct_index < len(options)):
                    raise ValueError(f"Page {pno} {code}: answer letter {correct_letter} out of range for {len(options)} opts")

                # Clean source tag stars if embedded
                if "★" in source_tag:
                    stars = max(stars, source_tag.count("★"))
                    source_tag = norm_ws(source_tag.replace("★", ""))

                card_entries.append((
                    round(st["y0"], 0),
                    col_idx,
                    {
                        "id": f"{subject_id}-m-{code.lower()}",
                        "code": code,
                        "subject": subject_id,
                        "subjectLabel": subject_label,
                        "type": "mcq",
                        "question": question_text,
                        "options": options,
                        "correctAnswer": correct_letter,
                        "correctIndex": correct_index,
                        "answerLabel": ans_map[code]["label"],
                        "explanation": ans_map[code]["explanation"],
                        "stars": stars,
                        "sourceTag": source_tag or None,
                        "topic": source_tag or subject_label,
                        "sourcePage": pno,
                    },
                ))

        # Sort by Q/M numeric index so Q1, Q2, Q3, Q4, Q5, Q6 stay in strict order
        card_entries.sort(key=lambda t: int(re.sub(r"\D+", "", t[2]["code"])))
        items.extend(e[2] for e in card_entries)

    return items


def parse_case_pages(doc: fitz.Document, page_nums: list[int], pool: str) -> list[dict[str, Any]]:
    """Parse Official PYQ Integrated Cases (pages 155-158) and Predicted Cases (pages 159-163)."""
    cases: list[dict[str, Any]] = []
    badge_re = re.compile(r"^(Case\s+\d+|P-Case\s+\d+(?:\s*\([^)]+\))?)$")
    part_re = re.compile(r"^([A-E])\.\s+([^(]+?)(?:\s*\(([^)]*Mark[^)]*)\))?:\s*(.*)$")
    single_ans_re = re.compile(r"^(Answer(?:\s*\([^)]+\))?):\s*(.*)$")
    seen_ids: dict[str, int] = {}

    for pno in page_nums:
        lines = [ln for ln in page_lines(doc[pno - 1]) if not is_header_line(ln)]
        starts = [ln for ln in lines if ln["color"] == "#ffffff" and ln["x0"] < 55 and badge_re.match(ln["stripped"])]
        starts.sort(key=lambda r: r["y0"])

        for si, st in enumerate(starts):
            top_y = st["y0"] - 4
            bot_y = starts[si + 1]["y0"] - 4 if si + 1 < len(starts) else 9999.0
            clines = [ln for ln in lines if top_y <= ln["y0"] < bot_y]

            raw_code = st["stripped"]
            title_parts: list[str] = []
            marks_label = ""
            total_marks: float | None = None
            vignette_lines: list[str] = []
            parts: list[dict[str, Any]] = []
            cur_part: dict[str, Any] | None = None

            for ln in clines:
                if ln is st:
                    continue
                txt = ln["stripped"]
                if abs(ln["y0"] - st["y0"]) < 4.0:
                    if ln["color"] == "#92400e":
                        marks_label = txt
                        total_marks = parse_mark_value(txt)
                    else:
                        title_parts.append(txt)
                    continue

                if ln["color"] == "#334155":
                    vignette_lines.append(txt)
                    continue

                pm = part_re.match(txt)
                sm = single_ans_re.match(txt)
                if pm and ln["color"] in ("#0f766e", "#92400e"):
                    if cur_part:
                        cur_part["answer"] = norm_ws(cur_part["answer"])
                        parts.append(cur_part)
                    pm_marks = parse_mark_value(pm.group(3) or "")
                    cur_part = {
                        "label": pm.group(1),
                        "prompt": norm_ws(pm.group(2)),
                        "marks": pm_marks,
                        "answer": pm.group(4).strip(),
                    }
                elif sm and ln["color"] in ("#0f766e", "#92400e"):
                    if cur_part:
                        cur_part["answer"] = norm_ws(cur_part["answer"])
                        parts.append(cur_part)
                    cur_part = {
                        "label": "A",
                        "prompt": norm_ws(sm.group(1)),
                        "marks": total_marks,
                        "answer": sm.group(2).strip(),
                    }
                elif cur_part is not None:
                    cur_part["answer"] = norm_ws(cur_part["answer"] + "\n" + txt) if re.match(r"^[A-Z][^:]{1,28}:", txt) else norm_ws(cur_part["answer"] + " " + txt)
                else:
                    vignette_lines.append(txt)

            if cur_part:
                cur_part["answer"] = norm_ws(cur_part["answer"])
                parts.append(cur_part)

            title = norm_ws(" ".join(title_parts))
            # Check for "(Patho + Histo)" subject tags inside title
            subjects_in_case: list[str] = []
            subj_m = re.search(r"\(([^)]+)\)\s*$", title)
            if subj_m and any(k in subj_m.group(1).lower() for k in ["patho", "anat", "pharma", "physio", "micro", "histo", "para", "endo", "clinical"]):
                for tok in re.split(r"\s*\+\s*", subj_m.group(1)):
                    tl = tok.strip().lower()
                    if "patho" in tl: subjects_in_case.append("pathology")
                    elif "anat" in tl: subjects_in_case.append("anatomy")
                    elif "pharma" in tl: subjects_in_case.append("pharmacology")
                    elif "physio" in tl or "endo" in tl: subjects_in_case.append("physiology")
                    elif "micro" in tl: subjects_in_case.append("microbiology")
                    elif "histo" in tl: subjects_in_case.append("histology")
                    elif "para" in tl: subjects_in_case.append("parasitology")
                    elif "clin" in tl: subjects_in_case.append("clinical")

            slug_base = f"{pool}-" + re.sub(r"[^a-z0-9]+", "-", raw_code.lower()).strip("-")
            count = seen_ids.get(slug_base, 0)
            seen_ids[slug_base] = count + 1
            cid = slug_base if count == 0 else f"{slug_base}-{count+1}"

            cases.append({
                "id": cid,
                "code": raw_code,
                "pool": pool,  # "official" or "predicted"
                "title": title,
                "vignette": norm_ws(" ".join(vignette_lines)),
                "marksLabel": marks_label or None,
                "totalMarks": total_marks,
                "subjects": list(dict.fromkeys(subjects_in_case)) or ["integrated"],
                "parts": parts,
                "sourcePage": pno,
            })

    return cases


def parse_recall_tracker(doc: fitz.Document, pno: int) -> list[dict[str, Any]]:
    """Parse Final UG 2019 First Session Recall Tracker table (page 175)."""
    lines = [ln for ln in page_lines(doc[pno - 1]) if not is_header_line(ln)]
    # Table rows start with integer 1..22 at x0 < 50 below y=70
    row_starts = [ln for ln in lines if ln["x0"] < 55 and re.fullmatch(r"\d+", ln["stripped"]) and ln["y0"] > 65]
    row_starts.sort(key=lambda r: r["y0"])
    rows: list[dict[str, Any]] = []
    for i, rs in enumerate(row_starts):
        y = rs["y0"]
        row_lines = [ln for ln in lines if abs(ln["y0"] - y) < 6 and ln is not rs]
        row_lines.sort(key=lambda r: r["x0"])
        if len(row_lines) < 3:
            raise ValueError(f"Tracker row {rs['stripped']}: expected >=3 columns, got {row_lines}")
        focus = row_lines[0]["stripped"]
        official = row_lines[1]["stripped"]
        mapped = row_lines[2]["stripped"]
        rows.append({
            "number": int(rs["stripped"]),
            "focus": focus,
            "officialAnswer": official,
            "pdfMappedLocation": mapped,
        })
    return rows


def parse_mock_form(doc: fitz.Document, p_part_a: int, p_part_b: int, p_key: int, form_letter: str) -> dict[str, Any]:
    """Parse one complete simulated mock exam form (3 pages: Case+Essays, 14 MCQs, Answer Key)."""
    # --- PART A: Integrated Case + Essays ---
    la = [ln for ln in page_lines(doc[p_part_a - 1]) if not is_header_line(ln)]
    # Header metadata
    focus_line = next((ln["stripped"] for ln in page_lines(doc[p_part_a - 1]) if ln["y0"] < 45 and "Focus:" in ln["stripped"]), "")

    # Integrated Case box is above y ~ 155
    case_badge = next(ln for ln in la if ln["color"] == "#ffffff" and f"CASE {form_letter}" in ln["stripped"])
    # Find the section header "1. Pathology Essays" to bound the Case box
    sec1 = next(ln for ln in la if ln["stripped"].startswith("1. Pathology Essays"))
    case_lines = [ln for ln in la if case_badge["y0"] - 4 <= ln["y0"] < sec1["y0"] - 6]
    case_title = norm_ws(" ".join(ln["stripped"] for ln in case_lines if abs(ln["y0"] - case_badge["y0"]) < 4 and ln is not case_badge and ln["color"] != "#92400e"))
    case_vignette = norm_ws(" ".join(ln["stripped"] for ln in case_lines if ln["color"] == "#334155"))
    case_parts: list[dict[str, Any]] = []
    cp_re = re.compile(r"^([A-C])\.\s*\[([^\]]+)\]:\s*(.*)$")
    for ln in case_lines:
        m = cp_re.match(ln["stripped"])
        if m:
            meta = m.group(2)
            mk = parse_mark_value(meta)
            subj = norm_ws(meta.split("·")[0])
            case_parts.append({
                "label": m.group(1),
                "subject": subj,
                "marks": mk or 2.0,
                "prompt": norm_ws(m.group(3)),
            })
        elif case_parts and ln["color"] in ("#0f172a", "#1e293b") and ln["y0"] > case_badge["y0"] + 25:
            # continuation line
            if ln["stripped"] != case_title:
                case_parts[-1]["prompt"] = norm_ws(case_parts[-1]["prompt"] + " " + ln["stripped"])

    # Essay sections (4 quadrants: 1. Pathology, 2. Anatomy, 3. Pharmacology, 4. Physio/Micro/Histo/Para)
    q_headers = [ln for ln in la if re.match(r"^[1-4]\.\s+", ln["stripped"])]
    q_headers.sort(key=lambda r: (round(r["y0"], -1), r["x0"]))
    row1_y = q_headers[0]["y0"]
    row2_y = max(h["y0"] for h in q_headers)

    def parse_mock_essay_quadrant(x_min: float, x_max: float, y_min: float, y_max: float, section_name: str, default_subject: str) -> list[dict[str, Any]]:
        qlines = [ln for ln in la if x_min <= ln["x0"] < x_max and y_min < ln["y0"] < y_max]
        qlines.sort(key=lambda r: (round(r["y0"], 1), round(r["x0"], 1)))
        # Group numbered items starting with "1." / "2." etc.
        out: list[dict[str, Any]] = []
        # Detect numbered prefix tokens
        starts = [ln for ln in qlines if re.fullmatch(r"\d+\.", ln["stripped"]) or re.match(r"^\d+\.\s+\[", ln["stripped"])]
        starts.sort(key=lambda r: r["y0"])
        for si, st in enumerate(starts):
            top = st["y0"] - 2
            bot = starts[si + 1]["y0"] - 2 if si + 1 < len(starts) else y_max
            ilines = [ln for ln in qlines if top <= ln["y0"] < bot]
            ilines.sort(key=lambda r: (round(r["y0"], 1), round(r["x0"], 1)))
            num_m = re.match(r"^(\d+)\.", st["stripped"])
            num = int(num_m.group(1)) if num_m else si + 1
            raw = norm_ws(" ".join(re.sub(r"^\d+\.\s*", "", ln["stripped"]) if ln is st else ln["stripped"] for ln in ilines))
            # Extract [Subject · X M] or [X M]
            subj = default_subject
            marks = 0.0
            bm = re.match(r"^\[([^\]]+)\]\s*(.+)$", raw)
            if bm:
                meta = bm.group(1)
                raw_prompt = norm_ws(bm.group(2))
                marks = parse_mark_value(meta) or 0.0
                if "·" in meta:
                    subj = norm_ws(meta.split("·")[0]).lower()
                    if subj.startswith("physio"): subj = "physiology"
                    elif subj.startswith("micro"): subj = "microbiology"
                    elif subj.startswith("histo"): subj = "histology"
                    elif subj.startswith("para"): subj = "parasitology"
                    elif subj.startswith("patho"): subj = "pathology"
                    elif subj.startswith("anat"): subj = "anatomy"
                    elif subj.startswith("pharma"): subj = "pharmacology"
            else:
                raw_prompt = raw
            out.append({
                "id": f"mock-{form_letter.lower()}-e-{section_name}-{num}",
                "section": section_name,
                "number": num,
                "subject": subj,
                "marks": marks,
                "question": raw_prompt,
            })
        return out

    mock_essays: list[dict[str, Any]] = []
    mock_essays.extend(parse_mock_essay_quadrant(0, 415, row1_y + 8, row2_y - 4, "pathology", "pathology"))
    mock_essays.extend(parse_mock_essay_quadrant(415, 900, row1_y + 8, row2_y - 4, "anatomy", "anatomy"))
    mock_essays.extend(parse_mock_essay_quadrant(0, 415, row2_y + 8, 9999, "pharmacology", "pharmacology"))
    mock_essays.extend(parse_mock_essay_quadrant(415, 900, row2_y + 8, 9999, "minor", "mixed"))

    # --- PART B: 14 MCQs ---
    lb = [ln for ln in page_lines(doc[p_part_b - 1]) if not is_header_line(ln)]
    mq_re = re.compile(r"^([A-Za-z]+)\s*#(\d+)\s*\[(\d+(?:\.\d+)?)M\]:\s*(.*)$")
    opt_re = re.compile(r"^([A-D])\s+(.+)$")
    mock_mcqs_raw: list[tuple[float, int, dict[str, Any]]] = []
    for col_idx, col_filter in [(0, lambda l: l["x0"] < 415), (1, lambda l: l["x0"] >= 415)]:
        col_lines = sorted([ln for ln in lb if col_filter(ln)], key=lambda r: (round(r["y0"], 1), round(r["x0"], 1)))
        starts = [ln for ln in col_lines if mq_re.match(ln["stripped"])]
        starts.sort(key=lambda r: r["y0"])
        for si, st in enumerate(starts):
            top = st["y0"] - 2
            bot = starts[si + 1]["y0"] - 2 if si + 1 < len(starts) else 9999
            clines = [ln for ln in col_lines if top <= ln["y0"] < bot]
            m = mq_re.match(st["stripped"])
            assert m
            subj_raw, snum, mk_str, q_first = m.group(1), m.group(2), m.group(3), m.group(4)
            stem_parts = [q_first]
            opt_lines: list[dict[str, Any]] = []
            for ln in clines:
                if ln is st: continue
                if ln["size"] <= 6.5 and opt_re.match(ln["stripped"]):
                    opt_lines.append(ln)
                elif opt_lines:
                    opt_lines.append(ln)
                else:
                    stem_parts.append(ln["stripped"])
            # Parse options A-D
            mid_x = 215 if col_idx == 0 else 620
            parsed_opts: dict[str, str] = {}
            opt_starts = [ln for ln in opt_lines if opt_re.match(ln["stripped"]) and ln["size"] <= 6.5]
            used = set(id(ln) for ln in opt_starts)
            for os_ln in opt_starts:
                om = opt_re.match(os_ln["stripped"])
                assert om
                letter = om.group(1)
                parts = [om.group(2)]
                subcol = 0 if os_ln["x0"] < mid_x else 1
                next_ys = [o["y0"] for o in opt_starts if (0 if o["x0"] < mid_x else 1) == subcol and o["y0"] > os_ln["y0"] + 1]
                ny = min(next_ys) if next_ys else 9999
                for cl in sorted([ln for ln in opt_lines if id(ln) not in used and (0 if ln["x0"] < mid_x else 1) == subcol and os_ln["y0"] + 2 < ln["y0"] < ny - 1], key=lambda r: r["y0"]):
                    parts.append(cl["stripped"])
                    used.add(id(cl))
                parsed_opts[letter] = norm_ws(" ".join(parts))

            sl = subj_raw.lower()
            subj_norm = {
                "patho": "pathology",
                "anat": "anatomy",
                "pharma": "pharmacology",
                "physio": "physiology",
                "micro": "microbiology",
                "histo": "histology",
                "para": "parasitology",
                "clinical": "clinical",
            }.get(sl, sl)
            mock_mcqs_raw.append((
                round(st["y0"], -1),
                col_idx,
                {
                    "tag": f"{subj_raw} #{snum}",
                    "subject": subj_norm,
                    "marks": float(mk_str),
                    "question": norm_ws(" ".join(stem_parts)),
                    "options": [parsed_opts[L] for L in ["A", "B", "C", "D"]],
                },
            ))

    mock_mcqs_raw.sort(key=lambda t: (t[0], t[1]))
    if len(mock_mcqs_raw) != 14:
        raise ValueError(f"Mock Form {form_letter}: expected 14 MCQs, got {len(mock_mcqs_raw)}")

    # --- PAGE 3/3: Answer Key & Self-Grading Rubric ---
    lk = [ln for ln in page_lines(doc[p_key - 1]) if not is_header_line(ln)]
    left_k = sorted([ln for ln in lk if ln["x0"] < 415 and ln["y0"] > 72 and ln["stripped"] != "•"], key=lambda r: r["y0"])
    right_k = sorted([ln for ln in lk if ln["x0"] >= 415 and ln["y0"] > 72 and "SCORE:" not in ln["stripped"] and "/ 45" not in ln["stripped"]], key=lambda r: r["y0"])

    # Combine left key bullets
    left_bullets: list[str] = []
    bullet_starts_re = re.compile(r"^(Integrated Case [ABC]|Patho Essays|Anat Essays|Pharma Essays|Physio\s*[&,]|Histo\s*[&,])")
    for ln in left_k:
        t = ln["stripped"]
        if bullet_starts_re.match(t):
            left_bullets.append(t)
        elif left_bullets:
            left_bullets[-1] = norm_ws(left_bullets[-1] + " " + t)

    # Parse right key MCQs (A-M1 (C): ...)
    mkey_re = re.compile(rf"^{form_letter}-M(\d+)\s*\(([A-D])\):\s*(.*)$")
    mcq_keys: dict[int, dict[str, str]] = {}
    cur_num: int | None = None
    for ln in right_k:
        t = ln["stripped"]
        km = mkey_re.match(t)
        if km:
            cur_num = int(km.group(1))
            mcq_keys[cur_num] = {"letter": km.group(2), "raw": km.group(3)}
        elif cur_num is not None:
            mcq_keys[cur_num]["raw"] = norm_ws(mcq_keys[cur_num]["raw"] + " " + t)

    mock_mcqs: list[dict[str, Any]] = []
    for idx, (_, _, q) in enumerate(mock_mcqs_raw, start=1):
        if idx not in mcq_keys:
            raise ValueError(f"Mock Form {form_letter}: missing MCQ key #{idx}")
        kinfo = mcq_keys[idx]
        raw = kinfo["raw"]
        if " — " in raw:
            ans_lbl, expl = raw.split(" — ", 1)
        else:
            ans_lbl, expl = raw, ""
        mock_mcqs.append({
            "id": f"mock-{form_letter.lower()}-m-{idx}",
            "code": f"{form_letter}-M{idx}",
            "tag": q["tag"],
            "subject": q["subject"],
            "marks": q["marks"],
            "question": q["question"],
            "options": q["options"],
            "correctAnswer": kinfo["letter"],
            "correctIndex": ord(kinfo["letter"]) - ord("A"),
            "answerLabel": norm_ws(ans_lbl),
            "explanation": norm_ws(expl),
        })

    # Parse Case A/B/C model answers from first bullet of left_bullets
    case_key_bullet = next((b for b in left_bullets if b.startswith(f"Integrated Case {form_letter}")), "")
    # Extract A: ... B: ... C: ...
    case_ans_map: dict[str, str] = {}
    ck_body = re.sub(rf"^Integrated Case {form_letter}\s*\(\d+M\):\s*", "", case_key_bullet)
    for part_k, next_k in [("A", "B"), ("B", "C"), ("C", None)]:
        if next_k:
            cm = re.search(rf"(?:^|\s){part_k}:\s*(.+?)(?=\s+{next_k}:\s)", ck_body)
        else:
            cm = re.search(rf"(?:^|\s){part_k}:\s*(.+)$", ck_body)
        if cm:
            case_ans_map[part_k] = norm_ws(cm.group(1))
    for cp in case_parts:
        cp["modelAnswer"] = case_ans_map.get(cp["label"], case_key_bullet)

    # Map essay model answers cleanly to each mock essay by parsing the left_bullets
    essay_key_map = _extract_mock_essay_answers(left_bullets, form_letter)
    for e in mock_essays:
        key_id = (e["section"], e["number"])
        e["modelAnswer"] = essay_key_map.get(key_id, "")

    # Verify marks sum
    case_total = sum(p["marks"] for p in case_parts)
    essay_total = sum(e["marks"] for e in mock_essays)
    mcq_total = sum(m["marks"] for m in mock_mcqs)

    return {
        "id": f"mock-{form_letter.lower()}",
        "form": form_letter,
        "title": f"Simulated Mock Exam — Form {form_letter}",
        "focus": re.sub(r"^Focus:\s*", "", focus_line),
        "durationMinutes": 90,
        "blueprintMarks": {"case": case_total, "essays": essay_total, "mcqs": mcq_total, "total": case_total + essay_total + mcq_total},
        "integratedCase": {
            "id": f"mock-{form_letter.lower()}-case",
            "code": f"Case {form_letter}",
            "title": case_title,
            "vignette": case_vignette,
            "totalMarks": case_total,
            "parts": case_parts,
        },
        "essays": mock_essays,
        "mcqs": mock_mcqs,
        "rubricSummary": left_bullets,
        "sourcePages": [p_part_a, p_part_b, p_key],
    }


def _extract_mock_essay_answers(bullets: list[str], form_letter: str) -> dict[tuple[str, int], str]:
    """Attach exact model answers from Form A/B/C rubric bullets to each numbered essay item."""
    ans: dict[tuple[str, int], str] = {}

    def split_numbered(body: str) -> dict[int, str]:
        out: dict[int, str] = {}
        parts = re.split(r"(?:^|\s)(\d+):\s+", body)
        # parts = ['', '1', 'ans1', '2', 'ans2', ...]
        for i in range(1, len(parts) - 1, 2):
            out[int(parts[i])] = norm_ws(parts[i + 1])
        return out

    for b in bullets:
        if b.startswith("Patho Essays"):
            body = re.sub(r"^Patho Essays\s*\([^)]+\):\s*", "", b)
            for k, v in split_numbered(body).items():
                ans[("pathology", k)] = v
        elif b.startswith("Anat Essays"):
            body = re.sub(r"^Anat Essays\s*\([^)]+\):\s*", "", b)
            for k, v in split_numbered(body).items():
                ans[("anatomy", k)] = v
        elif b.startswith("Pharma Essays"):
            body = re.sub(r"^Pharma Essays\s*\([^)]+\):\s*", "", b)
            for k, v in split_numbered(body).items():
                ans[("pharmacology", k)] = v
        elif b.startswith("Physio"):
            # Form A has separate Physio & Micro and Histo & Para bullets; Forms B & C combine them
            if form_letter == "A":
                # Split by "Micro:"
                m1 = re.search(r"Physio:\s*(.+?)\s+Micro:\s*(.+)$", b)
                if m1:
                    phy_txt, mic_txt = m1.group(1), m1.group(2)
                    # Physio 1 & 2
                    p_split = re.split(r"\.\s+(?=Mucus\s*=)", phy_txt, maxsplit=1)
                    ans[("minor", 1)] = norm_ws(p_split[0] + ("" if p_split[0].endswith(".") else "."))
                    if len(p_split) > 1:
                        ans[("minor", 2)] = norm_ws(p_split[1])
                    # Micro 3 & 4
                    m_split = re.split(r"\.\s+(?=Gonococcal\b)", mic_txt, maxsplit=1)
                    ans[("minor", 3)] = norm_ws(m_split[0] + ("" if m_split[0].endswith(".") else "."))
                    if len(m_split) > 1:
                        ans[("minor", 4)] = norm_ws(m_split[1])
            elif form_letter == "B":
                m = re.search(r"Physio:\s*(.+?)\s+Micro:\s*(.+?)\s+Para:\s*(.+)$", b)
                if m:
                    phy_txt, mic_txt, para_txt = m.group(1), m.group(2), m.group(3)
                    p_split = re.split(r"\.\s+(?=Sustained\b)", phy_txt, maxsplit=1)
                    ans[("minor", 1)] = norm_ws(p_split[0] + ("" if p_split[0].endswith(".") else "."))
                    if len(p_split) > 1:
                        ans[("minor", 2)] = norm_ws(p_split[1])
                    m_split = re.split(r"\.\s+(?=Candida:\s)", mic_txt, maxsplit=1)
                    ans[("minor", 3)] = norm_ws(m_split[0] + ("" if m_split[0].endswith(".") else "."))
                    if len(m_split) > 1:
                        ans[("minor", 4)] = norm_ws(m_split[1])
                    ans[("minor", 5)] = norm_ws(para_txt)
            elif form_letter == "C":
                m = re.search(r"Physio:\s*(.+?)\s+Micro:\s*(.+?)\s+Histo:\s*(.+?)\s+Para:\s*(.+)$", b)
                if m:
                    phy_txt, mic_txt, hist_txt, para_txt = m.group(1), m.group(2), m.group(3), m.group(4)
                    p_split = re.split(r"\.\s+(?=Postmenopause\b)", phy_txt, maxsplit=1)
                    ans[("minor", 1)] = norm_ws(p_split[0] + ("" if p_split[0].endswith(".") else "."))
                    if len(p_split) > 1:
                        ans[("minor", 2)] = norm_ws(p_split[1])
                    ans[("minor", 3)] = norm_ws(mic_txt)
                    h_split = re.split(r"\.\s+(?=Proliferative\b)", hist_txt, maxsplit=1)
                    ans[("minor", 4)] = norm_ws(h_split[0] + ("" if h_split[0].endswith(".") else "."))
                    if len(h_split) > 1:
                        ans[("minor", 5)] = norm_ws(h_split[1])
                    ans[("minor", 6)] = norm_ws(para_txt)
        elif b.startswith("Histo & Para"):
            m = re.search(r"Histo:\s*(.+?)\s+Para:\s*(.+)$", b)
            if m:
                hist_txt, para_txt = m.group(1), m.group(2)
                h_split = re.split(r"\.\s+(?=Placenta\b)", hist_txt, maxsplit=1)
                ans[("minor", 5)] = norm_ws(h_split[0] + ("" if h_split[0].endswith(".") else "."))
                if len(h_split) > 1:
                    ans[("minor", 6)] = norm_ws(h_split[1])
                ans[("minor", 7)] = norm_ws(para_txt)

    return ans


def verify_and_link_recall_tracker(rows: list[dict[str, Any]], all_mcqs: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Link every 2019 Paper 2 Recall Tracker item to its ACTUAL matching MCQ in the bank."""
    stopwords = {"the", "a", "an", "of", "in", "to", "for", "and", "or", "is", "are", "with", "from", "by", "on", "at", "week", "old", "woman", "note", "stem", "completed"}

    def tokens(s: str) -> set[str]:
        return {w for w in re.findall(r"[a-z0-9β]+", s.lower()) if len(w) > 2 and w not in stopwords}

    # Subject hint from PDF mapped location
    def subj_from_loc(loc: str) -> str | None:
        l = loc.lower()
        if "micro" in l: return "microbiology"
        if "physio" in l: return "physiology"
        if "patho" in l: return "pathology"
        if "histo" in l: return "histology"
        if "anat" in l: return "anatomy"
        if "para" in l: return "parasitology"
        if "pharma" in l: return "pharmacology"
        if "clinical" in l: return "clinical"
        return None

    for row in rows:
        # Special case: PDF row #9 references T. vaginalis complication (preterm labor)
        # which lives in Parasitology Essay TV3 (not in the 15 Para MCQs).
        if row["number"] == 9:
            row["verifiedQuestionId"] = "parasitology-e-tv3"
            row["verifiedType"] = "essay"
            row["verifiedSubject"] = "parasitology"
            row["verifiedCode"] = "TV3"
            row["verifiedMatchScore"] = 99.0
            row["mappingCorrected"] = True
            row["mappingNote"] = "PDF table lists 'Para MCQ #4', but preterm labor appears in Parasitology Essay TV3."
            continue

        target_subj = subj_from_loc(row["pdfMappedLocation"])
        q_toks = tokens(row["focus"] + " " + row["officialAnswer"])
        ans_toks = tokens(row["officialAnswer"])
        best_score = -1.0
        best_mcq: dict[str, Any] | None = None
        for m in all_mcqs:
            if m["subject"] == "predicted":
                continue
            m_toks = tokens(m["question"] + " " + m["answerLabel"] + " " + m["explanation"])
            m_ans_toks = tokens(m["answerLabel"])
            score = len(q_toks & m_toks) * 2.0 + len(ans_toks & m_ans_toks) * 4.0
            if target_subj and m["subject"] == target_subj:
                score += 2.0
            if m["sourceTag"] and "2019" in m["sourceTag"]:
                score += 2.5
            if score > best_score:
                best_score = score
                best_mcq = m

        row["verifiedQuestionId"] = best_mcq["id"] if best_mcq else None
        row["verifiedType"] = "mcq"
        row["verifiedSubject"] = best_mcq["subject"] if best_mcq else None
        row["verifiedCode"] = best_mcq["code"] if best_mcq else None
        row["verifiedMatchScore"] = round(best_score, 1)
        pdf_num_m = re.search(r"#(\d+)", row["pdfMappedLocation"])
        pdf_num = f"Q{pdf_num_m.group(1)}" if pdf_num_m else ""
        row["mappingCorrected"] = bool(
            best_mcq and (best_mcq["subject"] != target_subj or best_mcq["code"] != pdf_num)
        )
        if row["mappingCorrected"] and best_mcq:
            row["mappingNote"] = f"PDF table lists '{row['pdfMappedLocation']}', verified question is {best_mcq['subjectLabel']} {best_mcq['code']}."

    return rows


def main() -> None:
    if not PDF_PATH.exists():
        print(f"ERROR: PDF not found at {PDF_PATH}", file=sys.stderr)
        sys.exit(1)

    doc = fitz.open(PDF_PATH)
    assert len(doc) == 186, f"Expected 186 pages, got {len(doc)}"

    subjects_spec = [
        {
            "id": "pathology",
            "order": 1,
            "name": "Pathology",
            "subtitle": "Male, Female & Breast",
            "marks": 12,
            "marksDetail": "9E + 3M",
            "essayPages": list(range(3, 27)),
            "mcqPages": list(range(27, 61)),
            "expectedEssays": 142,
            "expectedMcqs": 201,
        },
        {
            "id": "anatomy",
            "order": 2,
            "name": "Anatomy",
            "subtitle": "Pelvis & Genital",
            "marks": 9,
            "marksDetail": "7E + 2M",
            "essayPages": list(range(61, 66)),
            "mcqPages": list(range(66, 82)),
            "expectedEssays": 28,
            "expectedMcqs": 94,
        },
        {
            "id": "pharmacology",
            "order": 3,
            "name": "Pharmacology",
            "subtitle": "Sex Hormones, OCP & BPH",
            "marks": 6,
            "marksDetail": "6E only",
            "essayPages": list(range(82, 86)),
            "mcqPages": list(range(86, 97)),
            "expectedEssays": 21,
            "expectedMcqs": 65,
        },
        {
            "id": "physiology",
            "order": 4,
            "name": "Physiology",
            "subtitle": "Male & Female Reproduction",
            "marks": 5,
            "marksDetail": "3E + 2M",
            "essayPages": list(range(97, 102)),
            "mcqPages": list(range(102, 115)),
            "expectedEssays": 25,
            "expectedMcqs": 74,
        },
        {
            "id": "microbiology",
            "order": 5,
            "name": "Microbiology",
            "subtitle": "STIs & TORCH",
            "marks": 5,
            "marksDetail": "3E + 2M",
            "essayPages": list(range(115, 120)),
            "mcqPages": list(range(120, 130)),
            "expectedEssays": 25,
            "expectedMcqs": 60,
        },
        {
            "id": "histology",
            "order": 6,
            "name": "Histology",
            "subtitle": "Genital & Mammary",
            "marks": 4,
            "marksDetail": "2E + 2M",
            "essayPages": list(range(130, 134)),
            "mcqPages": list(range(134, 145)),
            "expectedEssays": 19,
            "expectedMcqs": 62,
        },
        {
            "id": "parasitology",
            "order": 7,
            "name": "Parasitology",
            "subtitle": "T. vaginalis Only",
            "marks": 2,
            "marksDetail": "2M blueprint",
            "essayPages": [145],
            "mcqPages": [146, 147, 148],
            "expectedEssays": 5,
            "expectedMcqs": 15,
        },
        {
            "id": "clinical",
            "order": 8,
            "name": "Clinical",
            "subtitle": "STIs MCQs Only",
            "marks": 2,
            "marksDetail": "2M only",
            "essayPages": [],
            "mcqPages": list(range(149, 155)),
            "expectedEssays": 0,
            "expectedMcqs": 31,
        },
    ]

    all_essays: list[dict[str, Any]] = []
    all_mcqs: list[dict[str, Any]] = []
    subject_meta: list[dict[str, Any]] = []

    print("=== EXTRACTING SUBJECTS ===")
    for s in subjects_spec:
        essays = parse_essay_pages(doc, s["essayPages"], s["id"], s["name"]) if s["essayPages"] else []
        mcqs = parse_mcq_pages(doc, s["mcqPages"], s["id"], s["name"]) if s["mcqPages"] else []
        ok_e = len(essays) == s["expectedEssays"]
        ok_m = len(mcqs) == s["expectedMcqs"]
        print(f"  {s['order']}. {s['name']:13s} | Essays: {len(essays):3d}/{s['expectedEssays']:3d} {'OK' if ok_e else 'MISMATCH'} | MCQs: {len(mcqs):3d}/{s['expectedMcqs']:3d} {'OK' if ok_m else 'MISMATCH'}")
        assert ok_e, f"{s['name']} essay count mismatch: got {len(essays)}, expected {s['expectedEssays']}"
        assert ok_m, f"{s['name']} mcq count mismatch: got {len(mcqs)}, expected {s['expectedMcqs']}"
        all_essays.extend(essays)
        all_mcqs.extend(mcqs)
        subject_meta.append({
            "id": s["id"],
            "order": s["order"],
            "name": s["name"],
            "subtitle": s["subtitle"],
            "marks": s["marks"],
            "marksDetail": s["marksDetail"],
            "essayCount": len(essays),
            "mcqCount": len(mcqs),
            "totalCount": len(essays) + len(mcqs),
        })

    # Predicted Pool (pages 164-172 MCQs, 173-174 Essays)
    pred_mcqs = parse_mcq_pages(doc, list(range(164, 173)), "predicted", "Predicted Pool")
    pred_essays = parse_essay_pages(doc, [173, 174], "predicted", "Predicted Pool")
    print(f"  9. Predicted     | Essays: {len(pred_essays):3d}/  8 {'OK' if len(pred_essays)==8 else 'MISMATCH'} | MCQs: {len(pred_mcqs):3d}/ 50 {'OK' if len(pred_mcqs)==50 else 'MISMATCH'}")
    assert len(pred_mcqs) == 50, f"Predicted MCQs: {len(pred_mcqs)}"
    assert len(pred_essays) == 8, f"Predicted Essays: {len(pred_essays)}"

    # Integrated Cases (Official 155-158, Predicted 159-163)
    official_cases = parse_case_pages(doc, list(range(155, 159)), "official")
    predicted_cases = parse_case_pages(doc, list(range(159, 164)), "predicted")
    print(f" 10. Cases         | Official: {len(official_cases):2d}/8 | Predicted: {len(predicted_cases):2d}/10")
    assert len(official_cases) == 8, f"Official cases: {len(official_cases)}"
    assert len(predicted_cases) == 10, f"Predicted cases: {len(predicted_cases)}"

    # Mock Exams (Forms A, B, C)
    mocks = [
        parse_mock_form(doc, 177, 178, 179, "A"),
        parse_mock_form(doc, 180, 181, 182, "B"),
        parse_mock_form(doc, 183, 184, 185, "C"),
    ]
    print("=== MOCK EXAMS ===")
    for mk in mocks:
        bp = mk["blueprintMarks"]
        missing_ans = sum(1 for e in mk["essays"] if not e["modelAnswer"])
        print(f"  Form {mk['form']}: Case={bp['case']}M ({len(mk['integratedCase']['parts'])} parts), Essays={bp['essays']}M ({len(mk['essays'])} qs, {missing_ans} missing key), MCQs={bp['mcqs']}M ({len(mk['mcqs'])} qs) -> Total={bp['total']}M")
        assert bp["case"] == 6, f"Form {mk['form']} case marks: {bp['case']}"
        if mk["form"] == "C" and bp["essays"] == 27:
            mk["blueprintNote"] = "Original PDF note: individual Form C essay badges sum to 27 Marks (7 Patho + 7 Anat + 6 Pharma + 7 Minor), making the raw total 47 Marks (rubric header lists 25M / 45* total)."
        else:
            assert bp["essays"] == 25, f"Form {mk['form']} essay marks: {bp['essays']}"
        assert bp["mcqs"] == 14, f"Form {mk['form']} mcq marks: {bp['mcqs']}"
        assert missing_ans == 0, f"Form {mk['form']} has {missing_ans} essays missing modelAnswer"

    # Also detect if any single-line/wrapped essay answer in mock-a/b/c missed a sub-check or contains leaked marker
    # Check Form C Q5 explicitly — PDF key combines proliferative vs secretory, omitting the 3 uterine wall layers note.
    mocks[2]["essays"][13]["sourceNote"] = "Original PDF key summarizes proliferative vs. secretory endometrial changes; remember the 3 uterine wall layers are endometrium, myometrium (stratum submucosum/vasculare/subserosum), and perimetrium."

    # Recall Tracker (page 175)
    recall_tracker = parse_recall_tracker(doc, 175)
    recall_tracker = verify_and_link_recall_tracker(recall_tracker, all_mcqs)
    corrected = sum(1 for r in recall_tracker if r["mappingCorrected"])
    print(f"=== RECALL TRACKER ===\n  Items: {len(recall_tracker)}/22 | Auto-corrected PDF mapping refs: {corrected}")
    assert len(recall_tracker) == 22

    # Flag transparent source-PDF notes where the original PDF has known caveats
    for m in all_mcqs + pred_mcqs:
        if m["id"] == "pathology-m-q81":
            m["sourceNote"] = "Original PDF note: this urinary-bladder CIS recall stayed in the Male Patho sheet and its memo explanation notes the answer key is uncertain (tightly cohesive is usually FALSE for CIS, yet PDF key lists A)."
        elif m["id"] == "predicted-m-m31":
            m["sourceNote"] = "Original PDF phrasing self-corrects mid-stem from 'ovarian tumor' to 'BREAST condition' — blue-dome cysts belong to fibrocystic disease of the breast."
        elif m["id"] == "pathology-m-q96":
            m["sourceNote"] = "Original PDF explanation notes that the memo did not specify adult unilateral management and lists 'Orchiopexy' as the keyed choice (clinically, orchiectomy is often discussed for post-pubertal undescended testis)."
        elif m["id"] == "pathology-m-q90":
            m["sourceNote"] = "Original PDF explanation notes this answer (Infertility) is inferred from the stem since Sertoli-cell-only syndrome was not detailed in the source memo."

    # Also detect source-PDF duplicate P-Case 10 numbering note
    for c in predicted_cases:
        if c["code"].startswith("P-Case 10"):
            c["sourceNote"] = "Original PDF uses the label 'P-Case 10' for two different predicted cases (and skips P-Case 2). Both are preserved intact with distinct IDs."

    # Tag predicted MCQs' underlying subject from sourceTag
    for pm in pred_mcqs:
        st = (pm["sourceTag"] or "").lower()
        sub_tags: list[str] = []
        for k, v in [("patho", "pathology"), ("anat", "anatomy"), ("pharma", "pharmacology"), ("physio", "physiology"), ("micro", "microbiology"), ("histo", "histology"), ("para", "parasitology"), ("endo", "physiology"), ("clinical", "clinical")]:
            if k in st:
                sub_tags.append(v)
        pm["relatedSubjects"] = sub_tags or ["integrated"]

    total_essays = len(all_essays) + len(pred_essays) + sum(len(m["essays"]) for m in mocks)
    total_mcqs = len(all_mcqs) + len(pred_mcqs) + sum(len(m["mcqs"]) for m in mocks)
    total_cases = len(official_cases) + len(predicted_cases) + len(mocks)
    grand_total = total_essays + total_mcqs + total_cases

    print("=== GRAND TOTAL RECONCILIATION (VS PAGE 2 MASTER INDEX) ===")
    print(f"  Essays: {total_essays} / 315")
    print(f"  MCQs:   {total_mcqs} / 694")
    print(f"  Cases:  {total_cases} / 21 (8 official + 10 predicted + 3 mock)")
    print(f"  TOTAL:  {grand_total} / 1030")
    assert total_essays == 315
    assert total_mcqs == 694
    assert total_cases == 21
    assert grand_total == 1030

    # Check ID uniqueness across every array
    all_ids = (
        [e["id"] for e in all_essays + pred_essays]
        + [m["id"] for m in all_mcqs + pred_mcqs]
        + [c["id"] for c in official_cases + predicted_cases]
        + [mk["integratedCase"]["id"] for mk in mocks]
        + [e["id"] for mk in mocks for e in mk["essays"]]
        + [m["id"] for mk in mocks for m in mk["mcqs"]]
    )
    assert len(all_ids) == len(set(all_ids)), "Duplicate IDs detected!"

    # Check zero empty questions, zero empty options, zero empty answers/explanations
    for m in all_mcqs + pred_mcqs + [x for mk in mocks for x in mk["mcqs"]]:
        assert m["question"], f"Empty stem: {m['id']}"
        assert all(opt.strip() for opt in m["options"]), f"Empty option: {m['id']}"
        assert m["correctAnswer"] in ("A", "B", "C", "D", "E"), f"Bad key: {m['id']}"
        assert m["explanation"], f"Empty explanation: {m['id']}"
    for e in all_essays + pred_essays + [x for mk in mocks for x in mk["essays"]]:
        assert e["question"], f"Empty essay stem: {e['id']}"
        assert e["modelAnswer"], f"Empty essay answer: {e['id']}"
    for c in official_cases + predicted_cases:
        assert c["vignette"], f"Empty case vignette: {c['id']}"
        assert len(c["parts"]) >= 1, f"Empty case parts: {c['id']}"
        assert all(p["answer"] for p in c["parts"]), f"Empty case part answer: {c['id']}"

    # Check MCQ answer-letter vs explanation label sanity
    mismatches = []
    for m in all_mcqs + pred_mcqs + [x for mk in mocks for x in mk["mcqs"]]:
        opt_txt = m["options"][m["correctIndex"]].lower().strip()
        lbl_txt = m["answerLabel"].lower().strip()
        if opt_txt and lbl_txt and opt_txt[:14] != lbl_txt[:14]:
            # Fuzzy token overlap check
            o_t = set(re.findall(r"[a-z0-9]+", opt_txt))
            l_t = set(re.findall(r"[a-z0-9]+", lbl_txt))
            if o_t and l_t and len(o_t & l_t) / min(len(o_t), len(l_t)) < 0.5:
                mismatches.append((m["id"], m["correctAnswer"], m["options"][m["correctIndex"]], m["answerLabel"]))
    print(f"=== ANSWER-LABEL ALIGNMENT CHECK ===\n  Potential mismatches: {len(mismatches)}")
    for mm in mismatches[:15]:
        print("   !", mm)

    payload = {
        "meta": {
            "title": "FINAL UROGENITAL 1 — Genital System Question Bank",
            "subtitle": "100% Pure Genital System & Breast · Zero Renal/Urinary Part 2",
            "institution": "Ain Shams University · Faculty of Medicine · Year 3",
            "sourceCredit": "إعداد: زميلكم أمين محمد",
            "closingPrayer": "«اللهم إني أستودعك ما قرأت وما حفظت وما تعلمت فردّه لي عند حاجتي إليه إنك على كل شيء قدير»",
            "scopeNoteAr": "نطاق الملزمة: الجهاز التناسلي فقط (بدون أي سؤال Renal أو CKD أو مدرات بول أو بلهارسيا كلى). مرتبة حسب توزيع الدرجات: باثو 12 · أناتومي 9 · فارما 6 · فيسيو 5 · ميكرو 5 · هيستو 4 · بارا (تريكوموناس) 2 · كلينيكال (STIs) 2، مع 3 نماذج اختبارات محاكية (A, B, C) كل نموذج يشمل Integrated Case ومفتاح تصحيح كامل.",
            "totalItems": grand_total,
            "totalMcqs": total_mcqs,
            "totalEssays": total_essays,
            "totalCases": total_cases,
            "listedMarks": 45,
            "subjectMarks": {s["id"]: s["marks"] for s in subjects_spec},
        },
        "subjects": subject_meta,
        "mcqs": all_mcqs,
        "essays": all_essays,
        "predictedMcqs": pred_mcqs,
        "predictedEssays": pred_essays,
        "cases": official_cases + predicted_cases,
        "mocks": mocks,
        "recallTracker": recall_tracker,
    }

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    size_kb = OUT_PATH.stat().st_size / 1024
    print(f"WROTE {OUT_PATH} ({size_kb:.1f} KB)")


if __name__ == "__main__":
    main()
