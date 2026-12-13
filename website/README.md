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

Every push to `main` runs [Website](../.github/workflows/pages.yml), including the
full CI suite. Only the upstream repository deploys. After all checks pass,
GitHub Pages publishes the tested `website/dist/` artifact without rebuilding it.
Pull requests, feature branches and release tags cannot deploy the site.

Keep **Settings → Pages → Source** set to **GitHub Actions**. To retry, use
**Actions → Website → Run workflow** on `main`. Superseded revisions skip deployment.
Commit public images in `website/public/`; keep private files out of that directory.

`npm run deploy:pages` only updates the legacy `gh-pages` branch. It does not
publish the live site in Actions mode. Run `node --test tests/support.test.mjs`
to exercise that fallback and the shared build checks against a local Git remote.
