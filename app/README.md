# Geluvu app

Minimal Vite + TypeScript foundation using the modular Firebase web SDK.
Existing visual concepts are preserved in `design-proposals/`.

## Development

Use Node 24 (`nvm use` from the repository root, if nvm is installed).

```sh
cd app
npm ci
npm run dev
```

`npm run build` checks TypeScript and creates `dist/`. `npm run preview` serves that build locally.

## Firebase

`src/lib/firebase.ts` initializes the supplied Firebase web app for `airbnbtest-fd0d3`.
Initialization does not verify backend permissions or enable Authentication, Firestore,
Storage, or Hosting. Those services will be configured when their features are added.
No deployment has been performed, and no existing Firebase Hosting site is changed.

Use only `sachinnelwade947@gmail.com` for Firebase administration of this project:

```sh
firebase login:add
firebase projects:list --account sachinnelwade947@gmail.com
```

Choose that email during Google sign-in and pass `--account sachinnelwade947@gmail.com`
on project administration commands. Do not change the machine-wide default account.

## Question bank

The starting data lives in `../data/analysis`. Before practice mode is implemented:

1. Verify OCR against the original PDF.
2. Split each question into its stem and options.
3. Add verified answer keys and correct topic tags.
4. Implement exam marking and the fifth “not attempted” choice.
