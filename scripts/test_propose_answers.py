"""Offline checks for the answer-proposal validation rules.

No network call is made. The point of these tests is the safety behaviour:
a proposal must never become a trusted answer unless the model said it was
readable and was confident, and a batch whose ids do not line up must fail
loudly rather than key the wrong questions.
"""

import unittest

import propose_answers as pa


def question(qid, options=("A", "B", "C", "D")):
    return {
        "id": qid,
        "paper": "2019_FDA_GK",
        "subject": "gk",
        "topic": "Polity",
        "stem": "A question stem",
        "options": list(options),
        "split_status": "ok",
    }


def api_result(proposals):
    return {
        "output": [
            {
                "type": "message",
                "content": [{"type": "output_text", "text": '{"proposals": %s}'
                             % __import__("json").dumps(proposals)}],
            }
        ]
    }


class Eligibility(unittest.TestCase):
    def test_only_cleanly_split_records_are_eligible(self):
        records = [
            question("a"),
            {**question("b"), "split_status": "matching_question"},
            {**question("c"), "split_status": "no_option_markers"},
        ]
        self.assertEqual([r["id"] for r in pa.eligible(records)], ["a"])


class RequestShape(unittest.TestCase):
    def test_request_carries_every_id_and_a_strict_schema(self):
        batch = [question("q1"), question("q2")]
        req = pa.build_request(batch)
        self.assertTrue(req["text"]["format"]["strict"])
        self.assertIn("q1", req["input"])
        self.assertIn("q2", req["input"])

    def test_options_are_numbered_from_one(self):
        req = pa.build_request([question("q1", ("Delhi", "Agra", "Pune", "Goa"))])
        self.assertIn('"1": "Delhi"', req["input"])
        self.assertIn('"4": "Goa"', req["input"])


class Validation(unittest.TestCase):
    def test_confident_readable_answer_is_proposed(self):
        out = pa.validate(
            [{"id": "q1", "readable": True, "answer": 3,
              "confidence": "high", "reasoning": "  Nilgiri was first.  "}],
            [question("q1")],
        )
        self.assertEqual(out["q1"]["answer"], 3)
        self.assertEqual(out["q1"]["answer_status"], "ai-proposed")
        self.assertEqual(out["q1"]["reasoning"], "Nilgiri was first.")

    def test_low_confidence_needs_a_human(self):
        out = pa.validate(
            [{"id": "q1", "readable": True, "answer": 2,
              "confidence": "low", "reasoning": "Unsure."}],
            [question("q1")],
        )
        self.assertEqual(out["q1"]["answer_status"], "needs-human")

    def test_medium_confidence_needs_a_human(self):
        out = pa.validate(
            [{"id": "q1", "readable": True, "answer": 2,
              "confidence": "medium", "reasoning": "Probably."}],
            [question("q1")],
        )
        self.assertEqual(out["q1"]["answer_status"], "needs-human")

    def test_unreadable_question_keeps_no_answer(self):
        out = pa.validate(
            [{"id": "q1", "readable": False, "answer": None,
              "confidence": "low", "reasoning": "Stem truncated."}],
            [question("q1")],
        )
        self.assertIsNone(out["q1"]["answer"])
        self.assertEqual(out["q1"]["answer_status"], "needs-human")

    def test_out_of_range_answer_is_discarded_not_stored(self):
        out = pa.validate(
            [{"id": "q1", "readable": True, "answer": 7,
              "confidence": "high", "reasoning": "Off by one."}],
            [question("q1")],
        )
        self.assertIsNone(out["q1"]["answer"])
        self.assertFalse(out["q1"]["readable"])
        self.assertEqual(out["q1"]["answer_status"], "needs-human")

    def test_no_proposal_is_ever_marked_verified(self):
        out = pa.validate(
            [{"id": "q1", "readable": True, "answer": 1,
              "confidence": "high", "reasoning": "Clear."}],
            [question("q1")],
        )
        self.assertNotIn("verified", out["q1"]["answer_status"])

    def test_unknown_id_is_rejected(self):
        with self.assertRaises(ValueError):
            pa.validate(
                [{"id": "ghost", "readable": True, "answer": 1,
                  "confidence": "high", "reasoning": "x"}],
                [question("q1")],
            )

    def test_missing_proposal_is_rejected(self):
        with self.assertRaises(ValueError):
            pa.validate(
                [{"id": "q1", "readable": True, "answer": 1,
                  "confidence": "high", "reasoning": "x"}],
                [question("q1"), question("q2")],
            )


class ResponseParsing(unittest.TestCase):
    def test_structured_payload_is_extracted(self):
        raw = api_result([{"id": "q1", "readable": True, "answer": 1,
                           "confidence": "high", "reasoning": "x"}])
        self.assertEqual(pa.parse_response(raw)[0]["id"], "q1")

    def test_missing_payload_raises(self):
        with self.assertRaises(ValueError):
            pa.parse_response({"output": []})

    def test_incomplete_message_raises(self):
        with self.assertRaises(ValueError):
            pa.parse_response({"output": [{"type": "message", "content": [],
                                           "status": "incomplete"}]})


if __name__ == "__main__":
    unittest.main()
