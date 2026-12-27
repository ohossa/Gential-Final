#!/usr/bin/env python3
"""
Export ALL 1,030 pure Genital System & Breast items from src/data/question-bank.json into:
  1. exports/MUG-3_batch_2026-12-24_final-urogenital-1-all_1030.json
     Exact asu.codes (ASU-Medical-Portal) v2 incoming batch JSON format (no duplicates removed).
  2. exports/FINAL_UROGENITAL_1_ALL_1030_QUESTIONS.md
     Complete human-readable Markdown list of all 1,030 questions + 22-item 2019 Recall Tracker.
  3. exports/README.md
     Summary counts, schema mapping notes, and copy-paste asu.codes import commands.
"""
from __future__ import annotations

import json
import re
from collections import Counter
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
BANK_PATH = ROOT / "src" / "data" / "question-bank.json"
OUT_DIR = ROOT / "exports"
BATCH_NAME = "MUG-3_batch_2026-12-24_final-urogenital-1-all_1030.json"
BATCH_PATH = OUT_DIR / BATCH_NAME
MD_PATH = OUT_DIR / "FINAL_UROGENITAL_1_ALL_1030_QUESTIONS.md"
README_PATH = OUT_DIR / "README.md"

MUG3_PATH = Path("/Users/omarhossa/Documents/Medcine ASU/ASU-Medical-Portal/src/imports/year-3/semester-1/MUG-3.json")

# Canonical MUG-3 chapter mapping & display names matching ASU-Medical-Portal/data-format-v2/scripts/import-batch.ts
SUBJECT_MAP: dict[str, dict[str, Any]] = {
    "anatomy": {"id": "anatomy", "display": "Anatomy", "chapterId": 1, "chapterTitle": "Anatomy & Embryology"},
    "histology": {"id": "histology", "display": "Histology", "chapterId": 2, "chapterTitle": "Histology"},
    "physiology": {"id": "physiology", "display": "Physiology", "chapterId": 3, "chapterTitle": "Physiology"},
    "pathology": {"id": "pathology", "display": "Pathology", "chapterId": 5, "chapterTitle": "Pathology"},
    "pharmacology": {"id": "pharma", "display": "Pharmacology", "chapterId": 6, "chapterTitle": "Pharmacology"},
    "pharma": {"id": "pharma", "display": "Pharmacology", "chapterId": 6, "chapterTitle": "Pharmacology"},
    "microbiology": {"id": "microbiology", "display": "Microbiology", "chapterId": 7, "chapterTitle": "Microbiology"},
    "parasitology": {"id": "parasitology", "display": "Parasitology", "chapterId": 8, "chapterTitle": "Parasitology"},
    "clinical": {"id": "clinical", "display": "Clinical", "chapterId": 209, "chapterTitle": "CA-2 — Clinical"},
}

PREDICTED_ESSAY_SUBJECT: dict[str, str] = {
    "P1": "anatomy",
    "P2": "histology",
    "P3": "pharmacology",
    "P4": "physiology",
    "P5": "pathology",
    "P6": "pathology",
    "P7": "histology",
    "P8": "pathology",
}

LETTERS = ["A", "B", "C", "D", "E"]

