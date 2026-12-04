"""Propose answers for split past-paper questions, for human review.

The source PDFs are question papers, so they carry no answer keys. Nothing in
this project can therefore mark a past-paper question as correct on its own
authority. This script asks a model for a proposed answer and a short reason,
and records them as *proposals*. A proposal is not an answer key. It stays out
of scored practice until a person approves it.

Design notes:

* Resumable. Proposals are keyed by question id and merged into the existing
  file, so an interrupted or partial run costs nothing twice. Re-running only
  fills gaps unless ``--refresh`` is passed.
* Cost-bounded. ``--limit`` caps how many questions a run may send, so the
  first real run can be a handful rather than the whole bank.
* Honest about damage. The OCR is imperfect. A question whose text or options
  are too corrupted to answer must come back as ``readable: false`` instead of
  a guess, and low confidence is preserved rather than smoothed away.

Only ``split_status == "ok"`` records are eligible; matching questions and
records with broken option markers are left for repair first.
"""

from __future__ import annotations

import argparse
import json
import os
import pathlib
import sys
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

REPO = pathlib.Path(__file__).resolve().parent.parent
SPLIT = REPO / "data" / "analysis" / "questions_split.json"
PROPOSALS = REPO / "data" / "analysis" / "answer_proposals.json"

ENDPOINT = "https://api.openai.com/v1/responses"
DEFAULT_BATCH = 10

# Confidence the model reports for itself. Anything below "high" is still
# useful, but it is surfaced for review first rather than treated as settled.
TRUSTED_CONFIDENCE = ("high",)

SCHEMA = {
    "type": "object",
    "additionalProperties": False,
    "required": ["proposals"],
    "properties": {
        "proposals": {
            "type": "array",
            "items": {
                "type": "object",
                "additionalProperties": False,
                "required": ["id", "readable", "answer", "confidence", "reasoning"],
                "properties": {
                    "id": {"type": "string"},
                    "readable": {
                        "type": "boolean",
                        "description": "False when OCR damage makes the question unanswerable.",
                    },
                    "answer": {
                        "type": ["integer", "null"],
                        "description": "1-4 option number, or null when not readable.",
                    },
                    "confidence": {"type": "string", "enum": ["high", "medium", "low"]},
                    "reasoning": {"type": "string"},
                },
            },
        }
    },
}

INSTRUCTIONS = (
    "You answer multiple-choice questions from past Karnataka Examinations "
    "Authority FDA and SDA papers, for a candidate's revision tool. "
    "The questions were extracted by OCR and contain scanning errors. "
    "Answer only from established subject knowledge. "
    "Never invent a fact to justify an option. "
    "If the stem is truncated, the options are garbled, or no option is "
    "defensibly correct, set readable to false and answer to null rather than "
    "guessing: an unanswered question costs the candidate nothing, while a "
    "confidently wrong answer teaches them a wrong fact and loses marks. "
    "Report confidence honestly; use low when you are unsure which option the "
    "paper intended. Keep each reasoning under 30 words, in your own words, "
    "stating the fact that decides the answer. "
    "Your output is a proposal for human review, never a verified answer key."
)


def eligible(records: list[dict]) -> list[dict]:
    return [r for r in records if r.get("split_status") == "ok"]


def build_request(batch: list[dict]) -> dict:
    questions = [
        {
            "id": r["id"],
            "subject": r["subject"],
            "topic": r["topic"],
            "question": r["stem"],
            "options": {str(i): o for i, o in enumerate(r["options"], start=1)},
        }
        for r in batch
    ]
    return {
        "model": os.environ.get("OPENAI_MODEL", "gpt-6.1-terra"),
        "store": False,
        "reasoning": {"effort": "medium"},
        "max_output_tokens": 600 * len(batch) + 800,
        "text": {
            "format": {
                "type": "json_schema",
                "name": "geluvu_answer_proposals",
                "strict": True,
                "schema": SCHEMA,
            }
        },
        "instructions": INSTRUCTIONS,
        "input": (
            "Propose an answer for each question. Return exactly one proposal "
            "per id, reusing the id verbatim. The answer must be the option "
            "number 1-4 as given.\n\n"
            + json.dumps(questions, ensure_ascii=False, indent=2)
        ),
    }


def parse_response(raw: dict) -> list[dict]:
    """Pull the structured payload out of a Responses API result."""
    for item in raw.get("output", []):
        if item.get("type") != "message":
            continue
        for part in item.get("content", []):
            if part.get("type") == "output_text":
                return json.loads(part["text"])["proposals"]
        if item.get("status") == "incomplete":
            raise ValueError("The model returned an incomplete message.")
    raise ValueError("No structured proposals were returned.")


