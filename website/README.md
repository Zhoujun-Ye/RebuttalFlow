# RebuttalFlow project page

The bilingual homepage shows the local desk after a synthetic rerun, then offers quickstart commands by input and client, a public case and a downloadable feature diagram.
The Noise2Same case uses published results and illustrative replies, not author data.
The site is static: it neither accepts a private workspace nor posts to OpenReview.
The review desk and its assets ship with the Python package, not the website.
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

To refresh the two production images, set `SCREENSHOT_DIR` to a temporary directory when running the UI tests. Review only `review-desk.png` and `review-reply.png` from the synthetic inspector fixture before replacing their counterparts in `public/`. Never use a real workspace for public screenshots.