# Keyword -> default 1-based lecture index inside MUG-3.json (Genital System lectures only)
LECTURE_KEYWORDS: dict[str, list[tuple[int, list[str]]]] = {
    "anatomy": [
        (15, ["anomal", "hypospadias", "epispadias", "cryptorchid", "bicornuate", "septate", "mullerian duct", "imperforate hymen", "agenesis"]),
        (14, ["develop", "embryo", "wolffian", "mesonephric", "paramesonephric", "gubernaculum", "descent of testis", "sinus tubercle", "urogenital sinus", "genital tubercle"]),
        (13, ["uterus", "uterine", "ovary", "ovarian", "fallopian", "cervix", "vagina", "broad ligament", "round ligament", "utero-sacral", "uterosacral", "pouch of douglas", "rectouterine", "mesosalpinx"]),
        (12, ["vulva", "clitoris", "labia", "bartholin", "vestibule", "hymen", "female external", "mons pubis"]),
        (11, ["prostate", "seminal vesicle", "vas deferens", "ductus deferens", "ejaculatory duct", "epididymis", "spermatic cord", "testis", "testicular", "scrotum", "scrotal", "pampiniform", "cremaster", "tunica vaginalis", "dartos", "gubernaculum"]),
        (10, ["penis", "penile", "glans", "corpora", "corpus cavernosum", "corpus spongiosum", "buck", "colles", "prepuce", "male external"]),
        (9, ["perineum", "perineal", "ischiorectal", "ischioanal", "pudendal", "alcock", "urogenital triangle", "bulbospongiosus", "ischiocavernosus", "deep pouch", "superficial pouch"]),
        (8, ["pelvic diaphragm", "levator ani", "coccygeus", "peritoneum", "pelvic cavity", "pelvic floor", "rectovesical"]),
        (7, ["internal iliac", "pudendal artery", "hypogastric", "pelvic plexus", "nerve supply", "lymphatic", "iliac node", "obturator nerve", "blood vessel", "artery", "vein"]),
        (6, ["bony pelvis", "sacrum", "ilium", "ischium", "pubis", "pelvic inlet", "pelvic outlet", "conjugate", "gynecoid", "android", "pelvimetry"]),
    ],
    "histology": [
        (11, ["placenta", "umbilical cord", "chorionic vill", "syncytiotrophoblast", "cytotrophoblast", "decidua", "wharton", "placental barrier"]),
        (10, ["cervix", "cervical", "vagina", "vaginal", "mammary", "breast", "lactating", "resting mammary", "nipple", "areola", "transformation zone", "nabothian"]),
        (9, ["fallopian", "oviduct", "uterus", "uterine", "endometri", "myometri", "perimetri", "spiral arter", "peg cell", "proliferative", "secretory"]),
        (8, ["ovary", "ovarian", "follicle", "granulosa", "theca", "corpus luteum", "corpus albicans", "graafian", "zona pellucida", "cumulus oophorus", "oocyte", "atresia", "primordial"]),
        (7, ["epididymis", "vas deferens", "ductus deferens", "seminal vesicle", "prostate", "prostatic", "bulbourethral", "cowper", "corpora amylacea", "stereocilia", "rete testis", "efferent duct", "accessory"]),
        (6, ["testis", "testicular", "seminiferous", "sertoli", "leydig", "spermatogen", "spermiogen", "spermatocyte", "spermatid", "blood-testis", "interstitial cell"]),
    ],
    "physiology": [
        (17, ["puberty", "menopause", "climacteric", "adrenarche", "thelarche", "menarche", "hot flash", "hot flush"]),
        (16, ["parturition", "labor", "labour", "oxytocin", "lactation", "milk ejection", "let-down", "prolactin", "colostrum", "suckling"]),
        (15, ["fertiliz", "implant", "pregnancy", "hcg", "placenta", "hpl", "human placental", "capacitation", "acrosome", "polyspermy", "corpus luteum of pregnancy"]),
        (14, ["lh surge", "gnrh", "feedback", "fsh", "estrogen", "progesterone", "inhibin", "contracept", "ocp", "aromatase", "two-cell", "theca"]),
        (13, ["menstrua", "endometri", "uterine cycle", "proliferative", "secretory", "spinnbarkeit", "basal body temp", "shedding", "menses"]),
        (12, ["ovarian cycle", "oogenesis", "ovulation", "follicular", "luteal", "meiosis", "graafian", "corpus luteum", "polar body"]),
        (11, ["erection", "ejaculation", "emission", "semen", "nitric oxide", "no ", "sperm", "motility", "liquefaction", "parasympathetic", "sympathetic", "pudendal"]),
        (10, ["testosterone", "dht", "dihydrotestosterone", "spermatogen", "sertoli", "leydig", "androgen", "abp", "cryptorchid", "varicocele", "temperature", "male reproduct"]),
    ],
    "pathology": [
        (15, ["vulva", "vagina", "lichen sclerosus", "paget", "vin", "condyloma", "rhabdomyosarcoma", "botryoides", "clear cell adenocarcinoma", "gartner", "bartholin"]),
        (14, ["breast", "mammary", "fibroadenoma", "phyllodes", "fibrocystic", "blue-dome", "intraductal papilloma", "ductal carcinoma", "lobular carcinoma", "dcis", "lcis", "inflammatory carcinoma", "peau d'orange", "her2", "brca", "comedo", "fat necrosis", "mastitis", "gynecomastia", "nipple", "paget disease of the breast", "paget's disease of the breast"]),
        (13, ["ovary", "ovarian", "fallopian", "salping", "serous", "mucinous", "teratoma", "dermoid", "granulosa", "call-exner", "sertoli-leydig", "brenner", "krukenberg", "meigs", "dysgerminoma", "yolk sac", "endometrioma", "chocolate cyst", "psammoma", "coffee-bean", "thecoma", "fibroma", "ectopic"]),
        (12, ["mole", "hydatidiform", "choriocarcinoma", "trophoblast", "placental site", "gestational", "snowstorm", "grape-like", "hcg"]),
        (11, ["endometri", "adenomyosis", "leiomyoma", "fibroid", "leiomyosarcoma", "asherman", "polyp", "hyperplasia", "atypia", "tamoxifen"]),
        (10, ["cervix", "cervical", "cin", "koilocyte", "hpv", "pap smear", "squamous cell carcinoma of the cervix", "nabothian", "ectropion", "transformation zone"]),
        (9, ["penis", "penile", "urethra", "balanitis", "phimosis", "peyronie", "hypospadias", "bowen", "queurat", "erythroplasia", "verrucous"]),
        (8, ["prostate", "prostatic", "bph", "psa", "gleason", "pin", "hyperplasia of prostate", "adenocarcinoma of prostate", "nodular hyperplasia"]),
        (7, ["testis", "testicular", "seminoma", "epididym", "orchitis", "torsion", "varicocele", "hydrocele", "hematocele", "cryptorchid", "schiller-duval", "embryonal carcinoma", "reinke", "leydig", "sertoli", "spermatocele", "scrot"]),
    ],
    "pharma": [
        (6, ["ocp", "oral contracept", "estrogen", "progestin", "progesterone", "tamoxifen", "raloxifene", "clomiphene", "letrozole", "anastrozole", "mifepristone", "danazol", "gnrh", "leuprolide", "oxytocin", "ergometrine", "methylergonovine", "misoprostol", "bromocriptine", "cabergoline", "hrt", "levonorgestrel", "rifampicin", "aromatase", "serm"]),
        (5, ["syphilis", "penicillin", "gonorrhea", "ceftriaxone", "chlamydia", "azithromycin", "doxycycline", "metronidazole", "trichomon", "herpes", "acyclovir", "valacyclovir", "candida", "fluconazole", "clotrimazole", "sti", "std", "chancroid", "lgv"]),
        (4, ["bph", "prostate", "tamsulosin", "prazosin", "terazosin", "doxazosin", "finasteride", "dutasteride", "sildenafil", "tadalafil", "vardenafil", "pde5", "erectile", "alprostadil", "flutamide", "bicalutamide", "cyproterone", "androgen", "testosterone", "spironolactone"]),
    ],
    "microbiology": [
        (3, ["torch", "congenital", "perinatal", "rubella", "cmv", "cytomegalovirus", "toxoplasm", "group b", "agalactiae", "gbs", "vertical", "transplacental", "neonate", "neonatal", "ophthalmia neonatorum", "intrapartum"]),
        (2, ["gonorr", "neisseria", "chlamydia", "syphilis", "treponema", "herpes", "hsv", "hpv", "papilloma", "hiv", "gardnerella", "bv", "bacterial vaginosis", "candida", "ducreyi", "chancroid", "donovania", "klebsiella granulomatis", "molluscum", "ureaplasma", "mycoplasma", "sti", "std", "chancre", "clue cell"]),
    ],
    "parasitology": [
        (2, ["trichomonas", "vaginalis", "strawberry cervix", "trophozoite", "flagellat", "metronidazole", "preterm", "wet mount", "frothy", "falling-leaf"]),
    ],
    "clinical": [
        (1, ["ckd", "chronic kidney", "renal"]),
    ],
}

