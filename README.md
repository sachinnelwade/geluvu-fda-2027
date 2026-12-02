# FDA 2027: Cracking the KEA FDA exam

The goal is to clear the KEA FDA (RPC, degree level) exam on 10 January 2027. The `app/` folder contains the initial Firebase web app foundation.

## Exam facts
- Paper 1: General Knowledge, 100 questions, 10:30 to 12:30.
- Paper 2: General Kannada (~35), General English (~35), Computer (~30), 2:30 to 4:30.
- Each wrong answer costs 0.25 marks. A blank row also costs 0.25 unless you shade the 5th "not attempted" bubble.
- You must score at least 35% overall. There is no interview.
- You are exempt from the Kannada Language Test, because you studied Kannada as your first language in SSLC.
- Application No. 267000001921804, RPC, General Merit.

## Folder map
| Folder | What's inside |
| --- | --- |
| papers/ | 19 PDFs of past papers, 2011 to 2023. Note: 2018_SDA_Languages.pdf is really a second copy of the 2018 SDA GK paper. |
| data/ocr_fullpage/ | OCR text of each paper, full page, Kannada and English |
| data/ocr_gk_english/ | Cleaner OCR of the English GK pages, read column by column |
| data/ocr_kannada/ | Cleaner OCR of the Kannada language pages, read column by column |
| data/analysis/ | Parsed questions as JSON, with stem, full text and topic tag. This is the starting question bank for the app. |
| notes/ | Study plan and lesson notes |
| app/ | Vite + TypeScript app, Firebase initialization, and preserved design proposals |

## Analysis doc
Past paper patterns and trends: https://claude.ai/artifact/5DLCt6LKw6Ah1FXH7pedDj

## Data caveats
- The OCR has errors. Check any question against its PDF before it goes into the app.
- Option text is mixed into the `full` field and has not been split into A to D yet.
- None of the papers come with answer keys. Answers still need to be added.

## Development setup

Private repository: https://github.com/sachinnelwade/geluvu-fda-2027

Use Node 24 (see `.nvmrc`), then:

```sh
cd app
npm ci
npm run dev
```

Run `npm run build` inside `app/` for the TypeScript check and production build.
GitHub Actions runs this on pushes to `main` and pull requests.

This repository uses `sachinnelwade947@gmail.com` as its local Git identity.
GitHub operations use `sachinnelwade` without changing the global active account.
Firebase administration uses `nelwadesachin4@gmail.com`.
Firebase client configuration targets `airbnbtest-fd0d3`; see `app/README.md`
for Firebase administration account instructions and the remaining service setup.

## Content and daily current affairs

The content catalog inventories 1,221 raw OCR records separately from reviewed
material. The Kannada experience now loads its lesson and recall questions from
`app/public/content/lessons/kannada/varnamale.json`, outside the JavaScript bundle.

The cloud workflow **Daily current affairs** is scheduled for 09:00 IST every day
on GitHub Actions, independently of this Mac. It researches official sources
through the OpenAI Responses API, checks source provenance, dates, duplicates, and
question structure, then commits a dated JSON pack and updates the content index.
Exact publication timestamps are checked against the cutoff; date-only sources
retain their lower precision. Generated questions stay in draft review status.

The API key is a GitHub Actions secret (`OPENAI_API_KEY`, or the configured
`GELUVU` secret), never browser code. Open the Daily current affairs workflow in
GitHub Actions to inspect runs or run a manual test. GitHub may delay scheduled
starts. One pack per IST date is published; repeated successful runs skip the API.

See `data/content/README.md` for sources, formats, review stages, checks, and the
proposed Firebase Storage/Firestore production layout. Pull new content into the
local checkout with `git pull --ff-only`. Published packs reach the live site
through the deploy workflow described below.

## Study application milestone

The prototype is now a multi-view application: Today, Library, Practice, Revision,
Current Affairs, Progress, and Settings. The starter curriculum contains ten
original foundation lessons and forty questions across Kannada, English, Computer,
science, history, polity, and geography. These are distinct from the raw OCR archive.

Practice supports explicit fifth-choice skips, negative marking, optional timed
drills, confidence, and complete reasoning review. Attempts feed a spaced revision
queue. Lessons, saved items, history, and preferences persist in browser storage;
backup import/export is available. Current affairs support edition browsing, search,
and bookmarks. The living field and immersive Kannada lesson remain part of the app.

Cloud progress synchronization has not been provisioned. The existing shared
Firebase database and security rules were not changed. See `app/README.md` for
architecture, validation, and the remaining production work.

## Hosting

The app is live at https://geluvu-fda-2027.web.app on the `geluvu-fda-2027`
Firebase Hosting site. That site is separate from the shared project's default
`airbnbtest-fd0d3` site, which this project does not touch. `firebase.json`
serves `app/dist`, rewrites all paths to `index.html` for the hash router,
caches hashed assets for a year, and sends `/content/**` as `no-cache` so a new
daily pack is picked up immediately.

Deploy by hand from the repository root, after `npm run build` in `app/`:

```sh
firebase deploy --only hosting --project airbnbtest-fd0d3 --account nelwadesachin4@gmail.com
```

The **Deploy hosting** workflow builds and deploys on pushes to `main`, on
manual dispatch, and when the daily current-affairs job commits a new pack. A
`GITHUB_TOKEN` push raises no `push` event, so that job calls the deploy
workflow directly rather than relying on one. Until the repository has a
`FIREBASE_SERVICE_ACCOUNT` secret the workflow still builds and checks the app,
then skips the deploy with a notice instead of failing.
