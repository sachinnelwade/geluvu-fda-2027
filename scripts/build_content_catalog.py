"""Inventory raw OCR separately from material ready for learners; never invent answer keys."""
import json
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
raw = []
# Only the per-paper OCR sets are raw inventory. Other files in this folder
# (split questions, answer proposals) have different shapes, so they are not
# globbed in: one crashed this build and another would have quietly
# catalogued itself as a paper.
for path in sorted((ROOT/'data/analysis').glob('*_questions_by_topic.json')):
    papers = json.loads(path.read_text())
    for paper, questions in papers.items():
        raw.append({'id': paper, 'rawPath': str(path.relative_to(ROOT)), 'recordCount': len(questions), 'status': 'needs-ocr-and-answer-review', 'sourcePdf': f'papers/{paper}.pdf'})
catalog = {
    'schemaVersion': 1,
    'subjects': [
        {'id':'gk', 'topics':['polity','history','geography','economy','science','environment','Karnataka','current-affairs']},
        {'id':'kannada', 'topics':['varnamale','sandhi','samasa','grammar','vocabulary','literature']},
        {'id':'english', 'topics':['grammar','vocabulary','comprehension']},
        {'id':'computer', 'topics':['fundamentals','office','internet','security']},
    ],
    'rawRecordCount': sum(p['recordCount'] for p in raw),
    'verifiedQuestionCount': 0,
    'rawPapers': raw,
    'lessons': [{'id':'kannada-varnamale', 'subject':'kannada', 'topic':'varnamale', 'title':'ವರ್ಣಮಾಲೆ: three alphabet families', 'path':'/content/lessons/kannada/varnamale.json', 'status':'authored-from-user-notes'}],
    'questionBundles': [],
    'currentAffairsIndex': '/content/current-affairs/index.json',
}
foundation_path=ROOT/'app/public/content/foundation.json'
if foundation_path.exists():
    f=json.loads(foundation_path.read_text())
    catalog['authoredQuestionCount']=len(f['questions'])
    catalog['foundationBundle']='/content/foundation.json'
    catalog['lessons'] += [{'id':l['id'],'subject':l['subject'],'topic':l['topic'],'title':l['title'],'status':'authored-foundation','path':'/content/foundation.json'} for l in f['lessons'] if l['id']!='kannada-varnamale']
out=ROOT/'app/public/content/catalog.json'
out.parent.mkdir(parents=True,exist_ok=True)
out.write_text(json.dumps(catalog,ensure_ascii=False,indent=2)+'\n')
print(f"Catalogued {catalog['rawRecordCount']} raw records; no unverified questions published.")