DEFAULT_LECTURE: dict[str, int] = {
    "anatomy": 13,       # Female Internal Genital Organs
    "histology": 8,      # Histology of Ovary & Folliculogenesis
    "physiology": 14,    # Hormonal Control of Female Reproduction
    "pathology": 13,     # Diseases of Fallopian Tubes and Ovaries
    "pharma": 6,         # Female Hormonal Therapy & Contraception
    "microbiology": 2,   # Infections of the Genital System & STDs
    "parasitology": 2,   # Parasites Affecting the Genital System (Trichomonas vaginalis)
    "clinical": 1,
}


def strip_bold(s: str) -> str:
    return re.sub(r"\*\*([^*]+)\*\*", r"\1", s).strip()


def infer_subject_from_tag(tag: str, text: str) -> str:
    low = (tag or "").lower()
    if "anat" in low:
        return "anatomy"
    if "histo" in low:
        return "histology"
    if "pharma" in low:
        return "pharmacology"
    if "physio" in low or "endo" in low:
        return "physiology"
    if "micro" in low:
        return "microbiology"
    if "para" in low:
        return "parasitology"
    if "patho" in low:
        return "pathology"
    if "clin" in low:
        return "clinical"
    # Fallback keyword scan
    t = text.lower()
    for subj, kw_groups in [
        ("parasitology", ["trichomonas", "strawberry cervix"]),
        ("pharmacology", ["tamsulosin", "finasteride", "sildenafil", "clomiphene", "tamoxifen", "ocp", "rifampicin", "ceftriaxone", "metronidazole"]),
        ("microbiology", ["treponema", "gonorr", "chlamydia", "rubella", "agalactiae", "torch", "clue cell"]),
        ("histology", ["microscop", "epithelium", "stereocilia", "corpora amylacea", "placental barrier", "lactating mammary"]),
        ("anatomy", ["ligament", "nerve", "artery", "vein", "foramen", "fossa", "spermatic cord", "pouch"]),
        ("physiology", ["hormone", "lh surge", "oxytocin", "prolactin", "erection", "ejaculation", "feedback"]),
    ]:
        if any(k in t for k in kw_groups):
            return subj
    return "pathology"


