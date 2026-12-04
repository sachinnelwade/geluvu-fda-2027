"""Guard the published catalog against unrelated files in data/analysis.

The catalog builder used to glob every JSON file in that folder and assume it
was a paper-to-questions map. Adding the split questions broke the build, and
the answer proposals would have catalogued themselves as a paper instead of
failing. Both files are legitimate, so the builder has to be selective and
stay that way.
"""

import json
import pathlib
import subprocess
import sys
import unittest

REPO = pathlib.Path(__file__).resolve().parent.parent
CATALOG = REPO / "app" / "public" / "content" / "catalog.json"
ANALYSIS = REPO / "data" / "analysis"


class Builder(unittest.TestCase):
    def test_the_builder_runs_against_the_current_data_folder(self):
        """The regression was a crash, so actually run it.

        Checking the committed catalog alone would have stayed green while
        the build was broken.
        """
        result = subprocess.run(
            [sys.executable, str(REPO / "scripts" / "build_content_catalog.py")],
            capture_output=True,
            text=True,
        )
        self.assertEqual(result.returncode, 0, result.stderr)

    def test_the_build_is_reproducible(self):
        before = CATALOG.read_bytes()
        subprocess.run(
            [sys.executable, str(REPO / "scripts" / "build_content_catalog.py")],
            capture_output=True,
            check=True,
        )
        self.assertEqual(before, CATALOG.read_bytes())


class Catalog(unittest.TestCase):
    def setUp(self):
        self.catalog = json.loads(CATALOG.read_text())

    def test_raw_papers_come_only_from_the_ocr_sets(self):
        for paper in self.catalog["rawPapers"]:
            self.assertTrue(
                paper["rawPath"].endswith("_questions_by_topic.json"),
                f"{paper['rawPath']} is not an OCR paper set",
            )

    def test_every_catalogued_paper_names_a_real_pdf(self):
        for paper in self.catalog["rawPapers"]:
            self.assertTrue(
                (REPO / paper["sourcePdf"]).exists(),
                f"{paper['sourcePdf']} does not exist",
            )

    def test_record_count_matches_the_source_files(self):
        expected = 0
        for path in ANALYSIS.glob("*_questions_by_topic.json"):
            expected += sum(len(v) for v in json.loads(path.read_text()).values())
        self.assertEqual(self.catalog["rawRecordCount"], expected)

    def test_no_unverified_questions_are_published(self):
        self.assertEqual(self.catalog["verifiedQuestionCount"], 0)

    def test_other_analysis_files_are_not_catalogued(self):
        # The files that caused the regression must still be present and still
        # be excluded, or this test stops proving anything.
        self.assertTrue((ANALYSIS / "questions_split.json").exists())
        paths = {p["rawPath"] for p in self.catalog["rawPapers"]}
        self.assertNotIn("data/analysis/questions_split.json", paths)
        self.assertNotIn("data/analysis/answer_proposals.json", paths)


if __name__ == "__main__":
    unittest.main()