def validate(proposals: list[dict], batch: list[dict]) -> dict[str, dict]:
    """Check each proposal against the question it claims to answer."""
    by_id = {r["id"]: r for r in batch}
    checked: dict[str, dict] = {}
    for p in proposals:
        record = by_id.get(p["id"])
        if record is None:
            # A fabricated id means the batch cannot be trusted positionally.
            raise ValueError(f"Proposal for unknown question id {p['id']!r}.")
        answer = p["answer"]
        readable = bool(p["readable"])
        if readable and answer not in (1, 2, 3, 4):
            # Out-of-range answers are a model error, not a judgement to keep.
            readable, answer = False, None
        trusted = readable and p["confidence"] in TRUSTED_CONFIDENCE
        checked[p["id"]] = {
            "answer": answer if readable else None,
            "confidence": p["confidence"],
            "reasoning": p["reasoning"].strip(),
            "readable": readable,
            # Never "verified": a person has not looked at this yet.
            "answer_status": "ai-proposed" if trusted else "needs-human",
            "model": os.environ.get("OPENAI_MODEL", "gpt-6.1-terra"),
        }
    missing = set(by_id) - set(checked)
    if missing:
        raise ValueError(f"No proposal returned for {len(missing)} question(s).")
    return checked


def call_api(payload: dict, key: str, timeout: int) -> dict:
    request = Request(
        ENDPOINT,
        data=json.dumps(payload).encode(),
        headers={"Authorization": "Bearer " + key, "Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urlopen(request, timeout=timeout) as response:
            return json.load(response)
    except HTTPError as exc:
        # Bodies can echo the request; keep the key and payload out of logs.
        raise ValueError(
            f"Answer-proposal request failed (HTTP {exc.code}); "
            "check account access, billing, and model availability."
        ) from None
    except (URLError, TimeoutError):
        raise ValueError("Request did not complete; nothing was written.") from None


def write_json(path: pathlib.Path, value: object) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n")
    tmp.replace(path)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--limit", type=int, default=0,
                        help="Maximum questions to send this run (0 = no cap).")
    parser.add_argument("--batch-size", type=int, default=DEFAULT_BATCH)
    parser.add_argument("--paper", action="append", default=[],
                        help="Restrict to a paper id; repeatable.")
    parser.add_argument("--refresh", action="store_true",
                        help="Re-propose questions that already have a proposal.")
    parser.add_argument("--timeout", type=int, default=600)
    parser.add_argument("--validate-only", action="store_true",
                        help="Report readiness and make no network call.")
    args = parser.parse_args()

    records = eligible(json.loads(SPLIT.read_text()))
    if args.paper:
        records = [r for r in records if r["paper"] in set(args.paper)]

    existing = json.loads(PROPOSALS.read_text()) if PROPOSALS.exists() else {}
    todo = records if args.refresh else [r for r in records if r["id"] not in existing]
    if args.limit:
        todo = todo[: args.limit]

    if args.validate_only:
        print(json.dumps({
            "eligible": len(records),
            "alreadyProposed": len(existing),
            "wouldSend": len(todo),
            "batchSize": args.batch_size,
            "requests": -(-len(todo) // args.batch_size),
            "model": build_request(records[:1])["model"] if records else None,
            "schema": "ready",
            "networkCalls": 0,
        }, indent=2))
        return

    if not todo:
        print(f"Nothing to do: all {len(records)} eligible questions have proposals.")
        return

    key = os.environ.get("OPENAI_API_KEY") or os.environ.get("GELUVU")
    if not key:
        raise ValueError(
            "Set OPENAI_API_KEY (or GELUVU) before proposing answers. "
            "The key is a repository secret and is not stored in this checkout."
        )

    done = 0
    for start in range(0, len(todo), args.batch_size):
        batch = todo[start : start + args.batch_size]
        raw = call_api(build_request(batch), key, args.timeout)
        checked = validate(parse_response(raw), batch)
        existing.update(checked)
        # Written per batch so an interrupted run keeps what it paid for.
        write_json(PROPOSALS, dict(sorted(existing.items())))
        done += len(batch)
        print(f"  proposed {done}/{len(todo)}", flush=True)

    statuses: dict[str, int] = {}
    for v in existing.values():
        statuses[v["answer_status"]] = statuses.get(v["answer_status"], 0) + 1
    print(f"\n{len(existing)} proposals in {PROPOSALS.relative_to(REPO)}")
    for status, n in sorted(statuses.items()):
        print(f"  {status:14} {n}")
    print("\nNo proposal is an answer key. Approve them before scored practice.")


if __name__ == "__main__":
    try:
        main()
    except (ValueError, KeyError, TypeError, json.JSONDecodeError) as exc:
        print("Answer proposal stopped: " + str(exc), file=sys.stderr)
        sys.exit(1)
