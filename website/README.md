# RebuttalFlow project page

The bilingual homepage introduces the Python package through a synthetic CSV replay,
a recording of the installed CLI and local desk, and a downloadable feature diagram.
The Noise2Same case uses published results and illustrative replies, not author data.
The site is static: it neither accepts a private workspace nor posts to OpenReview.
Run `rebuttal ui` locally to work with your own paper.

From this directory:

```sh
npm ci
npm run dev
npm run typecheck
npm run build
npm run test:ui
```

The browser tests need an installed root `.venv` and Playwright Chromium
(`npx playwright install chromium`; or set `BROWSER_CHANNEL=chrome`).
They exercise both languages under a deployment subpath and the real offline
advisor-feedback round trip. The package itself has no Node runtime dependency.
To regenerate the README animation locally, run
`node scripts/record-review.mjs ../docs/assets/review-walkthrough.gif`
with Playwright, Chrome and Pillow available. No model or author account is used.
