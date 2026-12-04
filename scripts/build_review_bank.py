"""Publish the reviewable past-paper questions for the app to fetch.

The review screen needs the cleanly split questions and, where one exists, the
model's proposed answer. Proposals are optional: the screen is a keying tool
first, so it works before any proposal run has happened and simply shows fewer
shortcuts until then.

``source_full`` is carried only for questions that still need a human, because
that is exactly where someone has to see the raw OCR to judge what the paper
meant. Dropping it elsewhere keeps the published file small enough to fetch.
"""

from __future__ import annotations

import json
import pathlib

REPO = pathlib.Path(__file__).resolve().parent.parent
SPLIT = REPO / "data" / "analysis" / "questions_split.json"
PROPOSALS = REPO / "data" / "analysis" / "answer_proposals.json"
OUT = REPO / "app" / "public" / "content" / "review" / "past-papers.json"


def main() -> None:
    records = json.loads(SPLIT.read_text())
    proposals = json.loads(PROPOSALS.read_text()) if PROPOSALS.exists() else {}

    questions = []
    for r in records:
        if r.get("split_status") != "ok":
            continue
        # The app groups practice by its own subject ids. The GK papers are
        # the English-script general-knowledge sections; the language papers
        # that survive splitting are entirely Kannada. No past-paper English
        # or Computer questions come through, so none are claimed here.
        subject = "kannada" if r["subject"] == "languages" else "gk"
        p = proposals.get(r["id"])
        entry = {
            "id": r["id"],
            "paper": r["paper"],
            "subject": subject,
            "topic": r["topic"] or "General",
            "stem": r["stem"],
            "options": r["options"],
            "proposal": None,
        }
        if p:
            # Proposals use the paper's 1-4 numbering; the app indexes options
            # from 0. Convert once here so no UI code has to remember.
            answer = p.get("answer")
            entry["proposal"] = {
                "answerIndex": answer - 1 if isinstance(answer, int) else None,
                "confidence": p.get("confidence"),
                "reasoning": p.get("reasoning", ""),
                "status": p.get("answer_status", "needs-human"),
            }
            if p.get("answer_status") != "ai-proposed":
                entry["sourceFull"] = r["source_full"]
        questions.append(entry)

    questions.sort(key=lambda q: q["id"])
    with_proposal = sum(1 for q in questions if q["proposal"])
    bank = {
        "schemaVersion": 1,
        # No timestamp: the output must be byte-identical for the same inputs
        # so continuous integration can verify it was rebuilt from them.
        "counts": {
            "total": len(questions),
            "withProposal": with_proposal,
            "awaitingProposal": len(questions) - with_proposal,
        },
        # Stated in the file so the app cannot present these as verified.
        "reviewNote": (
            "Past-paper questions extracted by OCR. The source papers contain "
            "no answer keys. Any proposal here is unverified until approved."
        ),
        "questions": questions,
    }

    OUT.parent.mkdir(parents=True, exist_ok=True)
    tmp = OUT.with_suffix(".tmp")
    tmp.write_text(json.dumps(bank, ensure_ascii=False, indent=2) + "\n")
    tmp.replace(OUT)

    size = OUT.stat().st_size / 1024
    print(f"{len(questions)} questions -> {OUT.relative_to(REPO)} ({size:.0f} KB)")
    print(f"  with a proposal:    {with_proposal}")
    print(f"  awaiting proposal:  {len(questions) - with_proposal}")


if __name__ == "__main__":
    main()
