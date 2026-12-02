import copy
from datetime import date
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
import current_affairs as ca

DAY = date(2026, 12, 2)
URL = 'https://pib.gov.in/PressReleasePage.aspx?PRID=example'


def fixture():
    return {'editorNote': 'Synthetic validation fixture, never published.', 'items': [{
        'title': 'Synthetic test announcement', 'category': 'Science', 'eventDate': str(DAY), 'sourcePublishedDate': str(DAY),
        'summary': 'A synthetic note used only for offline validation.', 'examConnection': 'Checks science categorization.',
        'keyFacts': ['Synthetic fact'], 'sources': [{'title': 'Synthetic official release', 'url': URL}],
        'draftQuestion': {'stem': 'Which option is the fixture answer?', 'options': ['A', 'B', 'C', 'D'], 'correctIndex': 0, 'explanation': 'A is the synthetic fixture answer.'},
    }]}


class ContentChecks(unittest.TestCase):
    def test_valid_note_keeps_mcq_in_review(self):
        result = ca.validate(fixture(), {ca.canonical(URL)}, DAY)
        self.assertEqual(result[0]['reviewStatus'], 'automated-source-backed')
        self.assertEqual(result[0]['draftQuestion']['reviewStatus'], 'needs-review')

    def test_inline_citations_are_plain_text(self):
        d = fixture(); d['items'][0]['summary'] += ' ([pib.gov.in](https://pib.gov.in/release))'
        result = ca.validate(d, {ca.canonical(URL)}, DAY)
        self.assertNotIn('](', result[0]['summary'])
        self.assertEqual(result[0]['summary'], 'A synthetic note used only for offline validation.')

    def test_lookalike_domain_rejected(self):
        self.assertFalse(ca.official('https://pib.gov.in.evil.example/release'))
        self.assertFalse(ca.official('https://evil.example/pib.gov.in/release'))
        self.assertFalse(ca.official('https://pib.gov.in/'))
        self.assertFalse(ca.official('http://pib.gov.in/release'))

    def test_unseen_citation_rejected(self):
        with self.assertRaises(ValueError): ca.validate(fixture(), set(), DAY)

    def test_future_event_rejected(self):
        d = fixture(); d['items'][0]['eventDate'] = '2026-12-03'
        with self.assertRaises(ValueError): ca.validate(d, {ca.canonical(URL)}, DAY)

    def test_full_publication_timestamp_accepted(self):
        d = fixture(); d['items'][0]['sourcePublishedDate'] = '2026-12-01T19:56:00+05:30'
        result = ca.validate(d, {ca.canonical(URL)}, DAY)
        self.assertEqual(result[0]['sourceDatePrecision'], 'timestamp')

    def test_exact_post_cutoff_timestamp_rejected(self):
        d = fixture(); d['items'][0]['sourcePublishedDate'] = '2026-12-02T12:00:00+05:30'
        with self.assertRaises(ValueError): ca.validate(d, {ca.canonical(URL)}, DAY)

    def test_timestamp_requires_zone(self):
        d = fixture(); d['items'][0]['sourcePublishedDate'] = '2026-12-01T19:56:00'
        with self.assertRaises(ValueError): ca.validate(d, {ca.canonical(URL)}, DAY)

    def test_stale_release_rejected(self):
        d = fixture(); d['items'][0]['sourcePublishedDate'] = '2026-11-20'
        with self.assertRaises(ValueError): ca.validate(d, {ca.canonical(URL)}, DAY)

    def test_duplicate_story_rejected(self):
        d = fixture(); d['items'].append(copy.deepcopy(d['items'][0]))
        with self.assertRaises(ValueError): ca.validate(d, {ca.canonical(URL)}, DAY)

    def test_previous_source_rejected(self):
        with self.assertRaises(ValueError): ca.validate(fixture(), {ca.canonical(URL)}, DAY, {ca.canonical(URL)})

    def test_bad_answer_key_rejected(self):
        for index in [-1, 4, True]:
            d = fixture(); d['items'][0]['draftQuestion']['correctIndex'] = index
            with self.assertRaises(ValueError): ca.validate(d, {ca.canonical(URL)}, DAY)

    def test_duplicate_options_rejected(self):
        d = fixture(); d['items'][0]['draftQuestion']['options'] = ['A', 'A', 'C', 'D']
        with self.assertRaises(ValueError): ca.validate(d, {ca.canonical(URL)}, DAY)

    def test_no_news_is_allowed(self):
        self.assertEqual(ca.validate({'editorNote': 'No verified coverage.', 'items': []}, {ca.canonical(URL)}, DAY), [])

    def test_incomplete_response_rejected(self):
        with self.assertRaises(ValueError): ca.parse_response({'status': 'incomplete', 'output': []})

    def test_requires_actual_web_evidence(self):
        with self.assertRaises(ValueError): ca.parse_response({'status': 'completed', 'output': [{'type': 'message', 'content': [{'type': 'output_text', 'text': json.dumps(fixture())}]}]})

    def test_output_parses_search_provenance(self):
        data, urls = ca.parse_response({'status': 'completed', 'output': [{'type': 'web_search_call', 'action': {'sources': [{'url': URL}]}}, {'type': 'message', 'content': [{'type': 'output_text', 'text': json.dumps(fixture())}]}]})
        self.assertEqual(data['items'][0]['title'], 'Synthetic test announcement')
        self.assertIn(ca.canonical(URL), urls)

    def test_existing_pack_makes_no_network_call(self):
        with tempfile.TemporaryDirectory() as tmp, patch.object(ca, 'OUT', Path(tmp)), patch.object(ca.sys, 'argv', ['current_affairs.py']), patch.object(ca, 'urlopen') as network:
            now = ca.datetime.now(ca.IST)
            today = now.date() - ca.timedelta(days=int(now.hour < 9))
            (Path(tmp) / f'{today}.json').write_text('{}')
            ca.main()
            network.assert_not_called()

    def test_request_is_capped_and_does_not_store_response(self):
        r = ca.build_request(DAY, [])
        self.assertFalse(r['store'])
        self.assertEqual(r['max_tool_calls'], 6)
        self.assertEqual(r['max_output_tokens'], 8000)
        self.assertEqual(r['tools'][0]['filters']['allowed_domains'], ca.POLICY['officialDomains'])


if __name__ == '__main__': unittest.main()
