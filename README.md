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