def infer_lecture(subject_id: str, text: str) -> int:
    low = text.lower()
    for lec_num, keywords in LECTURE_KEYWORDS.get(subject_id, []):
        if any(kw in low for kw in keywords):
            return lec_num
    return DEFAULT_LECTURE[subject_id]


def load_lecture_names() -> dict[str, list[str]]:
    mug = json.loads(MUG3_PATH.read_text(encoding="utf-8"))
    out: dict[str, list[str]] = {}
    for ch in mug["chapters"]:
        if ch["id"] in (1, 2, 3, 5, 6, 7, 8, 209):
            for s in ch["subjects"]:
                out[s["id"]] = s.get("lectureNames", [])
    return out


def make_topic(subject_id: str, lecture_num: int, lecture_names: dict[str, list[str]], fallback: str) -> str:
    if subject_id == "clinical":
        # Avoid matching Renal lectureNames inside CH 209; keep pure Genital STI label
        return "Genital System STIs & Clinical Practice"
    names = lecture_names.get(subject_id, [])
    if 1 <= lecture_num <= len(names):
        return names[lecture_num - 1]
    return fallback


def clean_note_expl(base: str, source_note: str | None = None) -> str:
    s = strip_bold(base or "").strip()
    if source_note:
        note = strip_bold(source_note).strip()
        s = f"{s} ({note})" if s else note
    return s


