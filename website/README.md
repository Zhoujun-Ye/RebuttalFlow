# RebuttalFlow project page

The bilingual homepage shows feedback, evidence sync and version history in the local desk.
It covers eight author workflows, a public case, quickstart commands by input and client, and a downloadable feature diagram.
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

## Refresh the gallery

Set `SCREENSHOT_DIR` to a temporary directory when running the UI tests.
Inspect these synthetic captures before replacing their counterparts in `public/`.
Never use a real workspace for public screenshots.

| View | Desktop | Mobile detail |
| --- | --- | --- |
| Response desk | `response-desk.png` | `response-note.png` |
| Evidence sync | `review-desk.png` | `review-reply.png` |
| Version history | `version-history.png` | `version-diff.png` |

If the captures change size, update the image dimensions in `DeskGallery` in
`src/components/project/ProjectPage.tsx`. Rebuild and run the browser tests again
to check the public images at desktop and mobile widths.

## Publish to GitHub Pages

Run `node --test tests/support.test.mjs` to exercise the deployment script against
a temporary local Git remote. After the website changes have merged, switch to
the latest `main` and run `npm run deploy:pages` from `website/`.

The script publishes the entire Vite build plus `.nojekyll` to `gh-pages`.
Commit new public images under `website/public/`; no filename list needs updating.
Keep private files out of that directory: even ignored files are copied by Vite,
so deployment stops if it contains untracked files.
