"""Split past-paper OCR records into a stem and four separate options.

The parsed records in ``data/analysis`` keep the question and its options in a
single ``full`` string. Practice needs them apart, so this script rewrites them
as structured records in ``data/analysis/questions_split.json``.

Splitting on the first ``(1)`` is wrong often enough to matter: stems carry
their own numbering ("1. Brahmi 2. Kharoshthi"), and some options quote a
number. Options are always last, so the splitter takes the *last* ascending
``(1) (2) (3) (4)`` run in the string and treats everything before it as stem.

No answer is invented here. Every record leaves this script unkeyed, and the
reason a record could not be split is recorded rather than dropped, so the
remainder can be repaired instead of silently lost.
"""

from __future__ import annotations

import json
import pathlib
import re
import unicodedata

REPO = pathlib.Path(__file__).resolve().parent.parent
ANALYSIS = REPO / "data" / "analysis"
OUT = ANALYSIS / "questions_split.json"

SOURCES = (
    ("gk", ANALYSIS / "gk_questions_by_topic.json"),
    ("languages", ANALYSIS / "kannada_questions_by_topic.json"),
)

# Markers appear as "(1)" nearly always, but OCR also yields a dropped opening
# paren ("1)"), a wrong closing bracket ("(1}", "(1]"), and whole papers that
# label options with letters instead of digits.
MARKER = re.compile(
    r"[(\[{]\s*([1-4]|[a-dA-D])\s*[)\]}]"
    r"|(?<![\w.])([1-4]|[a-dA-D])\s*[)\]}]"
)

# The two labelling schemes, lowercased for comparison.
LADDERS = (("1", "2", "3", "4"), ("a", "b", "c", "d"))

# A leading question number, sometimes with OCR debris around it: "1.", "( 2.".
LEADING_NUMBER = re.compile(r"^[\s(\[|!.]*\d{1,3}\s*[.)]\s*")

# Questions whose options are permutation codes rather than answers. They split
# fine mechanically but mean nothing without the matching lists, so they are
# marked for review instead of entering practice.
MATCHING = re.compile(
    r"match|correct\s+combination|right\s+combination|code\s+given|list\s*[-–—]?\s*(1|2|i|ii)\b",
    re.IGNORECASE,
)

# An option that is only digits and separators, e.g. "1 4 3 2" or "4 2 3-1".
CODE_OPTION = re.compile(r"[\d\s.,;:\-–—]+")


def clean(text: str) -> str:
    """Normalise width/quote variants and collapse OCR whitespace."""
    text = unicodedata.normalize("NFKC", text)
    text = text.replace(" ", " ")
    return re.sub(r"\s+", " ", text).strip()


def find_option_run(text: str) -> list[tuple[int, int]] | None:
    """Return spans for the last ascending four-marker run, or None.

    Both "(1)..(4)" and "(a)..(d)" count. The search runs backwards because a
    stem may carry its own numbered list, and the real options are always the
    final run in the string.
    """
    marks = [
        (m.start(), m.end(), (m.group(1) or m.group(2)).lower())
        for m in MARKER.finditer(text)
    ]
    for start in range(len(marks) - 4, -1, -1):
        window = marks[start : start + 4]
        if tuple(w[2] for w in window) in LADDERS:
            return [(w[0], w[1]) for w in window]
    return None


def split_record(full: str) -> tuple[str, list[str], str]:
    """Return (stem, options, status). options is empty unless status is ok."""
    text = clean(full)
    run = find_option_run(text)
    if run is None:
        return text, [], "no_option_markers"

    stem = LEADING_NUMBER.sub("", text[: run[0][0]]).strip()
    options = []
    for i, (_, marker_end) in enumerate(run):
        end = run[i + 1][0] if i + 1 < len(run) else len(text)
        options.append(text[marker_end:end].strip(" .;:|"))

    if not stem:
        return stem, options, "empty_stem"
    if not all(options):
        return stem, options, "empty_option"
    if MATCHING.search(stem):
        return stem, options, "matching_question"
    # Options that are bare code sequences ("1 4 3 2") belong to a match-the-
    # following question whose lists the OCR lost, so the wording test misses
    # them. Without the lists the question cannot be answered.
    if all(CODE_OPTION.fullmatch(o) for o in options):
        return stem, options, "matching_question"
    return stem, options, "ok"


def main() -> None:
    records = []
    counts: dict[str, int] = {}

    for subject, path in SOURCES:
        by_paper = json.loads(path.read_text())
        for paper, questions in sorted(by_paper.items()):
            for index, q in enumerate(questions, start=1):
                stem, options, status = split_record(q["full"])
                counts[status] = counts.get(status, 0) + 1
                records.append(
                    {
                        "id": f"{paper}-{index:03d}",
                        "paper": paper,
                        "subject": subject,
                        "topic": q.get("topic"),
                        "kannada": bool(q.get("ka")),
                        "stem": stem,
                        "options": options,
                        "split_status": status,
                        # Deliberately unkeyed: the source PDFs carry no answers.
                        "answer": None,
                        "answer_status": "unkeyed",
                        "source_full": clean(q["full"]),
                    }
                )

    records.sort(key=lambda r: r["id"])
    OUT.write_text(json.dumps(records, ensure_ascii=False, indent=2) + "\n")

    total = len(records)
    print(f"{total} records -> {OUT.relative_to(REPO)}")
    for status, n in sorted(counts.items(), key=lambda kv: -kv[1]):
        print(f"  {status:20} {n:5}  {100 * n / total:5.1f}%")
    usable = counts.get("ok", 0)
    print(f"\npractice-ready once keyed: {usable} ({100 * usable / total:.0f}%)")


if __name__ == "__main__":
    main()
