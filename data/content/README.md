# Geluvu content pipeline

Content is data, not hardcoded pages. The prototype now fetches its Kannada lesson
and recall questions from `app/public/content/lessons/kannada/varnamale.json`.
`app/public/content/catalog.json` is the lightweight subject/topic index. Topic
bundles and individual lessons are fetched on demand; do not ship thousands of
questions inside the initial JavaScript bundle.

## Where material comes from

- Existing PDFs and OCR: raw input only. The catalog inventories 1,221 records.
- Kannada: supplied notes and authoritative grammar/textbook references; preserve
  the classification and edition so conflicting conventions are not silently mixed.
- GK, history, science, geography: original explanations grounded in official
  textbooks and primary sources, plus checked past-paper questions.
- Polity: the Constitution, India Code, official parliamentary and government
  material. Legal updates need an effective date and source, not a political opinion.
- Current affairs: date-bounded official releases from `sources.json`, researched
  by the cloud job. Original concise notes link directly to the source articles.

The future question pipeline is raw -> normalized -> source-reviewed -> approved.
An approved record needs an id, subject, topic, language, stem, distinct options,
answer, explanation, original paper/page (where applicable), source URLs, review
status, and content version. Only approved records enter scored practice. OCR
records currently have neither verified answer keys nor a verified record count.
`verifiedQuestionCount: 0` deliberately excludes authored illustrative exercises.

## Daily cloud updater

`.github/workflows/current-affairs.yml` schedules one job daily at 03:30 UTC,
which is 09:00 IST. GitHub can delay the actual start. It also supports an explicit
manual test. One global concurrency group prevents overlapping jobs. An existing
pack for the IST date prevents a second successful publication and API call.
There is no polling loop and no automatic API retry.

The API credential stays in the repository secret `OPENAI_API_KEY` (or the user's
`GELUVU` secret). Only the job's environment receives it. It is never placed in
Vite variables, a client bundle, content, Git history, or logs. API access and
billing must permit the configured model and web-search tool.

Each run makes one Responses API request, limited to 6 tool calls, 8,000 output
tokens, and 8 news items. Default model: `gpt-6.1-terra`; override using the
`OPENAI_MODEL` repository variable. These are request limits, not a dollar cap.
Usage and response ID are saved with the pack for audit. Generation occurs only
on GitHub; the React client has no AI credential.

The job asks for a previous-09:00-to-current-09:00 IST window. Since some releases
have date-only timestamps, it also accepts yesterday/today publication dates and
records that date uncertainty. `eventDate` is separate. Future events, stale
sources, invented or nonofficial links, duplicates, invalid options, and invalid
answer indexes fail validation. A link must appear in actual search provenance.
These checks cannot prove that the source entails every generated claim: notes
are explicitly labeled automated-source-backed, and MCQs remain needs-review.

Successful output goes to `app/public/content/current-affairs/YYYY-MM-DD.json`
and `index.json`, then the bot commits only that directory to `main`. Empty but
source-backed editions are allowed; the agent must not invent news to fill a quota.
The UI fetches the latest pack and shows notes, exam connections, and sources.

GitHub updates the repository, not your currently running local checkout. Run
`git pull --ff-only` to receive new packs locally. Once hosting is configured,
connect content commits to deployment or move public content to Firebase Storage.
No Firebase database, Hosting site, permissions, or existing project data have
been changed by this pipeline.

## Storage as the collection grows

Keep original PDFs in a private source archive. Store reviewed lesson/question
bundles as versioned JSON in Firebase Storage; use Firestore for searchable
metadata and each learner's attempts/revision state. Query by subject/topic with
pagination, and cache fetched bundles. This production storage plan is not yet
provisioned; the same JSON formats work with today's static loader.

## Checks

```sh
python3 scripts/build_content_catalog.py
python3 scripts/current_affairs.py --validate-only
python3 -m unittest discover -s scripts -p 'test_*.py'
```

Offline tests use synthetic fixtures, never fake live news. Run the Actions
workflow for an end-to-end live test once the secret is configured.
