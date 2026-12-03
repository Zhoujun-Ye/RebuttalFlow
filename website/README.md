# RebuttalFlow project page

The bilingual homepage introduces the Python package with a downloadable feature diagram and local quickstart commands.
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