def resolve_clinical_route(code: str) -> tuple[str, int] | None:
    # Lazy map mirroring integrate_genital_final_into_mug3.py (prevents ANY STI item from entering ch 209 Renal!)
    routes = {
        "Q1": ("microbiology", 2), "Q2": ("microbiology", 2), "Q3": ("microbiology", 2), "Q4": ("microbiology", 2),
        "Q5": ("pharma", 5), "Q6": ("microbiology", 2), "Q7": ("pharma", 5), "Q8": ("microbiology", 2),
        "Q9": ("microbiology", 2), "Q10": ("pharma", 5), "Q11": ("microbiology", 2), "Q12": ("microbiology", 2),
        "Q13": ("parasitology", 2), "Q14": ("parasitology", 2), "Q15": ("parasitology", 2), "Q16": ("pharma", 5),
        "Q17": ("microbiology", 2), "Q18": ("microbiology", 2), "Q19": ("microbiology", 2), "Q20": ("microbiology", 2),
        "Q21": ("pharma", 5), "Q22": ("microbiology", 2), "Q23": ("microbiology", 2), "Q24": ("microbiology", 2),
        "Q25": ("microbiology", 2), "Q26": ("microbiology", 2), "Q27": ("pharma", 5), "Q28": ("pharma", 5),
        "Q29": ("microbiology", 3), "Q30": ("microbiology", 2), "Q31": ("microbiology", 2),
        "A-M13": ("microbiology", 2), "A-M14": ("microbiology", 2),
        "B-M13": ("parasitology", 2), "B-M14": ("pharma", 5),
        "C-M13": ("microbiology", 3), "C-M14": ("pharma", 5),
    }
    return routes.get(code)


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    bank = json.loads(BANK_PATH.read_text(encoding="utf-8"))
    lecture_names = load_lecture_names()

    questions: list[dict[str, Any]] = []
    md_sections: list[str] = []

    # Helper to emit a standardized asu.codes incoming batch question
    def emit_mcq(item: dict[str, Any], section_label: str, raw_subj: str, code: str, source_page: int | None = None) -> None:
        meta = SUBJECT_MAP[raw_subj]
        stem = strip_bold(item["question"])
        options = [strip_bold(o) for o in item["options"]]
        lec = infer_lecture(meta["id"], f"{item.get('topic', '')} {stem} {' '.join(options)} {item.get('explanation', '')}")
        if raw_subj == "clinical":
            routed = resolve_clinical_route(code)
            if routed:
                meta = SUBJECT_MAP[routed[0]]
                lec = routed[1]
        expl = clean_note_expl(item.get("explanation") or f"Correct answer: {LETTERS[item['correctIndex']]} — {options[item['correctIndex']]}.", item.get("sourceNote"))
        questions.append({
            "chapterId": meta["chapterId"],
            "chapterTitle": meta["chapterTitle"],
            "subject": meta["display"],
            "topic": make_topic(meta["id"], lec, lecture_names, item.get("topic") or meta["display"]),
            "lecture": lec,
            "type": "mcq",
            "text": stem,
            "options": options,
            "correctIndex": int(item["correctIndex"]),
            "explanation": expl,
            "sourceRef": f"FINAL_UROGENITAL_1.pdf | {section_label} | {code}" + (f" | p.{source_page}" if source_page else ""),
            "originalTopic": item.get("topic") or "",
            "sourceStars": item.get("stars", 0),
        })

    def emit_essay(item: dict[str, Any], section_label: str, raw_subj: str, code: str, source_page: int | None = None) -> None:
        meta = SUBJECT_MAP[raw_subj]
        stem = strip_bold(item["question"])
        model = strip_bold(item["modelAnswer"])
        lec = infer_lecture(meta["id"], f"{item.get('topic', '')} {stem} {model}")
        marks_val = item.get("marks")
        marks_clean = int(marks_val) if isinstance(marks_val, (int, float)) and float(marks_val).is_integer() else marks_val
        expl_base = (
            f"Exam rubric ({marks_clean} {'mark' if marks_clean == 1 else 'marks'}) — compare your response against the reference answer above."
            if marks_clean is not None
            else "Exam rubric — compare your response against the reference answer above."
        )
        expl = clean_note_expl(expl_base, item.get("sourceNote"))
        entry: dict[str, Any] = {
            "chapterId": meta["chapterId"],
            "chapterTitle": meta["chapterTitle"],
            "subject": meta["display"],
            "topic": make_topic(meta["id"], lec, lecture_names, item.get("topic") or meta["display"]),
            "lecture": lec,
            "type": "essay",
            "text": stem,
            "modelAnswer": model,
            "explanation": expl,
            "sourceRef": f"FINAL_UROGENITAL_1.pdf | {section_label} | {code}" + (f" | p.{source_page}" if source_page else ""),
            "originalTopic": item.get("topic") or "",
            "sourceStars": item.get("stars", 0),
        }
        if item.get("marks") is not None:
            entry["marks"] = item["marks"]
        questions.append(entry)

    def emit_case(title: str, vignette: str, parts: list[dict[str, Any]], raw_subj: str, section_label: str, code: str, source_page: int | None = None, source_note: str | None = None) -> None:
        meta = SUBJECT_MAP[raw_subj]
        full_stem = f"{strip_bold(title)}\n\n{strip_bold(vignette)}".strip()
        lec = infer_lecture(meta["id"], full_stem + " " + " ".join(p.get("prompt", "") for p in parts))
        sub_qs = []
        for idx, p in enumerate(parts, start=1):
            p_ans = strip_bold(p.get("answer") or p.get("modelAnswer") or "")
            p_prompt = strip_bold(p.get("prompt") or f"Part {p.get('label', idx)}")
            p_marks = p.get("marks")
            pm_clean = int(p_marks) if isinstance(p_marks, (int, float)) and float(p_marks).is_integer() else p_marks
            sq_expl = (
                f"Part {p.get('label', idx)} rubric ({pm_clean} {'mark' if pm_clean == 1 else 'marks'}) — compare your response against the reference answer above."
                if pm_clean is not None
                else f"Part {p.get('label', idx)} rubric — compare your response against the reference answer above."
            )
            sub_qs.append({
                "type": "essay",
                "text": f"Part {p.get('label', idx)}. {p_prompt}",
                "modelAnswer": p_ans,
                "explanation": sq_expl,
            })
        case_expl = clean_note_expl(f"Integrated case ({section_label}, {code}) with {len(sub_qs)} structured sub-questions.", source_note)
        questions.append({
            "chapterId": meta["chapterId"],
            "chapterTitle": meta["chapterTitle"],
            "subject": meta["display"],
            "topic": make_topic(meta["id"], lec, lecture_names, meta["display"]),
            "lecture": lec,
            "type": "case",
            "text": full_stem,
            "explanation": case_expl,
            "subQuestions": sub_qs,
            "sourceRef": f"FINAL_UROGENITAL_1.pdf | {section_label} | {code}" + (f" | p.{source_page}" if source_page else ""),
        })

    # ── 1. Subject MCQs (602) & Subject Essays (265) ────────────────────────
    for subj_meta in bank["subjects"]:
        sid = subj_meta["id"]
        sname = subj_meta["name"]
        s_essays = [e for e in bank["essays"] if e["subject"] == sid]
        s_mcqs = [m for m in bank["mcqs"] if m["subject"] == sid]

        md_sections.append(f"## {sname} ({subj_meta['marks']}M — {len(s_essays)} Essays + {len(s_mcqs)} MCQs)\n")
        if s_essays:
            md_sections.append(f"### {sname} — Essays ({len(s_essays)})\n")
            for e in s_essays:
                emit_essay(e, f"{sname} Essays", sid, e["code"], e.get("sourcePage"))
                stars = "★" * e.get("stars", 0)
                marks = f" ({e['marks']}M)" if e.get("marks") is not None else ""
                md_sections.append(f"**[{e['code']}]{marks} {stars}** — _{e.get('topic', '')}_ (PDF p.{e.get('sourcePage')})\n")
                md_sections.append(f"- **Q:** {strip_bold(e['question'])}\n")
                md_sections.append(f"- **Model Answer:** {strip_bold(e['modelAnswer']).replace(chr(10), ' | ')}\n")
                if e.get("sourceNote"):
                    md_sections.append(f"- _Note:_ {e['sourceNote']}\n")
                md_sections.append("")
        if s_mcqs:
            md_sections.append(f"### {sname} — MCQs ({len(s_mcqs)})\n")
            for m in s_mcqs:
                emit_mcq(m, f"{sname} MCQs", sid, m["code"], m.get("sourcePage"))
                stars = "★" * m.get("stars", 0)
                md_sections.append(f"**[{m['code']}] {stars}** — _{m.get('topic', '')}_ (PDF p.{m.get('sourcePage')})\n")
                md_sections.append(f"- **Q:** {strip_bold(m['question'])}\n")
                for i, opt in enumerate(m["options"]):
                    mark = " ✅" if i == m["correctIndex"] else ""
                    md_sections.append(f"  - {LETTERS[i]}. {strip_bold(opt)}{mark}\n")
                md_sections.append(f"- **Answer:** {m['correctAnswer']} ({strip_bold(m['answerLabel'])}) — {strip_bold(m['explanation'])}\n")
                if m.get("sourceNote"):
                    md_sections.append(f"- _Note:_ {m['sourceNote']}\n")
                md_sections.append("")

    # ── 2. Predicted Pool (8 Essays + 50 MCQs) ─────────────────────────────
    md_sections.append(f"## Predicted Training Pool ({len(bank['predictedEssays'])} Essays + {len(bank['predictedMcqs'])} MCQs)\n")
    md_sections.append(f"### Predicted Essays ({len(bank['predictedEssays'])})\n")
    for e in bank["predictedEssays"]:
        raw_s = PREDICTED_ESSAY_SUBJECT[e["code"]]
        emit_essay(e, "Predicted Pool Essays", raw_s, e["code"], e.get("sourcePage"))
        md_sections.append(f"**[{e['code']}]** ({raw_s.title()}, PDF p.{e.get('sourcePage')})\n- **Q:** {strip_bold(e['question'])}\n- **Model Answer:** {strip_bold(e['modelAnswer']).replace(chr(10), ' | ')}\n")

    md_sections.append(f"### Predicted MCQs ({len(bank['predictedMcqs'])})\n")
    for m in bank["predictedMcqs"]:
        raw_s = infer_subject_from_tag(m.get("sourceTag") or m.get("topic") or "", m["question"])
        emit_mcq(m, "Predicted Pool MCQs", raw_s, m["code"], m.get("sourcePage"))
        md_sections.append(f"**[{m['code']}]** ({raw_s.title()} — _{m.get('topic', '')}_, PDF p.{m.get('sourcePage')})\n- **Q:** {strip_bold(m['question'])}\n")
        for i, opt in enumerate(m["options"]):
            mark = " ✅" if i == m["correctIndex"] else ""
            md_sections.append(f"  - {LETTERS[i]}. {strip_bold(opt)}{mark}\n")
        md_sections.append(f"- **Answer:** {m['correctAnswer']} ({strip_bold(m['answerLabel'])}) — {strip_bold(m['explanation'])}\n")
        if m.get("sourceNote"):
            md_sections.append(f"- _Note:_ {m['sourceNote']}\n")
        md_sections.append("")

    # ── 3. Standalone Integrated Cases (8 Official PYQ + 10 Predicted = 18) ─
    md_sections.append(f"## Integrated Clinical Cases ({len(bank['cases'])} Cases: 8 Official PYQ + 10 Predicted)\n")
    for c in bank["cases"]:
        cand_subjs = [s for s in c["subjects"] if s in SUBJECT_MAP]
        raw_s = cand_subjs[0] if cand_subjs else infer_subject_from_tag("", f"{c['title']} {c['vignette']}")
        pool_lbl = "Official PYQ Cases" if c["pool"] == "official" else "Predicted Cases"
        emit_case(c["title"], c["vignette"], c["parts"], raw_s, pool_lbl, c["code"], c.get("sourcePage"), c.get("sourceNote"))
        md_sections.append(f"### [{c['code']}] {c['title']} ({pool_lbl}, PDF p.{c.get('sourcePage')})\n")
        md_sections.append(f"> {strip_bold(c['vignette'])}\n")
        if c.get("sourceNote"):
            md_sections.append(f"_Note:_ {c['sourceNote']}\n")
        for p in c["parts"]:
            pm = f" ({p['marks']}M)" if p.get("marks") is not None else ""
            md_sections.append(f"- **Part {p['label']}{pm}:** {strip_bold(p['prompt'])}\n  - **Answer:** {strip_bold(p['answer']).replace(chr(10), ' | ')}\n")
        md_sections.append("")

    # ── 4. Mock Exams Forms A, B, C (3 Cases + 42 Essays + 42 MCQs = 87) ───
    for mk in bank["mocks"]:
        form = mk["form"]
        md_sections.append(f"## Mock Exam Form {form} ({mk['blueprintMarks']['total']}M raw — 1 Case + {len(mk['essays'])} Essays + {len(mk['mcqs'])} MCQs)\n")
        if mk.get("blueprintNote"):
            md_sections.append(f"> _PDF Note:_ {mk['blueprintNote']}\n")

        ic = mk["integratedCase"]
        first_part_subj = ic["parts"][0]["subject"] if ic["parts"] else "pathology"
        raw_cs = infer_subject_from_tag(first_part_subj, ic["vignette"])
        emit_case(ic["title"], ic["vignette"], ic["parts"], raw_cs, f"Mock Form {form} Case", ic["code"], mk["sourcePages"][0] if mk.get("sourcePages") else None)
        md_sections.append(f"### Mock {form} — Integrated Case: {ic['title']} ({ic['totalMarks']}M)\n> {strip_bold(ic['vignette'])}\n")
        for p in ic["parts"]:
            md_sections.append(f"- **Part {p['label']} ({p['subject']}, {p['marks']}M):** {strip_bold(p['prompt'])}\n  - **Answer:** {strip_bold(p['modelAnswer'])}\n")
        md_sections.append("")

        md_sections.append(f"### Mock {form} — Essays ({len(mk['essays'])})\n")
        for e in mk["essays"]:
            raw_s = infer_subject_from_tag(e["subject"], e["question"])
            emit_essay(e, f"Mock Form {form} Essays", raw_s, f"Form{form}-E{e['number']}", mk["sourcePages"][0] if mk.get("sourcePages") else None)
            md_sections.append(f"**[Form {form} E{e['number']}]** ({e['subject'].title()}, {e['marks']}M)\n- **Q:** {strip_bold(e['question'])}\n- **Model Answer:** {strip_bold(e['modelAnswer'])}\n")
            if e.get("sourceNote"):
                md_sections.append(f"- _Note:_ {e['sourceNote']}\n")
            md_sections.append("")

        md_sections.append(f"### Mock {form} — MCQs ({len(mk['mcqs'])})\n")
        for q in mk["mcqs"]:
            raw_s = infer_subject_from_tag(q["subject"], q["question"])
            emit_mcq(q, f"Mock Form {form} MCQs", raw_s, q["code"], mk["sourcePages"][0] if mk.get("sourcePages") else None)
            md_sections.append(f"**[{q['code']}]** ({q['subject'].title()} — _{q.get('tag', '')}_)\n- **Q:** {strip_bold(q['question'])}\n")
            for i, opt in enumerate(q["options"]):
                mark = " ✅" if i == q["correctIndex"] else ""
                md_sections.append(f"  - {LETTERS[i]}. {strip_bold(opt)}{mark}\n")
            md_sections.append(f"- **Answer:** {q['correctAnswer']} ({strip_bold(q['answerLabel'])}) — {strip_bold(q['explanation'])}\n")

    # ── 5. 2019 Paper 2 Recall Tracker Index (reference table, not new Qs) ──
    md_sections.append("## 2019 Paper 2 Recall Tracker (22 Index Entries Referencing Questions Above)\n")
    md_sections.append("| # | Focus | Official Answer | PDF Label | Verified Bank Location |\n| :-: | :--- | :--- | :--- | :--- |\n")
    for r in bank["recallTracker"]:
        corr = f" (corrected from `{r['pdfMappedLocation']}`)" if r.get("mappingCorrected") else ""
        md_sections.append(f"| {r['number']} | {r['focus']} | {r['officialAnswer']} | {r['pdfMappedLocation']} | `{r['verifiedQuestionId']}` (`{r['verifiedCode']}`){corr} |\n")

    # ── Write JSON batch ────────────────────────────────────────────────────
    batch = {
        "moduleCode": "MUG-3",
        "questions": questions,
    }
    BATCH_PATH.write_text(json.dumps(batch, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    # ── Write full Markdown list ────────────────────────────────────────────
    type_counts = Counter(q["type"] for q in questions)
    subj_counts = Counter(q["subject"] for q in questions)
    ch_counts = Counter(q["chapterId"] for q in questions)

    assert len(questions) == 1030, f"Expected 1030 items, got {len(questions)}"
    assert type_counts["mcq"] == 694, f"Expected 694 MCQs, got {type_counts['mcq']}"
    assert type_counts["essay"] == 315, f"Expected 315 essays, got {type_counts['essay']}"
    assert type_counts["case"] == 21, f"Expected 21 cases, got {type_counts['case']}"

    header = [
        "# FINAL UROGENITAL 1 — Complete Export of All 1,030 Questions",
        "",
        "Full un-deduplicated list of **every single item** from `FINAL UROGENITAL 1 MCQ&ESSAY.pdf` (إعداد: زميلكم أمين محمد) — **694 MCQs + 315 Essays + 21 Integrated Cases = 1,030 items** (duplicates intentionally preserved for later deduplication on `asu.codes`).",
        "",
        "### Distribution by `asu.codes` Subject",
        "",
        "| Subject | Chapter ID | Total Items |",
        "| :--- | :---: | :---: |",
    ]
    for s_key in ("Pathology", "Anatomy", "Pharmacology", "Physiology", "Microbiology", "Histology", "Parasitology"):
        cid = next(v["chapterId"] for v in SUBJECT_MAP.values() if v["display"] == s_key)
        header.append(f"| {s_key} | `{cid}` | {subj_counts[s_key]} |")
    header += ["", "---", ""]

    MD_PATH.write_text("\n".join(header + md_sections), encoding="utf-8")

    readme = f"""# `asu.codes` (`MUG-3`) Import Exports

Generated deterministically from `src/data/question-bank.json` via `python3 scripts/export_asucodes.py`.

## Files

| File | Purpose |
| :--- | :--- |
| `{BATCH_NAME}` | Full `asu.codes` Data Format v2 incoming batch JSON (`{{"moduleCode": "MUG-3", "questions": [...]}}`) containing **all 1,030 items** (including the 37 Clinical STI MCQs routed directly to `Microbiology`/`Pharmacology`/`Parasitology` — zero `ch 209` Renal contamination). |
| `FINAL_UROGENITAL_1_ALL_1030_QUESTIONS.md` | Complete human-readable list of all 1,030 questions, answers, explanations, model answers, case parts, and the 22-row 2019 Paper 2 Recall Tracker index. |

## Exact Batch Counts (1,030 Total — Deduplicated During Integration)

- **MCQs:** `{type_counts['mcq']}` (602 subject + 50 predicted + 42 across Mock Forms A/B/C)
- **Essays:** `{type_counts['essay']}` (265 subject + 8 predicted + 42 across Mock Forms A/B/C)
- **Cases:** `{type_counts['case']}` (8 Official PYQ + 10 Predicted + 3 Mock integrated cases)
- **Chapter routing:** `{dict(sorted(ch_counts.items()))}`
- **Subject breakdown:** `{dict(sorted(subj_counts.items()))}`

## Deduplicated `MUG-3.json` Integration (Recommended)

Do **not** blindly run `import-batch.ts` directly on the un-deduplicated 1,030-item batch. Use the deterministic integrator (`scripts/integrate_genital_final_into_mug3.py` + `scripts/audit_fixes.py`), which reads from the untouched pre-import backup, applies all 6-agent adversarial medical/taxonomy fixes, merges duplicates (`801` unique new additions, `229` dropped/merged, `1` weaker existing item retired, `2` misplaced existing items relocated → `MUG-3.json` **`3,347`** total), keeps `ch 209` (Renal Clinical) untouched at `10` items, and syncs `ch 301` Pathology to `15` lectures:

```bash
python3 scripts/integrate_genital_final_into_mug3.py
cd "/Users/omarhossa/Documents/Medcine ASU/ASU-Medical-Portal"
node scripts/generate-bank-manifest.mjs
npx tsx data-format-v2/scripts/validate-banks.ts src/imports/year-3/semester-1/MUG-3.json
```

*(Note: `nextQuestionId()` in `ASU-Medical-Portal/data-format-v2/scripts/import-batch.ts` has also been fixed to scan globally across all chapters and reject non-numeric suffixes / `>9999` overflow.)*
"""
    README_PATH.write_text(readme, encoding="utf-8")

    print(f"Exported {len(questions)} items -> {BATCH_PATH} ({BATCH_PATH.stat().st_size / 1024:.1f} KB)")
    print(f"  Types: {dict(type_counts)}")
    print(f"  Subjects: {dict(subj_counts)}")
    print(f"  Chapters: {dict(sorted(ch_counts.items()))}")
    print(f"Markdown list -> {MD_PATH} ({MD_PATH.stat().st_size / 1024:.1f} KB)")


if __name__ == "__main__":
    main()
